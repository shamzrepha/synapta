# Devpost text (paste-ready)

## Project name and tagline
**Sunroot** — Study AI that runs on your own device, so it works when your data doesn't.

## Inspiration
I'm a first-generation university student in Nigeria. My classmates study on expensive, unreliable mobile data, with power cuts in the middle of exam prep. Cloud AI tools are great until the data runs out. And pasting your lecture notes into a server you can't see isn't something everyone is comfortable with. I wanted a study buddy that costs nothing to run and keeps working offline.

## What it does
Sunroot is an adaptive-learning web app for university students. The new part for this hackathon is hybrid AI:

- **Study Buddy** (`/offline`): paste notes, then summarise, get a 3-question quiz, or get a plain-words explanation.
- **Flashcards** (`/study/flashcards`): "Give me a hint" before you flip a card, "Explain this card" after.
- **Notebook** (`/notebook`): highlight a passage in the study guide and tap "Explain selection" or "Simplify".

Every answer carries a badge that says where it ran: **on your device** (private, free) or **in the cloud**. In Auto mode it prefers your device. Once the model is downloaded, it still answers with the network switched off.

## How we built it
- **Firebase AI Logic hybrid inference:** `getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE`, plus On device (`ONLY_ON_DEVICE`) and Cloud (`ONLY_IN_CLOUD`) modes the student can pick.
- **On-device:** Gemini Nano through Chrome's Prompt API. We read `response.inferenceSource` so the badge reflects what actually happened.
- **Cloud fallback:** Gemini through Firebase AI Logic, protected by App Check.
- **Rest of the app:** Next.js 16 and React 19 on Vercel, Firebase Auth and Firestore. The app's other server-side AI routes are separate from the hybrid layer.
- One small shared layer (`lib/ai/hybrid.ts`) serves all three features. Inputs are clamped to about 6,000 characters to fit Nano's small context window.

## Challenges
- On-device inference has limits: no multi-turn chat, tools, PDF/audio/video input, and a small token budget. We kept every hybrid feature single-turn text.
- Chrome needs the model download to start from a user click, and the Prompt API sits behind a flag today, so we built a status chip and a clear "how to enable" hint.
- App Check enforcement for AI Logic means the cloud path needs reCAPTCHA in production and a debug token in development.

## Accomplishments
- A complete product around hybrid AI, not a single demo: three features share one layer, with a truthful source badge and plain-language privacy notes.
- Unit tests for the hybrid layer with `firebase/ai` mocked.

## What we learned
Hybrid inference changes who AI is for. Designing around the on-device limits (short, single-turn tasks) made the features simpler and more useful. And showing the student where their notes went builds trust.

## What's next
- More single-turn helpers on-device (definitions, formula recall).
- Pre-downloading the model on Wi-Fi.
- Testing with classmates on real devices and data plans.

## Built with
Firebase AI Logic, Gemini Nano (Chrome Prompt API), Gemini, Firebase Auth, Firestore, App Check, Next.js 16, React 19, TypeScript, Tailwind CSS, Vercel.

## Try it
- Live app: https://sunrootlearn.com — sign in, then open **Offline** (`/offline`).
- Code: https://github.com/shamzrepha/synapta
- To see on-device AI: desktop Chrome 139+, open `chrome://flags/#prompt-api-for-gemini-nano-multimodal-input`, set **Enabled**, relaunch, tap **Enable on-device AI**, paste notes, keep **Auto**, press **Summarise**. The badge should read "Ran on your device". Turn on airplane mode and ask again.
- On a browser without Gemini Nano, the same buttons answer from the cloud and say so.

<!-- Before submitting: confirm the live URL is deployed with this feature; add a test login only if you create one (never commit credentials). -->
