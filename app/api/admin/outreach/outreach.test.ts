import { describe, it, expect, vi, beforeEach } from "vitest";
import { makeFakeDb, fakeTimestamp, fakeFieldValue, type Store } from "@/lib/testing/fake-firestore";

const store: Store = new Map();
vi.mock("@/lib/firebase/admin", () => ({ Timestamp: { ...fakeTimestamp, fromMillis: (n: number) => ({ toMillis: () => n }) }, FieldValue: fakeFieldValue, adminDb: () => makeFakeDb(store) }));
let caller = { uid: "a1", role: "admin", email: "a@x.com" };
vi.mock("@/lib/auth/requireUser", async () => {
  const errors = await import("@/lib/api/errors");
  return {
    requireUser: async (_r: unknown, roles?: string[]) => {
      if (roles && !roles.includes(caller.role)) throw new errors.ApiError(403, "FORBIDDEN", "no");
      return caller;
    },
    handleAuthError: errors.toErrorResponse,
  };
});

import { NextRequest } from "next/server";
import { GET, POST } from "./route";
import { PATCH } from "./[id]/route";
import { STARTER_LEADS } from "@/lib/outreach/seed";

const post = (b: unknown) => POST(new NextRequest("http://x/api/admin/outreach", { method: "POST", body: JSON.stringify(b) }));
const list = () => GET(new NextRequest("http://x/api/admin/outreach"));
const patch = (id: string, b: unknown) => PATCH(new NextRequest(`http://x/api/admin/outreach/${id}`, { method: "PATCH", body: JSON.stringify(b) }), { params: Promise.resolve({ id }) });

beforeEach(() => { store.clear(); caller = { uid: "a1", role: "admin", email: "a@x.com" }; });

describe("admin outreach", () => {
  it("is admin only", async () => {
    caller = { uid: "t1", role: "teacher", email: "t@x.com" };
    expect((await list()).status).toBe(403);
    expect((await post({ starter: true })).status).toBe(403);
    expect((await patch("2348023061195", { status: "sent" })).status).toBe(403);
  });

  it("loads the starter list once and not twice", async () => {
    const first = await (await post({ starter: true })).json();
    expect(first.data.added).toBe(STARTER_LEADS.length);
    const second = await (await post({ starter: true })).json();
    expect(second.data.added).toBe(0);
    expect(second.data.existing).toBe(STARTER_LEADS.length);
    const items = (await (await list()).json()).data.items;
    expect(items).toHaveLength(STARTER_LEADS.length);
    expect(items.every((i: { status: string }) => i.status === "new")).toBe(true);
  });

  it("adds pasted schools, normalising numbers and rejecting landlines", async () => {
    const res = await (await post({ leads: [
      { school: "Test College", area: "Ikeja", phone: "0802 306 1195" },
      { school: "Landline School", phone: "+234 12915629" },
    ] })).json();
    expect(res.data).toEqual({ added: 1, existing: 0, rejected: 1 });
    expect(store.get("outreachLeads/2348023061195")?.school).toBe("Test College");
  });

  it("marks a school sent with a time, and 404s on unknown ones", async () => {
    await post({ leads: [{ school: "Test College", phone: "08023061195" }] });
    expect((await patch("2348023061195", { status: "sent" })).status).toBe(200);
    const doc = store.get("outreachLeads/2348023061195");
    expect(doc?.status).toBe("sent");
    expect(doc?.sentAt).toBeTruthy();
    expect((await patch("2340000000000", { status: "sent" })).status).toBe(404);
    expect((await patch("2348023061195", { status: "bogus" })).status).toBe(400);
  });
});
