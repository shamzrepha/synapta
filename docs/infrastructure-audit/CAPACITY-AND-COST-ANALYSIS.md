# Capacity, limits and cost

**No benchmark has been run.** Everything below is reasoning from the architecture, labelled ESTIMATE, and must be replaced with load-test results. Registered users, daily active users (DAU), requests per second and simultaneous users are four different numbers; they are not interchangeable.

## 1. What actually loads the machine
Facts from the repo:
- One Node process serves pages and about 370 API routes. Most routes wait on Firestore or an AI API; they use little CPU while waiting.
- Heavy AI work (Gemini, Groq, OpenRouter) runs on the providers' servers, not on this machine.
- PDF reading happens mostly in the browser (`pdfjs`); no server-side video or image processing was found (Next's image optimiser uses `sharp` if images are routed through it).
- Dynamic routes set long timeouts (`maxDuration` 30 to 300 s on about 87 routes), so a few slow AI calls can hold connections open.
- Rate limits and some caches live in process memory.

## 2. The first limits are not the PC
1. **AI quota.** The default model setup relies on Gemini free-tier quotas of about 500 requests per day per light model and about 20 for heavy ones (`docs/DEPLOY.md`). That supports "a few dozen active learners" by the repo's own statement. A school of 250 students would exhaust it in hours. Enabling billing removes the ceiling and creates a bill, so per-student cost tracking must come first.
2. **Firestore reads and writes** (billing and quotas on Google's side). The architecture audit found a teacher heatmap that reads every mastery document of a class on each view, and a global daily-spend counter every AI call increments.
3. **Home upload speed** matters mainly for library files and uncached assets.

## 3. Scenarios (ESTIMATE, to be verified)
Assumed machine: 4 cores / 8 threads, 8 GB RAM, SSD, one app container with a 2 GB memory cap.

| | Conservative | Expected | Optimised |
|---|---|---|---|
| Assumptions | Little caching, many slow AI calls held open, heatmap and chat polling uncached | Cloudflare caches `/_next/static` and public assets; chat polling lengthened; AI calls mostly short | Plus 2 app processes (needs shared rate-limit store), SSR pages cached where safe, AI work queued |
| Simultaneously active students (not registered) | roughly 100 to 200 | roughly 300 to 600 | roughly 800 to 1,500 |
| What the numbers mean | people actively clicking within the same minute | same | same |
| First thing to break | memory or open connections from long AI calls | AI provider quota or Firestore cost | home internet or power |
Rule of thumb for planning (ESTIMATE): peak simultaneous users are often about 5% to 15% of daily active users, and daily active users are often a fraction of registered users. 1,000 registered students might mean 100 to 300 daily active and 20 to 60 at the busiest minute. Replace with real analytics once available.

## 4. Traffic split
| Served by | What |
|---|---|
| Cloudflare cache (not the PC) | `/_next/static/*` chunks, fonts, icons, landing images, `llms.txt`, sitemap if cached |
| The PC | Dynamic pages, every API route, library file downloads from disk |
| Google (Firebase) | Sign-in, all data reads and writes, Storage uploads |
| AI providers | All model and voice generation |
| Paystack | Card capture; webhook reaches the PC |

## 5. Hardware verdict (INFERRED)
- **Can the i5 / 8 GB / 256 GB machine run the app?** Yes, for a pilot of one to three schools. The app is one container; the heavy services are external. Node memory per process is typically a few hundred MB (ESTIMATE); 8 GB leaves room for Ubuntu, Docker, the tunnel and a 2 GB app cap.
- **Do not build the image on it.** The build needed more than 4 GB in testing (`docs/SELF-HOSTING.md`). Build on GitHub.
- **Minimum practical RAM:** 8 GB. Upgrade to 16 GB if you want Coolify, local monitoring or two app processes.
- **Storage:** the image and logs are small; the library volume is the unknown. Keep 100 GB free. Use a second disk only for backups.
- **CPU limit:** concurrent SSR and JSON work, not AI. A laptop-class CPU thermal-throttles under sustained load; keep it ventilated.
- **Power:** a small PC typically draws tens of watts (ESTIMATE; measure with a plug meter). The founder's solar note suggests about one day of battery for PC plus router; unverified.
- **Network:** home upload speed and reliability decide user experience for non-cached traffic. Measure it; a few Mbps is thin for uncached library downloads.
- **Residential risks:** power cuts, router resets, ISP outages, ISP terms for running servers (check yours), and physical security of student data on a home machine.

## 6. Load-testing strategy
Tools: k6 (preferred) or autocannon, run from another machine against `test.sunrootlearn.com`, never against production during school hours.
1. **Baseline:** one user, each key flow, record response times: landing, login, dashboard, class page, notebook, practice, tutor, heatmap, library download.
2. **Ramp:** 10, 25, 50, 100, 200 virtual users, 5 minutes each. Watch `docker stats`, load average, memory, event-loop lag, Firestore reads per request, error rate.
3. **Mix:** 70% reading pages and notes, 20% practice submissions, 8% tutor chat, 2% teacher heatmap views.
4. **Spike:** 150 users logging in within one minute (a class starting).
5. **Soak:** 30 users for 2 hours; watch for memory growth.
6. **AI cost tests:** do not hit real AI at scale. Use a mocked provider, then a small paid test with cost logged per student.
7. **Pass criteria (set before testing):** for example p95 under 1.5 s for page routes, error rate under 1%, memory stable, no container restart.
Record the safe concurrency, then set Cloudflare rate limits just under it.

## 7. Cost comparison (ESTIMATES unless stated)
| | Hetzner + Coolify | Vercel | Home server (Option B) |
|---|---|---|---|
| Hosting | The founder's note says $5.73 for November (user-supplied, not verified here); the repo guide says a server of about €5 to €15 | Free plan is for non-commercial use; the repo guide quotes about $20 a month for a paid plan (unverified today) | Electricity and internet (already paid); a UPS if you do not have one |
| Firebase, AI, Paystack | Same in all three | Same | Same |
| Operations time | Medium | Low | Highest |
| Risk | Server provider | Vendor bill growth | Power, internet, hardware |
Verify current prices on each provider's pricing page before deciding; this document does not.

## 8. Cheapest reliable path
Stage 1: put `.com` on Vercel (current code, no server to pay for). Stage 2: build the home stack on a test hostname and prove it with the load test and a restore test. Stage 3: cut over only when it has been stable for two weeks, keeping Vercel as the standby. Revisit a small paid VPS if the home line proves unreliable: a paid VPS is cheaper than lost school trust.
