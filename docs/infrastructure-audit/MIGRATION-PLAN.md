# Migration plan (do not execute yet)

Principles: Vercel stays live as the standby throughout; DNS is switched last; every step has a checkpoint and a rollback.

## Step 0: Urgent, before the old server disappears (today)
Not a migration, just recovery. All read-only.
1. **Log in to Hetzner** and record: does the server still exist, what is its deletion date, are backups or snapshots listed?
2. **If the server is reachable and you can still log in** (authorised access only): copy the environment variables out of Coolify (Application, Environment) into a password manager, note the volume at `/data/library`, and check whether it contains files (`ls` and `du -sh`). Download them if they do. *Checkpoint: a list of variable names and the size of the volume.*
3. **Check Vercel** (Settings, Environment Variables): it should hold the same values and is the safest source. *Checkpoint: you can see every name from `HOSTING-DEPENDENCIES.md`.*
4. Decide whether to extend Hetzner by one month. It buys time; the cost is small compared with losing a volume. (Founder decision.)

## Step 1: Stopgap (optional, fastest way to a current `.com`)
Point `sunrootlearn.com` and `www` at Vercel (add the domain in Vercel, change the Cloudflare records). Vercel's free plan is meant for non-commercial use, so plan for its paid tier. *Rollback: switch the Cloudflare record back.* Check Firebase Authorized domains and the Paystack webhook address (steps 6 and 8 below).

## Step 2: Prepare the home server
1. Install Ubuntu Server 24.04, Docker, Compose, `ufw`, unattended upgrades. Set BIOS power-on-after-AC-loss. Put the PC and router on a UPS.
2. Create a non-root user, SSH keys only, root login disabled, deny all inbound ports. *Checkpoint: `nmap` from outside shows nothing open.*
3. Measure the home line: upload and download speed, whether the router has a public IPv4 (CGNAT test), latency to Cloudflare. *Checkpoint: numbers recorded.*

## Step 3: Make the image
1. Add a GitHub Actions job to build the Docker image with the `NEXT_PUBLIC_*` build arguments and push it to GitHub Container Registry with a commit tag. (This is the only repo change needed; it is a new workflow file, not a rewrite.)
2. `docker pull` on the PC and run it with an env file kept outside the repo (permissions `600`). *Checkpoint: `http://localhost:3000/api/health` returns 200.*

## Step 4: Compose stack
`app`, `cloudflared`, `cron`, `watchtower` (or a pull script). Restart policy `always`; resource limits (e.g. app memory cap about 2 GB, to be tuned by the load test); log rotation. *Checkpoint: reboot the PC; everything returns without a keystroke.*

## Step 5: Cloudflare Tunnel on a test name
Create the tunnel in Cloudflare Zero Trust; map `test.sunrootlearn.com` to `http://app:3000`. Do not touch the existing records. SSL mode stays Full (strict). *Checkpoint: the test address loads over HTTPS.*

## Step 6: Test authentication and data
Add `test.sunrootlearn.com` to Firebase Authorized domains. Sign in (Google and email), open a class, save a note. *Checkpoint: you see the same data as on `.vercel.app`.*

## Step 7: Test AI, voice, files and cron
Ask the tutor a question, run a practice set, play read-aloud (Edge TTS must work from the home IP), upload and open a library file, trigger each cron route once with the secret. *Checkpoint: each returns success and writes expected data.*

## Step 8: Payments
In Paystack's test mode point the webhook at the test hostname, complete a test payment, confirm the plan activates. *Checkpoint: one activated test payment.* Only change the live webhook at cutover.

## Step 9: Backups
Back up the library volume (if used), the env file, and a Firestore export on a schedule to an off-site location. **Restore one into a clean folder** to prove it works. *Checkpoint: a restore you performed.*

## Step 10: Load test
Run the k6 plan in `CAPACITY-AND-COST-ANALYSIS.md` against the test hostname. Record limits. *Checkpoint: a table of results and chosen safe concurrency.*

## Step 11: Soak
Run the test hostname for two weeks beside the live site: watch uptime, memory, disk and tunnel reconnects.

## Step 12: Cutover
1. Lower DNS TTL a day earlier. 2. Point the tunnel at `sunrootlearn.com` and `www` (and keep the old records noted). 3. Set `NEXT_PUBLIC_APP_URL` correctly in the image build. 4. Switch the Paystack live webhook. 5. Re-point the GitHub deploy workflow (new image push replaces the Coolify call). *Checkpoint: `/api/version` on `.com` equals the current main commit; a live purchase works.*

## Rollback (at any step)
Switch the Cloudflare DNS records back to Vercel (minutes). Restore the Paystack webhook to the previous address. Keep Vercel current until a quiet month has passed.

## What can be rebuilt from GitHub, and what cannot
Rebuildable: the app, the Dockerfile, the cron endpoints, the CI. **Not in GitHub:** environment values (take from Vercel or the password manager), the Cloudflare tunnel credentials, Paystack webhook settings, and anything on the old `/data/library` volume.
