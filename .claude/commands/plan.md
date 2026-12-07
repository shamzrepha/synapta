---
description: Restate the request, check risks, write a step-by-step plan, and wait for approval before writing any code
argument-hint: "[what you want built or changed]"
---

Plan this request before touching code: $ARGUMENTS

If the request is empty, ask one clarifying question and stop.

1. **Restate** the goal in two or three plain sentences, and list anything that is ambiguous. Ask only about what blocks the plan.
2. **Look at the repo first.** Find how this project already does the same kind of thing (naming, API route guards, zod validation, rate limits, `lib/ai` tasks, design tokens, tests). Mirror those patterns. If none exist, say so instead of inventing one. Follow `CLAUDE.md`.
3. **Risks.** List what could break: payments, auth, data loss, cost of AI calls, mobile layout, existing tests.
4. **Plan.** Phased numbered steps. For each: the files to change, what changes, and how to check it (tsc, eslint, vitest, `check:guards`, `check:models`).
5. **Stop.** Do not write or edit code. End by asking the user to reply `yes`, `modify: ...` or `different approach: ...`.

Keep the plan short enough to read on a phone.
