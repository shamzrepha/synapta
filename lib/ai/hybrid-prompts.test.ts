import { describe, expect, it } from "vitest";
import { buildStudyPrompt, clampNotes, MAX_NOTES_CHARS } from "./hybrid-prompts";

describe("hybrid study prompts", () => {
  it("keeps short notes untouched apart from trimming", () => {
    expect(clampNotes("  Ohm's law: V = IR.  ")).toBe("Ohm's law: V = IR.");
  });

  it("clamps long notes under the on-device limit", () => {
    const long = "A sentence about circuits. ".repeat(600);
    const out = clampNotes(long);
    expect(out.length).toBeLessThanOrEqual(MAX_NOTES_CHARS);
    expect(out.endsWith(".")).toBe(true);
  });

  it("asks for the right task per action", () => {
    expect(buildStudyPrompt("summarize", "x")).toContain("5 short bullet");
    expect(buildStudyPrompt("quiz", "x")).toContain("3 short quiz questions");
    expect(buildStudyPrompt("simplify", "x")).toContain("12-year-old");
  });

  it("includes the notes verbatim", () => {
    expect(buildStudyPrompt("quiz", "Kirchhoff's current law")).toContain("Kirchhoff's current law");
  });
});
