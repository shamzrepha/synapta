# Hosting dependencies

"Migrate?" means: does this have to move when the Hetzner server is replaced?

| Service | Purpose | Where it lives | Migrate? | Evidence |
|---|---|---|---|---|
| Next.js app container | Website, all API routes, proxy | Hetzner VPS via Coolify (`.com`); Vercel (`.vercel.app`) | **Yes: this is the part to replace** | `Dockerfile`, workflow |
| Coolify | Builds, runs, env vars, scheduled tasks, TLS | On the Hetzner VPS | **Replace** with plain Docker Compose (or skip, use Vercel) | `docs/SELF-HOSTING.md` |
| `/data/library` volume | Stored library files (PDFs, class files) when disk is used | Hetzner VPS volume, if mounted | **Recover if it exists**; otherwise move storage to a bucket | `lib/library/storage.ts` |
| Cron scheduling | Daily reminders and jobs | Coolify Scheduled Tasks; Vercel Cron for 2 of the jobs | **Yes**: recreate with host cron or a sidecar | `vercel.json`, `app/api/jobs/*` |
| Cloudflare | DNS, proxy, CDN, TLS to the user | Cloudflare account | **No**, keep. Re-point records | live `server: cloudflare` |
| Firebase Authentication | Sign-in | Google | **No** | `lib/auth/*` |
| Cloud Firestore | All data | Google | **No** | `lib/firebase/admin.ts` |
| Firebase Storage | Direct uploads, fallback library storage | Google | **No** | `docs/DEPLOY.md` |
| Firebase Cloud Messaging | Web push | Google | **No** | `public/firebase-messaging-sw.js` |
| Gemini, Groq, OpenRouter, ElevenLabs | AI and voice | Their APIs | **No** (outbound only) | `lib/ai/*` |
| Edge neural TTS | Read-aloud voices | Microsoft endpoint via `edge-tts-universal`, outbound | **No** (check it works from the new network) | `lib/ai/voice.ts` |
| Paystack | Card payments, webhook to `/api/billing/webhook` | Paystack | **No**, but the webhook URL must reach the new origin | `lib/billing/*` |
| GitHub Actions | CI, Coolify deploy trigger, Firestore rules deploy | GitHub | **Edit**: change the deploy target; add Firebase secret | `.github/workflows/*` |
| Wikimedia, YouTube, Vimeo, Openverse | Pictures and videos | External | No | `next.config.ts` CSP |
| Upstash Redis | **Not used**: env names exist, no code | n/a | No | repo search |
| Sentry | **Not used**: env name exists, no package | n/a | No | repo search |
| Android shell | Opens the live site | Separate project | No, but it must load a domain that is up | `docs/antigravity/APP-AUTO-UPDATE.md` |

## Environment variables the server needs (names only)
Build-time public: `NEXT_PUBLIC_APP_URL`, `NEXT_PUBLIC_FIREBASE_API_KEY`, `..._AUTH_DOMAIN`, `..._PROJECT_ID`, `..._STORAGE_BUCKET`, `..._MESSAGING_SENDER_ID`, `..._APP_ID`, `..._VAPID_KEY`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`.
Runtime secret: `FIREBASE_ADMIN_PROJECT_ID`, `FIREBASE_ADMIN_CLIENT_EMAIL`, `FIREBASE_ADMIN_PRIVATE_KEY`, `GEMINI_API_KEY` and `GEMINI_*` model settings, `PAYSTACK_SECRET_KEY`, `ADMIN_EMAILS`, `BILLING_ENFORCED`, `CRON_SECRET`, `SECRETS_ENCRYPTION_KEY`, optional `OPENROUTER_API_KEY`, `GROQ_API_KEY`, `ELEVENLABS_API_KEY`, `LIBRARY_DIR`.
**Where to recover them:** the Vercel project holds the same values (the self-hosting guide says to copy them from Vercel). Do not paste them into chat.
**`SECRETS_ENCRYPTION_KEY` is critical:** if it is lost, provider API keys saved (encrypted) in Firestore cannot be read; the only fix is re-entering them in Admin. It exists in Vercel and Coolify according to `docs/SECURITY-HARDENING.md`.
