# Hybrid AI in Sunroot (Firebase AI Logic)

Sunroot is a study app for university students in Nigeria, where data is expensive and power and networks are unreliable. Its Study Buddy uses **Firebase AI Logic hybrid inference**: it answers on the student's own device with Gemini Nano when it can, and falls back to cloud Gemini when it can't.

Live app: https://sunrootlearn.com (Study Buddy lives at `/offline`; sign-in required).

## Why hybrid

- **Data cost:** an on-device answer uses no data once the model is downloaded.
- **Privacy:** on-device, the notes never leave the machine.
- **Reach:** most phones and many laptops can't run Gemini Nano, so the cloud path keeps the feature working everywhere.

## Architecture

```mermaid
flowchart LR
  UI["Study Buddy / flashcard hints / notebook explain"] --> H["lib/ai/hybrid.ts<br/>getGenerativeModel(mode: PREFER_ON_DEVICE)"]
  H -->|"Prompt API available"| N["Gemini Nano on device<br/>(Chrome Prompt API)"]
  H -->|"not available, or error"| C["Firebase AI Logic<br/>cloud Gemini"]
  N --> R["response.inferenceSource = on_device"]
  C --> R2["response.inferenceSource = in_cloud"]
  R --> B["Badge shown to the student"]
  R2 --> B
```

The badge is read from `response.inferenceSource` on every answer. It is never set by the UI.

Modes on the Study Buddy card: **Auto** (`PREFER_ON_DEVICE`), **On device** (`ONLY_ON_DEVICE`), **Cloud** (`ONLY_IN_CLOUD`).

The rest of the app's server-side AI (tutor, lesson generation) is separate and goes through `lib/ai/router.ts`.

## Features that use hybrid inference

1. **Study Buddy** (`/offline`): summarise, quiz me, explain simply.
2. **Flashcard review** (`/study/flashcards`): "Give me a hint" before the answer, "Explain this card" after.
3. **Notebook study guide** (`/notebook`): highlight a passage, then "Explain selection" or "Simplify".

All three call `runHybrid()` in `lib/ai/hybrid.ts`: single-turn text only, input clamped to about 6,000 characters, friendly error messages, no server routes or Firestore changes.

## Limits of on-device inference

- No multi-turn chat, tools or function calling.
- No PDF, audio or video input.
- Multimodal requests are limited to 9,216 tokens.
- Needs desktop Chrome 139+ and a one-time model download.

Because of this, the features above are deliberately single-turn text, and anything else uses the cloud.

## Privacy

- **On device:** notes stay in the browser.
- **Cloud:** the prompt (including the clamped notes) is sent to Gemini through Firebase AI Logic. The "How this works" panel on the Study Buddy card says so in plain words.
- App Check protects the cloud path (reCAPTCHA v3 in production, debug token in development only).

## How to test in Chrome

1. Use desktop Chrome 139 or newer.
2. Open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set **Enabled**, relaunch.
3. Open `/offline`, tap **Enable on-device AI** (needs a click; downloads the model once).
4. Paste notes, keep **Auto**, press **Summarise**. Expect the badge "Ran on your device".
5. Turn on airplane mode (or DevTools > Network > Offline) and ask again in Auto. It should still answer on device.
6. Switch to **Cloud** and ask again. Expect "Ran in the cloud".
7. On any browser without the Prompt API (phone, Firefox, Safari), Auto falls back to the cloud.

## Setup (maintainers)

- Enable Firebase AI Logic (Gemini Developer API) for `NEXT_PUBLIC_FIREBASE_PROJECT_ID`.
- Production: set `NEXT_PUBLIC_RECAPTCHA_SITE_KEY` in Vercel, or set AI Logic to Unenforced in the App Check console.
- Local dev: run the app, copy the App Check debug token printed in the browser console, and register it under Console > App Check > Apps.
