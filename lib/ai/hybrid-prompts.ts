/**
 * Prompts for the on-device / cloud hybrid Study Buddy.
 *
 * These stay deliberately small: Gemini Nano has a short context window, so the
 * notes are clamped and the instructions are one short paragraph.
 */

export type StudyBuddyKind = "summarize" | "quiz" | "simplify";

/** Rough ceiling that keeps a request inside the on-device context window. */
export const MAX_NOTES_CHARS = 6000;

export const STUDY_BUDDY_ACTIONS: ReadonlyArray<{ kind: StudyBuddyKind; label: string; hint: string }> = [
  { kind: "summarize", label: "Summarise", hint: "Five tight bullets" },
  { kind: "quiz", label: "Quiz me", hint: "Three questions, answers hidden" },
  { kind: "simplify", label: "Explain simply", hint: "Plain words, one example" },
];

export function clampNotes(notes: string, max = MAX_NOTES_CHARS): string {
  const clean = notes.replace(/\r\n/g, "\n").trim();
  if (clean.length <= max) return clean;
  // Cut on a paragraph or sentence boundary when one exists near the limit.
  const slice = clean.slice(0, max);
  const cut = Math.max(slice.lastIndexOf("\n\n"), slice.lastIndexOf(". "));
  return (cut > max * 0.6 ? slice.slice(0, cut + 1) : slice).trim();
}

export function buildStudyPrompt(kind: StudyBuddyKind, notes: string): string {
  const body = clampNotes(notes);
  const task: Record<StudyBuddyKind, string> = {
    summarize:
      "Summarise the notes below as exactly 5 short bullet points. Keep every fact from the notes; add nothing new.",
    quiz:
      "Write exactly 3 short quiz questions that test understanding of the notes below. Number them. Do not give the answers.",
    simplify:
      "Explain the notes below to a 12-year-old in plain words, then give one everyday example. Keep it under 150 words.",
  };
  return `You are Sunroot's study buddy for university students. ${task[kind]}\n\nNOTES:\n${body}`;
}

/** Short hint that nudges recall without revealing the answer. */
export function buildHintPrompt(front: string): string {
  return `You are Sunroot's study buddy. A student is stuck on this flashcard question. Give ONE short hint (under 25 words) that nudges them toward the answer without stating it.\n\nQUESTION:\n${clampNotes(front, 800)}`;
}

/** Explains why a card's answer is right, in plain words. */
export function buildCardExplainPrompt(front: string, back: string): string {
  return `You are Sunroot's study buddy. Explain in plain words, in under 80 words, why this flashcard's answer is correct. Add one everyday example.\n\nQUESTION:\n${clampNotes(front, 800)}\n\nANSWER:\n${clampNotes(back, 1200)}`;
}

export type SelectionKind = "explain" | "simplify";

/** Prompts for highlighted text in a notebook. */
export function buildSelectionPrompt(kind: SelectionKind, selection: string): string {
  const task =
    kind === "explain"
      ? "Explain the passage below to a first-year university student in under 120 words. Define any jargon. Add nothing that contradicts it."
      : "Rewrite the passage below in simpler words, keeping every fact. Keep it short.";
  return `You are Sunroot's study buddy. ${task}\n\nPASSAGE:\n${clampNotes(selection)}`;
}
