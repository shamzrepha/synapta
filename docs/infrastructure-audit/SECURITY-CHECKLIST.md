# Security checklist before exposing the home server

Sources: this audit and `docs/audit` reports (the security report is kept out of the repo until its serious items are fixed). No secret values appear here.

## A. Must fix or confirm before cutover
- [ ] **Deploy the Firestore rules.** The CI job that should do it has never succeeded (missing `FIREBASE_SERVICE_ACCOUNT` secret). The assignment-protection rule merged on 7 Dec is not live until someone runs `firebase deploy --only firestore:rules,firestore:indexes` or adds the secret.
- [ ] **Upgrade Next.js and zod.** The audit found Next 16.4.3 in the affected range of published advisories, including a response-injection issue on self-hosted deployments, which is exactly this setup. Run `npm audit --omit=dev` and bump before going public.
- [ ] **Origin reachable only through Cloudflare Tunnel.** The rate limiter trusts the first `x-forwarded-for` hop.
- [ ] **AI cost and abuse controls.** Signed-out and some AI paths skip quotas; per-student cost is not tracked. A home server does not cap Gemini or OpenRouter bills.
- [ ] **Children's data.** Confirm every AI provider is on a paid tier with no training on your data; personal details are not scrubbed from tutor prompts. Fix the sign-up age rule (privacy page says 16) with a lawyer's guidance (NDPA 2023, GAID 2025).
- [ ] **Account deletion** leaves chats, notes and attendance. Fix before schools onboard.

## B. Secrets
- [ ] Env file stored outside the repo, owner-only (`chmod 600`), never in a Docker image layer. Only `NEXT_PUBLIC_*` values are build arguments.
- [ ] Firebase Admin credentials: create a dedicated service account for the home server, grant only the roles needed, and rotate the key you copy from Vercel afterwards.
- [ ] `SECRETS_ENCRYPTION_KEY` backed up separately from the server.
- [ ] Rotate any password that was ever emailed in plain text (the Hetzner root password, per the founder's note).
- [ ] No secret in git, chat or logs.

## C. Network and host
- [ ] UFW default deny incoming; no port forwards on the router.
- [ ] Cloudflare Tunnel is the only path in; the router's admin page is not exposed; UPnP off.
- [ ] SSH: keys only, root login off, preferably reachable only through the tunnel or a VPN; `fail2ban`.
- [ ] Unattended security upgrades; monthly reboot window.
- [ ] Cloudflare: WAF managed rules on, "Bot fight" on, rate-limit rule on `/api/auth/*` and `/api/billing/*`, do not cache `/api/*`.
- [ ] The home machine is a dedicated server: no personal browsing, no other services, full-disk encryption considered (weigh against unattended reboots).

## D. Containers
- [ ] Container runs as the non-root `sunroot` user (already in the Dockerfile).
- [ ] Read-only root filesystem where possible, with writable tmpfs and the library volume only.
- [ ] Memory and CPU limits; no `--privileged`; no Docker socket mounted into the app. (Watchtower needs the socket: restrict it or use a pull script instead.)
- [ ] Image pinned by commit tag; keep the previous tag for rollback.

## E. Application
- [ ] Session cookie settings and CSRF review of cookie-authenticated writes (flagged by the security audit).
- [ ] CSP still allows inline scripts; plan nonces.
- [ ] File uploads: type, size and path checks on every upload route.
- [ ] Per-school and per-class authorisation checked on every route that takes a class or school id (batch 1 fixed the worst cases; more remain).
- [ ] CORS: no wildcard origins on credentialed routes.

## F. Data protection and backups
- [ ] Firestore scheduled export to a separate bucket or account.
- [ ] Library files either in Firebase Storage or backed up off-site.
- [ ] A written restore procedure and a restore test every quarter.
- [ ] Breach response steps written down; the school contract names who is controller and who is processor.
