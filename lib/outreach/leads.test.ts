import { describe, it, expect } from "vitest";
import { normalizeNgMobile, waLink, OUTREACH_MESSAGE } from "./leads";
import { STARTER_LEADS } from "./seed";

describe("normalizeNgMobile", () => {
  it("handles local, international and spaced formats", () => {
    expect(normalizeNgMobile("08023061195")).toBe("2348023061195");
    expect(normalizeNgMobile("+234 802 306 1195")).toBe("2348023061195");
    expect(normalizeNgMobile("234-802-306-1195")).toBe("2348023061195");
  });
  it("takes the first usable number from a list", () => {
    expect(normalizeNgMobile("01 291 5022 / 0701 199 1819")).toBe("2347011991819");
  });
  it("rejects landlines, short numbers and placeholders", () => {
    expect(normalizeNgMobile("+234 12915629")).toBeNull();
    expect(normalizeNgMobile("0801234")).toBeNull();
    expect(normalizeNgMobile("08000000000")).toBeNull();
  });
});

describe("waLink", () => {
  it("encodes the message and keeps the number clean", () => {
    const l = waLink("2348023061195");
    expect(l.startsWith("https://wa.me/2348023061195?text=")).toBe(true);
    expect(decodeURIComponent(l.split("?text=")[1])).toBe(OUTREACH_MESSAGE);
  });
});

describe("starter list", () => {
  it("only holds valid, unique mobile numbers", () => {
    const phones = STARTER_LEADS.map((l) => l.phone);
    expect(new Set(phones).size).toBe(phones.length);
    for (const p of phones) expect(normalizeNgMobile(p)).toBe(p);
  });
});
