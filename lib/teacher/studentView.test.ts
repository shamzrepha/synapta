import { describe, expect, it } from "vitest";
import { stripTeacherOnly } from "./studentView";

describe("stripTeacherOnly", () => {
  it("removes rubric, exemplar answer, misconceptions and teacher notes at any depth", () => {
    const a = {
      title: "T",
      teacherNotes: "secret",
      theoryQuestions: [{ id: "q1", question: "Q", marks: 5, rubric: [{ points: 5 }], exemplarAnswer: "A", distractorMisconceptions: ["m"] }],
    };
    const out = stripTeacherOnly(a);
    expect(JSON.stringify(out)).not.toMatch(/secret|exemplarAnswer|rubric|distractor|teacherNotes/);
    expect(out.theoryQuestions[0]).toMatchObject({ id: "q1", question: "Q", marks: 5 });
  });

  it("does not change the original", () => {
    const a = { rubric: [1], title: "T" };
    stripTeacherOnly(a);
    expect(a.rubric).toEqual([1]);
  });
});
