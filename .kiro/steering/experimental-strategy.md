---
inclusion: always
---
# Experimental Mode — Strategy Rules

## What it is
The experimental checkbox is an opt-in post-processing step applied on top of the
standard generator. It does NOT replace the normal scoring — it takes the normal
output lines and replaces the 2 most statistically common numbers per line with
numbers chosen by the minimum-competition strategy below.

## UI rules (as of v207 — do not change without updating this doc)

- The checkbox appears **below** the Generate Lines button on every game panel.
- Label text: `⚙ Experimental` in muted color. No badge, no OPT-IN text.
- The full disclaimer is shown **only on hover** via the native browser `title`
  attribute. No visible tooltip div, no always-visible text.
- Disclaimer text (exact — do not paraphrase in UI):
  > ⚠️ Experimental feature. This applies additional multi-strategy analysis to
  > refine your lines. The specific methodology is not disclosed. For entertainment
  > only — results are not predictions. By enabling this feature you acknowledge it
  > is experimental and for entertainment purposes only. It does not guarantee or
  > improve your odds of winning. Lottery outcomes are random.
- Checkbox ID pattern: `{prefix}ExpCb` (jtpExpCb, lxExpCb, cpExpCb, pbExpCb,
  mmExpCb, f5ExpCb, pickExpCb).
- Accent color: `#00c9a7` (teal) — used for checkbox accent, exp line cards,
  and Pick digit ball color when experimental is active.

## FAQ (as of v207)
A FAQ entry "What is the Experimental feature?" exists in the FAQ modal.
It explains: opt-in, off by default, methodology not disclosed, does not improve
odds, entertainment only. Do not remove or alter the disclaimer language.

## Payout assistant (chatReply) — all 7 games
Every `chatReply*` function handles questions matching:
`/experimental|exp mode|exp feature|what.{0,10}experimental|how.{0,10}experimental/`
Response is consistent across all games: opt-in, methodology undisclosed, does
not improve odds, entertainment only. When adding a new game, copy this pattern.

## Strategy protection
The UI label is deliberately vague. Do NOT expose the strategy name, formula, or
scoring weights in any user-facing text, tooltip, FAQ, or chatReply response.
The goal is to protect the approach from being reverse-engineered by lottery
operators or scrapers.

---

## Core strategy: Minimum Competition

The mathematical basis: the combination that the fewest other ticket holders pick
maximises expected prize share if it wins. Working backwards from public draw
frequency data gives us the exact shape of that target.

### For pool-based games (JTP, LottoX, Fantasy5, Powerball, MegaMillions)
Implemented in `generateExperimental(lines, freq, draws, poolSize, pickCount)`.

**Step 1 — Middle-frequency band**
- Compute p30 and p70 of all number frequencies across all draws.
- Restrict candidates to numbers whose frequency falls between p30 and p70.
- This is the "blind spot" — neither the hot numbers players chase nor the cold
  numbers contrarians target. It is the zone with the fewest competing tickets.

**Step 2 — Inverse pair co-occurrence scoring**
- Build a full pair co-occurrence table from all historical draws.
- Score each candidate by `sum(1 / (pairCount[pair] + 1))` across all pairs it
  would form with the numbers already kept in the line.
- Higher score = rarer pair combinations = fewer competing tickets.

**Step 3 — Sticky number penalty**
- Penalise numbers that appear disproportionately on player-chosen tickets:
  primes under 20 (2, 3, 5, 7, 11, 13, 17, 19), round numbers (10, 20, 30, 40).
- These are psychologically attractive and therefore over-represented in the
  ticket pool. Avoiding them reduces competition.

**Step 4 — Replacement**
- Replace the 2 most-frequent numbers in each normal line with the top-scoring
  candidates from the above. Sort the final line ascending.

### For Pick games (Pick 2, 3, 4, 5)
Implemented in `generateExperimentalPick(lines, draws, numDigits)`.

Pick games are digit-per-position (0–9), not pool-based, so the strategy adapts:

**Step 1 — Positional mid-frequency band (p25–p75)**
- For each position independently, compute the frequency of each digit (0–9)
  across recent draws (up to 150).
- Restrict candidates to digits in the p25–p75 band for that position.

**Step 2 — Positional pair co-occurrence penalty**
- Build a positional pair table: `pos_i:digit_a — pos_j:digit_b`.
- Penalise digit choices that frequently co-occur with already-chosen digits at
  other positions. Prefer rare cross-position combinations.

**Step 3 — Sticky digit penalty**
- Penalise digits 0 and 7 (most commonly played in Pick games).

**Step 4 — Spread enforcement**
- If all chosen digits fall within a 3-unit range (e.g. 3,4,4,5), nudge one
  digit by +4–6 to break the cluster. Sequential and near-sequential runs are
  over-represented in player picks.

### For CashPop
Implemented inline in `runAnalysisCashPop` when `opts.experimental` is true.

CashPop picks individual numbers from 1–15. Strategy:

**Step 1 — Mid-frequency band bonus (+40)**
- Numbers whose historical frequency falls between p25 and p75 receive a bonus.
- Numbers outside this band receive a penalty (–20).

**Step 2 — Sticky number penalty (–20)**
- Penalise 1, 3, 5, 7, 10, 13, 15 (psychologically popular picks in a 1–15 pool).

---

## Rules for adding a new game

When a new game is added to the analyzer, experimental mode MUST be wired in
before the feature is considered complete. Checklist:

1. **Identify the game type:**
   - Pool-based (pick N from 1–X) → use `generateExperimental()` with correct
     `poolSize` and `pickCount`. No new function needed.
   - Digit-per-position → use `generateExperimentalPick()` or extend it if the
     digit range differs from 0–9.
   - Single-number pick from small pool (like CashPop 1–15) → apply the inline
     mid-band + sticky penalty pattern from `runAnalysisCashPop`.

2. **Wire the endpoint:**
   - Read `req.query.experimental === '1'` and pass as `opts.experimental`.
   - Apply the experimental function AFTER the normal generator, BEFORE the
     `lines.map(...)` serialization.

3. **Pass the flag through serialization:**
   - Every `lines.map(...)` that builds the JSON response MUST include
     `experimental: l.experimental || false`.
   - Verify with: `curl ".../analyze/GAME?count=1&experimental=1"` and confirm
     `"experimental": true` in the response.

4. **Add the UI checkbox:**
   - Copy the `.exp-wrap` block from any existing game — it is a single `<div>`
     line placed **immediately after** the generate button.
   - Structure: `<div class="exp-wrap" style="margin:6px 0 0;text-align:center;">`
     containing a `<label>` with `title="{TOOLTIP}"` (full disclaimer text from
     the UI rules section above), checkbox with `id="{prefix}ExpCb"` and
     `accent-color:#00c9a7`, and `<span>⚙ Experimental</span>`.
   - ID pattern: `{prefix}ExpCb` (e.g. `jtpExpCb`, `lxExpCb`, `pbExpCb`).
   - No OPT-IN badge. No always-visible tooltip div. Hover only via `title`.
   - Patch the fetch call to append `+(document.getElementById('{prefix}ExpCb').checked?'&experimental=1':'')`.
   - Add experimental Q&A to the game's `chatReply*` function (see Payout
     assistant section above for the exact regex and response text).

5. **Visual indicator:**
   - Pool-based games: the `line-card` gets class `exp` (teal border/background).
     The label shows `⚙ Exp` via `exp-line-label` span.
   - Pick games: ball color and label color switch to `#00c9a7` (teal) when
     `l.experimental` is true.

6. **Syntax check and deploy:**
   - `node --check server.js` must pass before committing.
   - Test both `?experimental=0` (or absent) and `?experimental=1` live after deploy.

---

## What NOT to do

- Do not add a second toggle (e.g. "Contrarian" or "Minimum Competition") with a
  descriptive label. One vague checkbox protects the strategy better than two
  named ones.
- Do not mention "minimum competition", "blind spot", "pair co-occurrence", or
  "sticky numbers" in any user-facing text.
- Do not apply experimental mode to the normal scoring path — it is always a
  post-processing override, never a replacement for the base generator.
- Do not skip the sticky number penalty. It is the most directly defensible part
  of the strategy and the easiest to verify.
