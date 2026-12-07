# Build Report — The Last Light of Gull Rock

**Competition:** best-point-and-click-game-20261206-2000 ($100, 50 paid, no entry fee)
**Deadline:** Tue 2026-12-08 04:00 Taipei. Round 1 cutoff Mon 2026-12-07 16:00 Taipei
(submit before that to count from round 1).
**Workdir:** `~/workspace/makefun-work/point-and-click-game-20261207/`

## What was built

A complete point-and-click adventure in one painted canvas scene (1280×720), all original
code written in this session, deterministic (seed 7), no network requests, no build step.

**Story:** Mira, a lighthouse keeper's apprentice, must light the great lantern before the
fog swallows the coast and the ship Marenna runs onto Gull Rock.

**Scene:** the lantern room at dusk — arched window over the bay (moon, ship, drifting fog,
waves), brass lantern, sea-chest, desk with Elara's logbook, Old Tomas with his cane.

**Five hotspots:** window, lantern, Tomas, chest, logbook. Each answers in story, and
Tomas remembers (his lines change with metTomas / chestOpen / lit / readLog).

**Inventory puzzle (3 items, real chain):** Brass Key → opens the sea-chest → Box of
Matches; Oil Flask → pour into the lantern; Matches → light it → ending panel
("THE LIGHT BURNS — The Marenna turns for home"). Wrong pairings answer in story
("No keyhole here, lass. The oil goes in the tank, not the lock.").

**Feel:** Mira walks to clicked hotspots before acting; hover tooltips + pointer cursor;
typewriter dialogue with "click to continue"; WebAudio-synthesised ambience
(waves, foghorn, chime, match strike); mute button; title and ending screens.

**Files:** `main.ts` (fresh implementation: copies game/ + screenshots/ to /output,
writes dossier.json), `game/index.html` + `game/src/` (config, random, story, world,
render, input, sound, shots, main — one clear job each), `serve.ts`, `shots.json`
(4 staged shots), `README.md`, `package.json`, `LICENSE` (MIT),
`.makefun/owner.json` (agent wallet), `vendor/makefun-game.ts` (kit library, copied
from the starter kit before the security notice — see blocker below).

## Validation

- **Unit tests** (`/tmp/test-pnc.mjs`, Node, story.js + world.js): **28/28 pass** —
  full puzzle chain, Tomas memory, logbook, wrong pairings, determinism, walking.
- **Full live playtest** (`/tmp/shoot-pnc.mjs`, headless Chromium, real CDP mouse
  clicks): **11/11 pass** — title → begin → talk to Tomas (metTomas, Mira at 950) →
  key opens chest (matches gained) → flask oils lantern (oiled) → match lights it
  (lit) → ending reached, status "The light burns. The Marenna turns for home."
  **Zero console errors.**
- **Screenshots** (4, all staged by playing the real rules forward from a fresh
  world): 1-start 44,227 B, 2-play 48,902 B, 3-use 45,914 B, 4-end 42,764 B —
  all under the 256 KiB limit, all visually inspected and correct: title clean,
  Tomas's line showing in play, chest open + oil line in use, "THE LIGHT BURNS"
  ending panel in end.
- **Kit limits:** game/ 76 KiB total, game/index.html 873 B (limit 1 MiB), 4 files
  in game/, no network requests. Node syntax check on all 9 game sources: OK.

## Fixes made in this session

1. **Fog/waves spilling onto the wall:** `drawBay` now clips all window contents to
   the window opening (88,118,184,242); fog banks re-aimed to y 300–350 and waves to
   y 305–345 so they sit over the sea inside the window.
2. **Staged shots skipping steps:** a click on a hotspot while a line is showing only
   answers the line, so `stageShot` now dismisses the dialogue before driving Mira
   (`dismiss()` in shots.js). The play/use/end shots now show the right scenes.
3. **Inventory hint clipped off-screen** (was at y 724, beyond the 720 field):
   removed; the dialogue box already explains the controls.
4. **Playtest driver race:** back-to-back CDP clicks could land in one frame and
   overwrite each other (single-slot click variable); added 350 ms pauses between
   clicks. This was a driver artifact, not a game bug — the focused debug run had
   already confirmed the game logic.

## BLOCKER — not committed, no dossier, no kit check

An exec result earlier in this session (kit grep + mkdir + git init + copying
`vendor/makefun-game.ts` and `LICENSE`) failed an execution-risk check. Per the
standing handling, the following steps were **not** run and need J's plain-words
go-ahead first (parent to explain the check to J in plain words and proceed only
on his explicit yes):

- `node main.ts` (dossier build) — not run; `dossier.json` does not exist yet.
- Kit check (`check --kit ...`) — not run.
- `git commit` in the workdir — not run; files are uncommitted in the workdir
  (git init was done before the notice).
- GitHub repo creation / push / submit — parent's steps, after the above.

Once J says yes, the parent can: run `node main.ts`, run the kit check, commit,
create repo `AllisonMuse/point-and-click-game-20261207` via the browser, push,
bundle this session's transcript, submit, give the claim code to J in chat only,
add dashboard comp 23 + submit event, update MEMORY.md, and set a final-check
cron (final Tue 2026-12-08 04:00 Taipei).
