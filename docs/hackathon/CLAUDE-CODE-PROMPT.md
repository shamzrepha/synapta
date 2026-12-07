# Claude Code prompt: ship Sunroot for #BuildHybridAI

Paste this whole file into Claude Code, run from an empty folder on the PC.

---

## 0. Context (read first)

You are finishing a hackathon submission for **Sunroot** (repo `shamzrepha/synapta`), an adaptive-learning web app for university students in Nigeria.

- **Hackathon:** #BuildHybridAI by Google/Firebase, on Devpost. **Deadline: 2:00 PM Pacific, Mon 30 Nov 2026 = 11:00 PM in Lagos tonight.** Target: submitted by **9:45 PM Lagos** to leave a safety margin. Read the official rules on Devpost first and follow them over anything below if they differ.
- **What judges score:** technical implementation (how well it uses Firebase AI Logic **hybrid inference**), design (a complete, coherent product, not a proof of concept), potential impact, and quality of the idea.
- **Stack:** Next.js 16 App Router, React 19, Firebase (Auth + Firestore), Gemini + Groq through `lib/ai`, Vercel (`main` auto-deploys).
- **Already built on branch `hybrid-inference-hackathon`** (one commit on top of `main`):
  - `lib/ai/hybrid.ts` is the browser-side hybrid model (`firebase/ai`, `getAI`, `GoogleAIBackend`, `InferenceMode.PREFER_ON_DEVICE`, optional App Check). It reads `res.response.inferenceSource` to report `on_device` or `in_cloud`.
  - `lib/ai/hybrid-prompts.ts` and its test hold the prompt builders and note clamping.
  - `components/offline/study-buddy.tsx` is the Study Buddy card. It is rendered on `app/(app)/offline/page.tsx`.
  - `.env.example` has a new `NEXT_PUBLIC_RECAPTCHA_SITE_KEY`.
- **How hybrid inference works here:** on-device inference uses Chrome's Prompt API (Gemini Nano) and needs **desktop Chrome 139+** with `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input` set to Enabled. Everywhere else it falls back to cloud Gemini through Firebase AI Logic. On-device does not support multi-turn chat, tools or function calling, PDF/audio/video input, or more than 9,216 tokens on multimodal requests.

## 1. Ground rules (non-negotiable)

1. Obey `CLAUDE.md` in the repo. Before every push run: `npx tsc --noEmit`, `npx eslint .` (0 errors), `npx vitest run`, `npm run check:guards`, `npm run check:models`.
2. Never hardcode a Gemini model name outside `lib/ai/**` (CI fails it). The hybrid layer uses the Firebase AI Logic default cloud model, which is fine.
3. No secrets in git, logs or chat. Env values live in `.env.local` and Vercel only. If `.env.local` is missing values, ask me. Do not invent keys.
4. Do not commit: `AGENTS.md` changes made by `next dev`, anything under `.agent/`, APK files.
5. Work silently with file edits and terminal commands. **Do not take over my screen or drive other apps.** Do not spawn long interactive sessions I have to babysit.
6. **Be honest in every claim** (UI copy, README, Devpost text, video narration). Only say something ran "on device" if `inferenceSource === "on_device"` was actually observed. Never fake the badge, the latency or the offline demo.
7. Time-box. If a step will take more than 30 minutes, cut scope and tell me what you cut.
8. Do UI work to `.claude/skills/anti-slop-playbook/SKILL.md` and `docs/design/DESIGN-SYSTEM.md`: use `brand-*` for actions, no emoji icons, dark and light both work.

## 2. Setup

```bash
git clone https://github.com/shamzrepha/synapta
cd synapta
git checkout hybrid-inference-hackathon
npm ci --ignore-scripts
cp .env.example .env.local   # then ask me for the real values; do not guess
```

If node is older than 24.12, tell me. Don't fight the engines field silently.

## 3. Tasks, in order

### A. Make the hybrid path actually work (highest priority, about 45 min)

1. Run `npm run dev`. Confirm the `/offline` page renders Study Buddy and the app builds.
2. Firebase AI Logic must be enabled for the project in `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (console → AI Services → AI Logic → Get started → Gemini Developer API). Ask me to confirm it's done.
3. **App Check:** AI Logic enforcement was switched on automatically for all projects on 2 Nov 2026. For localhost, set `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` before `initializeAppCheck` in development only, tell me the token to register under Console → App Check → Apps, and keep this out of production builds. For production, `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` must be set in Vercel, or I will set AI Logic to Unenforced in the console. Check `lib/ai/hybrid.ts` handles both and fix it if not.
4. Test all three modes in desktop Chrome: **Auto**, **On device**, **Cloud**. Verify:
   - the badge shows the correct source and latency;
   - after the model is downloaded, switching the network to Offline still answers on-device in Auto mode;
   - Cloud mode works and shows "Ran in the cloud".
5. If `getDeviceStatus()` (`LanguageModel.availability()`) gives wrong or throwing results on current Chrome, fix it. Add a one-line "how to enable" hint under the status chip when the status is `unsupported`.
6. Add `components/offline/study-buddy.test.tsx` or extend the existing unit tests for any logic you change. Keep tests deterministic: mock `firebase/ai`.

### B. Make it a complete product, not a demo widget (about 60 min)

Pick the **two smallest, safest integration points** in the existing app and wire in hybrid inference through `lib/ai/hybrid.ts`. Good candidates; inspect the code and choose:
- flashcards or study screens: an instant "explain this card" or "give me a hint" that works offline;
- notebook or reader: "explain selection" and "simplify" on selected text under about 6,000 characters.

Rules for these: single-turn text only; clamp inputs with `clampNotes`; always show the on-device or cloud badge; on any failure show a friendly message, not a stack trace; do not change server routes or the Firestore schema.

Also add a small **"How this works"** disclosure on the Study Buddy card, in plain words: where your notes go in each mode, and that on-device is private and free.

### C. Judge-facing documentation (about 25 min)

1. Create `docs/HYBRID-AI.md` with: the problem (students on limited or no data), the architecture (a Mermaid diagram of Browser, then `PREFER_ON_DEVICE`, then Gemini Nano or Firebase AI Logic cloud Gemini), which features use hybrid inference, the limits of on-device inference (copy the list above), privacy notes, and how to test in Chrome (flag steps).
2. Add a short "Hackathon" section near the top of `README.md` linking to it, with the live URL and the test steps.
3. Add a **test-account note** to `docs/HYBRID-AI.md` only if a demo login exists. Never commit real credentials.

### D. Deploy (about 20 min)

1. Run the full check list from rule 1. Fix anything red.
2. `git push -u origin hybrid-inference-hackathon`. Vercel builds a preview. Give me the preview URL and tell me what I should click to verify.
3. After I confirm the preview works, open a PR into `main` and merge it. Then confirm the production URL serves the new `/offline` page.

### E. Devpost text (about 20 min)

Write `docs/hackathon/DEVPOST.md`, ready to paste, with these sections: **Project name and tagline**, **Inspiration**, **What it does**, **How we built it** (Firebase AI Logic hybrid inference, on-device Gemini Nano via the Chrome Prompt API, cloud Gemini fallback, Firebase Auth and Firestore, Next.js on Vercel), **Challenges**, **Accomplishments**, **What we learned**, **What's next**, **Built with**, **Try it** (live URL plus exact Chrome steps). Keep it plain and specific. The story is: a first-generation Nigerian university student building for classmates who study on expensive, unreliable data; on-device AI means notes stay private, answers cost nothing and work offline; cloud Gemini covers every other device. Do not claim features that are not in the deployed app. Do not claim user numbers I have not given you.

### F. Demo video (about 60 min)

Read the Devpost rules for the video's required length and hosting before you start. The usual limit is about 3 minutes, publicly viewable on YouTube or Vimeo. Do not assume.

Real motion capture and a true 3D film are out of scope for the time left. Do this instead: **real screen recording of the real app plus motion-graphics title cards**.

1. Write `docs/hackathon/VIDEO-SCRIPT.md`: a shot list with timestamps and the narration text. Suggested beats:
   - 0:00 to 0:20, the problem (data costs, power cuts, notes that never leave the phone);
   - 0:20 to 0:50, the Study Buddy answering in **Auto** mode with the "Ran on your device" badge;
   - 0:50 to 1:20, **airplane mode on, still answering**;
   - 1:20 to 1:50, **Cloud** mode on a device without Gemini Nano, showing the fallback badge;
   - 1:50 to 2:20, the two other features using the same hybrid layer;
   - 2:20 to 2:45, architecture diagram and the Firebase AI Logic code path;
   - 2:45 to 3:00, close with name, tagline, URL.
2. Produce the title and outro cards and the architecture animation as a small **Remotion** (or plain HTML/CSS + ffmpeg) project in `video/`, rendered to MP4 at 1080p. The repo already has `three`; use it only if it is quick. Keep the motion simple: ease-out-expo, no bounce.
3. Generate narration with a free TTS you can run locally (the repo already depends on `edge-tts-universal`), and write `video/README.md` explaining how to render. If you cannot run TTS here, leave a clean SRT and tell me I will record the voice-over myself.
4. **I will record the screen capture myself on my laptop.** Write the exact click-by-click recording checklist (Chrome flag, model download, which notes to paste, when to toggle offline) at the top of `VIDEO-SCRIPT.md`. Then give me a `ffmpeg` command to join my screen recording with your cards and narration.
5. Do not use any logos, music or footage I do not have the rights to.

### G. Final hand-off

Reply with, in this order: (1) the production URL, (2) the preview/PR links, (3) what was tested and in which browser, (4) what you cut, (5) a submission checklist: Devpost fields to fill, repo link, video link, live URL, anything still blocking.

## 4. Stop and ask me if

- Firebase AI Logic is not enabled, or App Check blocks the cloud call and you cannot tell why;
- a check fails and the fix would touch more than 5 existing files;
- you are about to change auth, Firestore rules, billing or any server API route;
- the Devpost rules require something not covered here (e.g. a specific video length, a demo login, an open-source license).

## 5. Definition of done

- `/offline` Study Buddy works in desktop Chrome in Auto, On device and Cloud modes, with a truthful source badge.
- Two more features use `lib/ai/hybrid.ts`.
- All five pre-push checks pass; production deploy is live.
- `docs/HYBRID-AI.md`, `docs/hackathon/DEVPOST.md`, `docs/hackathon/VIDEO-SCRIPT.md` exist and match what is deployed.
- A rendered title/outro/architecture clip exists in `video/`, plus the recording checklist.
