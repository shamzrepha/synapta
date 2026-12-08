# Recommended self-hosting architecture (i5 8th gen, 8 GB, 256 GB SSD)

## 1. The three options compared
| | A. Everything self-hosted (app + database + auth) | B. **App at home, Firebase stays** (recommended) | C. Hybrid: home app, but static files and uploads in the cloud |
|---|---|---|---|
| What changes | Replace Firestore and Firebase Auth with Postgres and a self-run auth | Only the Next.js container moves | B plus object storage for files |
| Code rewrite | **Large**: 370 routes use the Firestore Admin SDK; rules, indexes, auth tokens | **None** | Small (storage adapter exists) |
| Student data risk | You own backups, patching, breach duty | Google holds data; you protect only the app and its keys | Same as B |
| Recurring cost | Electricity and internet only | Electricity, internet, Firestore reads (Google bills on use) | B plus a few dollars for storage (ESTIMATE) |
| Reliability | Home power and internet decide everything | App availability depends on home; data does not | Best of the three |
| Scaling limit | One machine | One machine; Firestore scales | One machine for the app only |
| Operational load | Highest | Low | Low to medium |

**Recommendation: B, adding C's file storage only if library files are large.** Nothing in the repo justifies replacing Firebase. It also removes the biggest risk of a home server: losing student data when the machine fails. The code already has a bucket fallback for library files, so C needs configuration, not rewriting.

## 2. Target design (Option B)
```mermaid
flowchart LR
  U[Students and teachers<br/>web + Android shell] --> CF[Cloudflare<br/>DNS, CDN, TLS, WAF]
  CF -- Cloudflare Tunnel<br/>outbound only --> CD[cloudflared container]
  subgraph HOME[Home server: Ubuntu Server 24.04, Docker Compose]
    CD --> APP[sunroot app container<br/>Next.js standalone :3000]
    CRON[cron container<br/>curl with CRON_SECRET] --> APP
    WT[Watchtower or pull script] -. pulls new image .-> APP
    VOL[(Library files volume<br/>/data/library)] --- APP
  end
  GH[GitHub Actions<br/>build image] -- push --> REG[GitHub Container Registry]
  REG -.-> WT
  APP --> FB[(Firebase Auth, Firestore, Storage)]
  APP --> AI[Gemini, Groq, OpenRouter]
  APP --> PS[Paystack API]
  PS -- webhook via CF --> CF
  APP -. backups .-> BK[(Off-site backup: Cloud Storage bucket or Google Drive)]
  UP[External uptime monitor] --> CF
```

## 3. Design decisions and why
1. **Build the image on GitHub, not on the PC.** The Dockerfile build ran out of memory on 4 GB (`docs/SELF-HOSTING.md`) and 8 GB is borderline during `next build`. Have GitHub Actions build and push `ghcr.io/shamzrepha/synapta`, and let the PC only pull and run. The `NEXT_PUBLIC_*` values are build arguments (they are baked into browser code), so store them as GitHub variables.
2. **Docker Compose, no Coolify.** Coolify's own services use RAM and open more attack surface. The app is one container, so Compose with `restart: always` is enough. (Keep Coolify only if the founder wants its dashboard and has 16 GB.)
3. **Cloudflare Tunnel, not port forwarding.** Residential ISPs often use CGNAT or change IPs; a tunnel needs no inbound port, no static IP and hides the home address. It also lets Paystack's webhook reach the app. (Confirm Tunnel limits and terms on Cloudflare's site; not verified here.)
4. **No reverse proxy needed.** Cloudflare terminates HTTPS; the tunnel talks to `http://app:3000`. Add Caddy only if more than one service shares the machine.
5. **Origin must not be reachable except through the tunnel.** `lib/security/api-guard.ts` trusts the first `x-forwarded-for` hop; direct access would let anyone spoof their IP (`docs/SECURITY-HARDENING.md` says the same).
6. **Cron**: a small container (or host `crontab`) calling the job routes with `Authorization: Bearer $CRON_SECRET`. Schedule all five job routes, not just the two in `vercel.json`: `streak-reminders` (18:00 UTC), `goals/reminders` (07:00 UTC), `session-reminders` (every 5 min), `weekly-finalize` (weekly; confirm the intended time in the route), `resume` (confirm purpose).
7. **Library files**: either mount a volume at `/data/library` and back it up, or leave it unmounted so the app uses the Firebase Storage bucket. Prefer the bucket: a laptop disk is the weakest part of this design.
8. **Large static assets**: keep `public/pitch` (82 MB) and APKs out of the image (already excluded) and serve from GitHub Releases or a bucket.
9. **Rate limits are in memory**: one container means they work; a restart resets them. Do not run two app replicas behind the tunnel without moving them to a shared store.
10. **Keep the Vercel deployment as the standby.** It is current and costs nothing extra to leave. Rollback is a DNS change.

## 4. Operating system and host settings
Ubuntu Server 24.04 LTS; automatic security updates; SSH keys only, root login off; UFW with everything inbound denied (the tunnel needs none); BIOS "power on after AC loss"; sleep and lid-close actions off; the machine and the router on a UPS; Docker log rotation; a swap file of 2–4 GB.

## 5. Failure modes the design must survive
| Failure | Effect | Mitigation |
|---|---|---|
| Power cut | Site down | UPS; auto boot; `restart: always` |
| Home internet down | Site down | Optional: second ISP or a phone hotspot; DNS fallback to Vercel |
| Disk failure | App lost, library files lost if on disk | Image is rebuildable from GitHub; use bucket for files; off-site backup |
| Image build breaks | No new deploys | Keep last known-good tag; Watchtower rollback by tag |
| Tunnel down | Site down | Monitor; restart policy; DNS fallback |
