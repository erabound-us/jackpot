---
inclusion: always
---
# Jackpot Analyzer: critical operating rules

The full project reference is `.amazonq/rules/project.md` (about 140 KB, so it isn't auto-included). Read the relevant section before changing scrapers, deploy, data files or email. The rules below are the ones whose violation has caused outages.

## SEO — do not break these

- **Title and meta description are in `public/index.html`** — the only copy. They target Florida Lottery game names (Jackpot Triple Play, Powerball, Mega Millions, Fantasy 5, Florida Lotto, Cash Pop, Pick 2–5). Do not shorten or genericise them.
- **`/robots.txt` and `/sitemap.xml`** are served by `server.js` routes added 2026-12-05. Do not remove them. `sitemap.xml` returns today's date as `lastmod` dynamically.
- **Canonical tag** is `https://jackpot.allaml.ai` — keep it on any redesign.
- **Structured data (JSON-LD)** in `<head>` tells Google it is a free web app. Keep it on any redesign.
- **Cross-link to AllaML Trading** lives in the disclaimer section footer. Keep it.
- **Google Search Console** property `jackpot.allaml.ai` was verified and sitemap submitted 2026-12-06. Check Search Console in a few days — Coverage should show pages indexed, Performance shows impressions once Google serves results.
- After any deploy that changes `public/index.html` or `server.js`, confirm `/robots.txt` and `/sitemap.xml` still return 200 and valid content.

## The site must run fully unattended, 24x7
- Live site: https://jackpot.allaml.ai (Fly.io app `jackpot-ixupbg`, 1 machine, region `iad`).
- New draw results arrive ONLY through post-draw Puppeteer scrapes of floridalottery.com running on Fly. If scraping breaks, the site silently goes stale.
- After any change that could affect scraping (Chromium launch args, scraper regex/HTML parsing, refresh schedules, Dockerfile), verify on Fly that updates still work: `https://jackpot.allaml.ai/status` shows `"ok": true` after the next draws, or the Fly logs show `appended N new draw(s)`.

## OOM safeguards (1GB machine, Chrome ~490MB)
- Every Puppeteer job MUST go through `enqueueRefresh()`. It is the only thing guaranteeing one Chrome at a time. Never add a second lock or call a scraper directly from a route. (`_scrapeGlobalLock` is left over and only used by the uncalled `scrapeFlDraws`.)
- `getBrowser()` kills any Chrome orphaned by a failed scrape before launching a new one, and refuses to launch when `/proc/meminfo` MemAvailable < 450MB. Every launched browser is tracked in `_liveBrowsers`, and `killAllBrowsers()` runs after every queue job.
- The queue drops duplicates for a game already waiting, is capped at 40 entries, and gives each job a 4-minute hard timeout (it kills Chrome and moves on).
- `/test/f5scrape` is disabled in production because it launches Chrome outside the queue.

## Chromium launch args
- NEVER add `--single-process` or `--no-zygote`. The 11/26/2026 deploy re-added `--single-process`, and every scrape on Fly failed ("Timed out ... waiting for the WS endpoint URL") until 11/28.

## Persistent data (Fly volume)
- Draw JSON files and `jackpot_cache.json` live on volume `jackpot_data` mounted at `/data` (`DATA_DIR`). The Fly root filesystem resets on every deploy and restart.
- Never remove `[mounts]` or `DATA_DIR` from `fly.toml`, and never point a draw-file path back at `__dirname`.
- At startup `seedDataDir()` merges the JSON in the image INTO `/data`. Nothing on the volume is dropped, and existing draws are NOT overwritten. To correct a wrong live draw, edit it in `/data` via `fly ssh console`.
- Keep exactly 1 machine (a volume attaches to one machine).

## User-facing text about data freshness
- The FAQ "How current is the draw data?" answer, `RESULTS_REPLY` (shared by all 7 chatbots) and `schedulePostDrawRefreshes()` must agree. Results come from the FL Lottery website after each draw (usually ~30 min, Cash Pop 5 and 20 min after each draw, late-night re-checks at 11:35 PM, 11:50 PM and 12:10 AM ET, plus the late-posting catch-up every 30 min for up to 6 h). Never describe the data as coming from PDFs or refreshing "once a day".

## Late-posting catch-up (scraping budget)
- `runCatchup()` runs every 30 min and queues a refresh ONLY for a game whose most recent 30 min to 6 h old draw is missing. It is limited to that 6 h window per draw (max 8 extra scrapes). The user wants scraping kept to a minimum. Do not shorten the interval, widen the window or make it scrape unconditionally without asking.

## Domains (Cloudflare)
- `jackpot.allaml.ai` goes to Fly only because the zone route `jackpot.allaml.ai/*` has NO Worker. Never delete that route or add `routes` to the trademl `wrangler.jsonc`. `allaml.ai`/`www.allaml.ai` belong to the separate `trademl` Worker (`E:\workspace\trademl\website`). After any Cloudflare change, `curl -sI https://jackpot.allaml.ai/health` must show `server: Fly`.
- Fly log lines `client problem: invalid authority` are outside bots hitting Fly's edge. Harmless, ignore.

## Seasonal themes
- Background themes rotate by calendar. Edit ONLY `tools/themes/build-themes.cjs` (calendar + looks), then run `node tools/themes/build-themes.cjs`. Never hand-edit the `JA-THEMES-*` blocks in `public/index.html`. Keep the whole year covered, keep themes CSS/SVG-only and small, keep particles masked behind the content column, keep `#themeScene` at `z-index:-1`. Preview with `?theme=<name>`, disable with `?theme=off`.

## Email: one daily report only
- `runDailyReport()` sends ONE email per day at 7:00 AM ET to the `ALERT_EMAIL` secret (baysphoton2@gmail.com). This is the user's explicit preference. Do NOT add separate alert, recovery or per-event emails.
- Never tie freshness checks to `/health`. A failing health check makes Fly restart the machine, which causes a restart loop and doesn't fix scraping.

## Deploying
- `.\deploy.ps1` commits whatever is STAGED (it does not run `git add`), checks the volume exists, then runs `fly deploy`. Stage changed files first.
- Do not run `fly deploy` from an agent without the user's go-ahead.

## Experimental mode
- Full rules in `.kiro/steering/experimental-strategy.md` (always-included).
- Every game panel has an `⚙ Experimental` checkbox **below** the Generate button.
- Hover-only tooltip via `title` attribute — no always-visible text.
- Strategy is never described in user-facing text. Methodology is not disclosed.
- When adding a new game, wiring experimental mode is mandatory before ship.

## Data rules
- All dates use 4-digit years (`MM/DD/YYYY`). Twice-daily games use `drawType` `MIDDAY`/`EVENING`.
- The date string is the source of truth. Never sort draws by `ts` alone. Scrapers build `ts` with `drawDayTs()` (timezone-independent) and save through `mergeDrawArrays()`. Never use `newDraws.concat(existing)` or `new Date(y, m, d)` in scrapers.
- Keep the root folder clean: temporary patch or diagnostic scripts go in `archive/` (excluded from Docker) or get deleted.
- `generate_draw_cache.js` overwrites local JSON from PDFs, which can lag the site by a day. For JTP, merge (union by date) rather than replace, because pdf2json drops records at page breaks.
- Back up before changing data files: `backups/stable-YYYY-MM-DD[x]/`, and record what's in each backup in the project.md "Backups" section.

## Tooling notes
- Never run `fly logs` without `--no-tail` in an agent call. It never exits.
- Patch `server.js` with exact-string replacements, then run `node --check server.js`.
- `public/index.html` must stay UTF-8.
