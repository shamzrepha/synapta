# Missing information

Questions the repository cannot answer, and what would settle each.

| # | Question | Why it matters | How to find out |
|---|---|---|---|
| 1 | Does the Hetzner server still exist? When is it deleted? | The origin still answers today; recovery is only possible while it exists | Hetzner console: server status, billing, deletion date |
| 2 | Is there a snapshot or backup, and are backups actually enabled? | The founder's invoice note mentions a backup charge | Hetzner console, Backups and Snapshots |
| 3 | Was `/data/library` mounted, and does it hold files? | Only data on that volume can be lost with the server | Coolify, app, Storages; then `du -sh` on the volume while the server is reachable |
| 4 | What exactly is the Coolify deploy webhook address, and why does it answer HTTP 405? | Explains the broken deploys since 28 Nov | GitHub secrets list (names only) and the Coolify Webhooks tab |
| 5 | Cloudflare: which DNS records exist for `sunrootlearn.com` and `www`, proxied or not? Which registrar holds the domain, and when does it renew? | Needed for the cutover plan | Cloudflare DNS page; registrar account |
| 6 | Is Coolify still reachable, and with what login? | It holds the environment variables and the volume | Try the dashboard in a browser; do not attempt to guess credentials |
| 7 | Are the Vercel environment variables complete and current? | The safest source of secrets | Vercel project settings (names, not values) |
| 8 | Is the Firebase project on the Blaze (pay-as-you-go) plan? Are budget alerts set? | Cost and quota behaviour | Firebase and Google Cloud console |
| 9 | Which Firebase Authorized domains and OAuth redirect URIs are set? | Sign-in fails on a new hostname without them | Firebase Authentication settings |
| 10 | Which Paystack webhook address is live, and is the business name set? | Payments must reach the new origin | Paystack dashboard, Settings |
| 11 | Home internet: provider, plan, upload speed, data cap, CGNAT, ISP terms on servers | Decides if a home server is viable | `speedtest`, ISP contract, router status page |
| 12 | Exact PC model: RAM slots, second drive bay, battery health, thermals | Upgrade path and reliability | Machine label and BIOS |
| 13 | Power: UPS capacity, typical outage frequency and length | Uptime | Log outages for two weeks |
| 14 | Are there other services on the Hetzner server (databases, scripts, SearXNG, uptime checks)? | Only the app is documented | Log in while it exists and list containers |
| 15 | Why are some APKs tracked in git and is `sunroot-mobile` pointing at `.com` or `.vercel.app`? | The Android app must load a live domain | Check the Capacitor `server.url` in the native project |
| 16 | Do the AI providers' paid terms prohibit training on your data? | Student data in prompts | Provider terms and account settings |
| 17 | The GAID children's provisions | Compliance design | Read the NDPC document in a browser (the automated fetch was blocked) |
