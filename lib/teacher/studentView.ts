/** Fields that only the teacher may see: marking schemes, model answers, common misconceptions and private notes. */
const TEACHER_ONLY_KEYS = new Set(["rubric", "exemplarAnswer", "distractorMisconceptions", "teacherNotes"]);

/** Returns a copy of an assignment (or any nested value) with every teacher-only field removed. Never mutates the input. */
export function stripTeacherOnly<T>(value: T): T {
  if (Array.isArray(value)) return value.map((v) => stripTeacherOnly(v)) as unknown as T;
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (TEACHER_ONLY_KEYS.has(k)) continue;
      out[k] = stripTeacherOnly(v);
    }
    return out as T;
  }
  return value;
}
