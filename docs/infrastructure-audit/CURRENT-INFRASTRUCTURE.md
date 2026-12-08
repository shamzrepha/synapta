# Current infrastructure: what SunRootLearn runs on (audit of 8 Dec 2026)

Read-only audit. Nothing was changed, deployed or purchased. No secret values are in this document. Labels: **VERIFIED** (read in the repo or from a live response today), **INFERRED** (reasoned from evidence), **UNKNOWN** (see `MISSING-INFORMATION.md`).

## 1. The application (VERIFIED)
| Item | Finding | Evidence |
|---|---|---|
| Framework | Next.js 16.4.3 App Router, React 19, TypeScript | `package.json` |
| Backend | The same Next.js app: about 370 API routes under `app/api`, Node runtime (no Edge routes) | `app/api/**/route.ts`, no `runtime = "edge"` |
| Runtime | Node 24 (`engines >=24.12`, `.nvmrc` 24), npm | `package.json`, `.nvmrc` |
| Build and start | `npm run build`, `npm start`. Self-host build uses `output: "standalone"` when `SELF_HOST=1`, started with `node server.js` | `next.config.ts`, `Dockerfile` |
| Request guard | `proxy.ts` (Next 16 proxy): sign-in redirects, API write rate limit, cookie `__session` | `proxy.ts` |
| Auth | Firebase Authentication (email/password, Google). Server verifies tokens with the Firebase Admin SDK and sets a `__session` cookie | `lib/auth/*`, `app/api/auth/*` |
| Database | **Cloud Firestore** (Google), accessed server-side by the Admin SDK. No Postgres, Redis, Supabase, Prisma or Mongo code exists | repo-wide search: only unrelated hits |
| File storage | Library files: a **disk folder** (`LIBRARY_DIR`, default `/data/library`) if writable, otherwise a **Firebase Storage bucket**. Browser direct uploads go to Firebase Storage by signed URL | `lib/library/storage.ts`, `docs/DEPLOY.md` |
| Payments | Paystack: initialize, inline popup, signed webhook at `/api/billing/webhook` | `lib/billing/*`, `docs/SELF-HOSTING.md` |
| AI | Google Gemini (several models and fallback chains), Groq, OpenRouter, plus optional ElevenLabs; browser-style Edge neural voice via `edge-tts-universal` | `lib/ai/*`, `.env.example` |
| Push notifications | Firebase Cloud Messaging web push (`firebase-messaging-sw.js`) | `public/`, `.env.example` |
| Real-time | **No WebSockets or SSE server.** Chat uses polling (a 3-second poll was noted in the 19 Nov audit). The only server-side WebSocket is the outbound Edge-TTS client | repo search |
| Background jobs | HTTP endpoints called by a scheduler with `Authorization: Bearer $CRON_SECRET`: `streak-reminders`, `goals/reminders`, `jobs/session-reminders`, `jobs/weekly-finalize`, `jobs/resume` | `app/api/jobs/*`, `lib/security/cron.ts`. `vercel.json` schedules only two of them |
| Rate limiting | **In process memory** (a `Map`), with an optional shared store; no Redis code | `lib/rateLimit.ts`, `lib/security/api-guard.ts` |
| Observability | `SENTRY_DSN` is listed but no Sentry package exists. Errors go to Firestore (`/api/client-errors`) and `console` | 19 Nov audit, `docs/product-intelligence/` |
| Mobile | Android app is a Capacitor shell that opens the live site (separate project `sunroot-mobile`, not in this repo) | `docs/antigravity/APP-AUTO-UPDATE.md` |

## 2. Where it is deployed today (VERIFIED from live requests, 8 Dec 2026)
Two separate deployments of the same repository exist:

| Address | What serves it | Commit running now | How it updates |
|---|---|---|---|
| `https://sunrootlearn.vercel.app` | Vercel | `26d74b9` (7 Dec 2026, latest main) | Automatically on every merge |
| `https://sunrootlearn.com` | Cloudflare in front of an **origin server** (the Hetzner/Coolify one) | **`b3d6eec` (26 Nov 2026)**, ten merges behind | Coolify, triggered by GitHub Actions after CI |

Both answer `/api/health` with 200 today. So **the old server is still running right now**, serving a frozen 26 Nov build. (`curl` of `/api/version` on both hosts.)

## 3. How it was hosted before the subscription expired (VERIFIED where cited, otherwise INFERRED)
1. **Hetzner Cloud VPS** ran everything for `sunrootlearn.com`: a Linux server with **Coolify** installed on it. The kit says Ubuntu 24.04 with 8 GB RAM recommended (`docs/SELF-HOSTING.md`). The actual plan: the founder's handoff note says CX33 (4 vCPU, 8 GB, 80 GB), created 19 Nov 2026. That note is user-supplied, not repo evidence.
2. **Coolify** (a self-hosted deploy dashboard) pulled `shamzrepha/synapta` `main`, built the repo `Dockerfile`, and ran the container on port 3000 with health check `/api/health`. It held the environment variables, the HTTPS certificate, the `Scheduled Tasks` for the cron jobs, and a **persistent volume at `/data/library`** (`docs/SELF-HOSTING.md`, `docs/antigravity/NEXT-OPS-TASKS.md`).
3. **Cloudflare** sat in front: DNS and proxy for `sunrootlearn.com`, SSL mode Full (strict) (`docs/SELF-HOSTING.md`; live responses carry `server: cloudflare` and `cf-ray`).
4. **GitHub Actions** (`deploy-coolify.yml`) called a Coolify deploy webhook after the CI quality gate passed.
5. **Everything else stayed external:** Firebase Auth and Firestore, Gemini, Groq, OpenRouter, Paystack.
6. **No database container, no Redis, no separate worker containers.** One app container. (`Dockerfile` has a single service; no `docker-compose.yml` exists.)

### The deploy automation is failing (VERIFIED)
- The workflow's last **successful** run was **26 Nov 2026 15:21 UTC**, which is exactly when commit `b3d6eec` was merged and what `.com` serves now.
- Since 28 Nov every run failed with **"Coolify answered HTTP 405"** (the log line the workflow prints). 405 means *method not allowed* from something that did answer; it is not a refused connection or a timeout. What answers at the stored webhook address cannot be told from the repo (UNKNOWN: the address is a GitHub secret).
- Conclusion: no deploy has reached `.com` for 12 days. The cause may be the expired server, a changed Coolify endpoint, or a webhook that now points somewhere else.

### The Firestore rules deploy has never worked (VERIFIED)
`deploy-firestore.yml` failed on every recorded run, including today's push, with "Add the FIREBASE_SERVICE_ACCOUNT secret…". The rules in the repo (including the assignment fix merged on 7 Dec) are therefore **not deployed** unless someone ran `firebase deploy` by hand.

## 4. What happens when Hetzner expires
- The server continues to answer until Hetzner suspends or deletes it. That has not happened yet: the origin responds today. **Hetzner's grace period and deletion date are UNKNOWN** and must be checked in the Hetzner console now.
- When it goes: the site at `sunrootlearn.com` shows a Cloudflare origin error. Nothing else breaks, because users, learning data, billing records and AI are not on that server. The Android app (which loads the live site) would show its offline page.
- **What would be lost with the server:** the Coolify configuration and environment variables, the HTTPS certificate (re-issuable), and **any files in the `/data/library` volume** if the volume was mounted. Whether library files exist on disk or in the Storage bucket cannot be told from the repo. **Do not assume Hetzner holds backups.** The founder's note says Hetzner backups were billed, but that is also unverified.

## 5. What still works without Hetzner (VERIFIED/INFERRED)
Firebase Auth, Firestore and Storage; Gemini, Groq and OpenRouter; Paystack; the GitHub repository and CI; the Vercel deployment (`sunrootlearn.vercel.app`) running the newest code; Cloudflare account and DNS (assuming the domain is still there, UNKNOWN).

## 6. Small facts worth knowing
- `/api/version` on a self-hosted build reports whatever commit the Docker build was given; fixed in PR #94, and `.com` now reports a real commit.
- `public/sunroot-3.2.apk` and `sunroot-3.3.apk` are tracked in git (the project rule says no APKs). `.dockerignore` keeps them and `public/pitch` (82 MB) out of the image.
