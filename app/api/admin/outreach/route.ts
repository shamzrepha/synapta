import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireUser, handleAuthError } from "@/lib/auth/requireUser";
import { parseJson } from "@/lib/api/errors";
import { adminDb, Timestamp } from "@/lib/firebase/admin";
import { normalizeNgMobile } from "@/lib/outreach/leads";
import { STARTER_LEADS } from "@/lib/outreach/seed";

export const runtime = "nodejs";

const COLLECTION = "outreachLeads";

/** Admin only: every school on the WhatsApp outreach list. */
export async function GET(req: NextRequest) {
  try {
    await requireUser(req, ["admin"]);
    const snap = await adminDb().collection(COLLECTION).limit(1000).get();
    const items = snap.docs.map((d) => {
      const x = d.data();
      return {
        id: d.id,
        school: String(x.school || ""),
        area: String(x.area || ""),
        phone: String(x.phone || d.id),
        note: String(x.note || ""),
        status: String(x.status || "new"),
        sentAt: x.sentAt?.toDate?.().toISOString?.() || "",
      };
    });
    return NextResponse.json({ ok: true, data: { items } });
  } catch (error) {
    return handleAuthError(error);
  }
}

const body = z.union([
  z.object({ starter: z.literal(true) }),
  z.object({
    leads: z.array(z.object({
      school: z.string().trim().min(1).max(120),
      area: z.string().trim().max(80).optional(),
      phone: z.string().trim().min(5).max(60),
    })).min(1).max(300),
  }),
]);

/** Admin only: add schools (idempotent by phone number). `{starter:true}` loads the built-in list. */
export async function POST(req: NextRequest) {
  try {
    const admin = await requireUser(req, ["admin"]);
    const b = await parseJson(req, body);
    const incoming = "starter" in b
      ? STARTER_LEADS.map((l) => ({ school: l.school, area: l.area, phone: l.phone, note: l.note }))
      : b.leads.map((l) => ({ school: l.school, area: l.area || "", phone: l.phone, note: "" }));
    const db = adminDb();
    let added = 0, existing = 0, rejected = 0;
    const seen = new Set<string>();
    for (const l of incoming) {
      const phone = normalizeNgMobile(l.phone);
      if (!phone) { rejected++; continue; }
      if (seen.has(phone)) { existing++; continue; }
      seen.add(phone);
      const ref = db.collection(COLLECTION).doc(phone);
      if ((await ref.get()).exists) { existing++; continue; }
      await ref.set({ school: l.school, area: l.area, phone, note: l.note, status: "new", createdAt: Timestamp.now(), createdBy: admin.uid });
      added++;
    }
    return NextResponse.json({ ok: true, data: { added, existing, rejected } });
  } catch (error) {
    return handleAuthError(error);
  }
}
