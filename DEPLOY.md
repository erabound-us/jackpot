# Jackpot Analyzer — Deployment Guide

## Architecture
```
Browser → jackpot.allaml.ai → Fly.io (Docker, node server.js, port 8080)
```
- Hosted on Fly.io, app name `jackpot-ixupbg`, region `iad`
- Docker image built from `Dockerfile` (node:22-slim + Chromium for Puppeteer)
- Draw results come from post-draw Puppeteer scrapes of floridalottery.com. They're stored as JSON on the persistent volume (see below).

## Persistent data volume (added Nov 28 2026)
- Volume `jackpot_data` (1GB, iad, encrypted, daily snapshots kept 5 days) is mounted at `/data`. `DATA_DIR=/data` is set in `fly.toml`.
- Without it, every deploy or restart reset the live draw results to the committed JSON files.
- At startup the server merges the JSON shipped in the image INTO `/data`: nothing on the volume is dropped, and newer draws from the image are added.
- To **correct** a wrong live draw, edit the file in `/data` (`fly ssh console -a jackpot-ixupbg`). A deploy won't overwrite an existing draw.
- `deploy.ps1` stops if the volume is missing. Recreate it with: `fly volumes create jackpot_data -r iad -s 1 -a jackpot-ixupbg`
- Keep exactly 1 machine (a volume attaches to one machine).

## Domains (Cloudflare)
- `jackpot.allaml.ai` -> CNAME to `jackpot-ixupbg.fly.dev`. The zone route `jackpot.allaml.ai/*` has no Worker on purpose: it keeps Jackpot traffic going to Fly. Don't remove it.
- `allaml.ai` and `www.allaml.ai` are served by the separate Cloudflare Worker `trademl` (`E:\workspace\trademl\website`). `www` redirects to `allaml.ai`. Deploying Jackpot Analyzer never touches it.

## Seasonal themes
- The background theme changes automatically by date. To change a theme or the calendar, edit `tools\themes\build-themes.cjs`, run `node tools\themes\build-themes.cjs`, then stage `public/index.html` and deploy.
- Preview any theme with `https://jackpot.allaml.ai/?theme=halloween` (or another name). `?theme=off` hides it.

## Monitoring (added Nov 28 2026)
- `https://jackpot.allaml.ai/status` shows, for each game, the latest draw stored vs the draw expected.
- A daily report email at 7:00 AM ET goes to the `ALERT_EMAIL` secret (`baysphoton2@gmail.com`). It's the only email the site sends: at most one per day, and the subject says whether any game is not updating.
- No cloudflared tunnel in production (previous architecture, now obsolete)

---

## Deploying

```powershell
cd C:\Jackpot
.\deploy.ps1
```

This checks that the `jackpot_data` volume exists, runs `git commit` + `git push` on whatever is **staged** (the script does not `git add`, so stage your changes first), then runs `fly deploy` and scales to 1 machine.

After deploying, check `https://jackpot.allaml.ai/status`. After the next draw, confirm the game updated.

---

## Secrets (environment variables on Fly.io)

`email.config.json` is excluded from Docker. Email is configured via Fly secret:

```powershell
fly secrets set EMAIL_API_KEY=re_xxxxxxxxxxxxxxxxxxxx -a jackpot-ixupbg
fly secrets set EMAIL_FROM="Florida Jackpot Analyzer <noreply@allaml.ai>" -a jackpot-ixupbg
fly secrets set ALERT_EMAIL=baysphoton2@gmail.com -a jackpot-ixupbg   # daily 7 AM ET report recipient
```

No redeploy needed — Fly restarts the machine automatically when secrets are updated.

To verify:
```powershell
fly secrets list -a jackpot-ixupbg
```

---

## Useful Fly.io Commands

```powershell
fly status -a jackpot-ixupbg          # machine status
fly logs -a jackpot-ixupbg            # tail live logs
fly ssh console -a jackpot-ixupbg     # shell into running container
fly deploy                             # redeploy current code
fly secrets list -a jackpot-ixupbg    # list secrets
fly secrets set KEY=value -a jackpot-ixupbg
```

---

## Local Development

```powershell
cd C:\Jackpot
.\start_jackpot.ps1     # starts PM2 on port 7000
```

Local runs on `http://localhost:7000`. Email uses `email.config.json` locally.
PM2 is local-only — Fly.io runs `node server.js` directly.

---

## Files

| File | Purpose |
|------|---------|
| `fly.toml` | Fly.io app config (port 8080, region iad, 1 machine) |
| `Dockerfile` | Docker image definition |
| `.dockerignore` | Excludes `email.config.json`, PDFs, logs, backups, vault |
| `deploy.ps1` | One-command deploy: git push + fly deploy |
| `ecosystem.config.js` | PM2 config for local dev (port 7000) |
| `start_jackpot.ps1` | Local dev startup script |

---

## Knowledge Base
Full project docs: `vault/` (open in Obsidian)
Amazon Q prompts: `@jackpot-wiki` | `@jackpot-context`
Steering rules: `.amazonq/rules/project.md`

## Backups
Stable snapshots: `backups/stable-YYYY-MM-DD/`. The latest is listed in `.amazonq/rules/project.md` under "Backups".
Live data is also covered by Fly's daily volume snapshots: `fly volumes snapshots list vol_v8e9wm5gq16ox91v -a jackpot-ixupbg`.
