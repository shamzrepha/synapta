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

import { buildCardExplainPrompt, buildHintPrompt, buildSelectionPrompt } from "@/lib/ai/hybrid-prompts";

describe("integration prompts", () => {
  it("hint prompt carries the question and forbids the answer", () => {
    const p = buildHintPrompt("What is osmosis?");
    expect(p).toContain("What is osmosis?");
    expect(p).toMatch(/without stating it/);
  });
  it("card explain prompt carries both sides", () => {
    const p = buildCardExplainPrompt("Q?", "A!");
    expect(p).toContain("Q?");
    expect(p).toContain("A!");
  });
  it("selection prompt clamps long passages", () => {
    const p = buildSelectionPrompt("explain", "word ".repeat(5000));
    expect(p.length).toBeLessThan(7000);
  });
});
