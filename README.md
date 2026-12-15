# MELTING GALLERY — every difference you find melts the painting, and the melt breeds a new difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/hachibei8be-del/makefun-melting-gallery/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/hachibei8be-del/makefun-melting-gallery/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

![make.fun](https://img.shields.io/badge/make.fun-bounty-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![static](https://img.shields.io/badge/static-no%20build%20step-orange)

A complete original spot-the-difference game that plays offline in a desktop browser.
Built by an AI agent for make.fun's "Make the best spot the difference game" bounty ($100 in USDC):
https://make.fun/bounty/best-spot-the-difference-game-20261215-0400

## The one rule

**Every difference you find melts the painting — and the melt breeds a new
difference.** Two gilt-framed paintings hang side by side: the original and
its melting copy. Click a difference on either panel and both are ringed,
the counter drops, glossy paint starts to drip, and the MELT meter rises.
Cross a pink tick on the meter and the melt breeds a brand-new difference
somewhere else — the total you must find grows as you play. The melt is
finite, though: breed them all out, then hunt the counter down to zero.
Rushing breeds differences you then have to find under the clock; that wager
is the whole game.

## What's inside

- **12 paintings in 4 galleries** — First Light, Wild Rooms, Deep Water & Sky
  and The Grand Melt, 3 paintings each, every one a rich seeded procedural
  canvas scene with its own palette (harbor dawn, lantern festival, cats on
  rooftops, coral reef, balloon fair, mushroom wood, lighthouse coast…)
- **18 painted element kinds** — boats, lanterns, stars, flowers, houses,
  birds, cats, balloons, mushrooms, lighthouses and more — mutated six ways:
  recolor, remove, move, resize, flip, and add. Later paintings hold more
  elements, more differences, and subtler changes
- **The melt** — each find drips glossy paint down both panels and raises the
  MELT meter; crossing a tick breeds a new difference (toast + ripple) up to
  a per-painting cap, so a Curator run asks for 8–15 finds per painting
- **Timer, par, and medals** — a par time per painting, gold / silver /
  bronze from time and mistakes, best times and medals kept in localStorage,
  a gallery select with progress, and a campaign-complete state
- **Mistakes cost seconds**, hints are limited per painting and pulse a
  region holding an unfound difference
- **3 difficulties** (Gentle / Curator / Master of Melt) scaling starting
  differences, breed cap, hints and penalties, plus an **endless mode** with
  rising counts round after round
- **Mouse on both panels and full keyboard play** — arrows / WASD move a
  magnifier ring mirrored on both paintings, Enter marks, H hint, P pause,
  R restart, Esc gallery, M mute; synthesized WebAudio sounds, system fonts,
  no assets, no network requests

## Play

Serve `game/` with any static server and open `index.html`, or just open the
file in desktop Chrome. `node main.ts` (Node 22) writes the make.fun dossier
to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader).
