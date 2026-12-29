# My CV — Master End-to-End Project Plan

> **Project:** `My CV` (Sub-project #1 under HQ [`../My AI Domain Game`](../My%20AI%20Domain%20Game/README.md))  
> **Vision:** A polished, store-shelf-feeling solo-vs-AI tabletop board game inspired by *CV*, featuring original humorous life-story cards, crisp icons & tabletop audio, exact Expectimax dice math, and self-play-trained AI opponents with distinct personalities.

---

## Tech Stack Decision (Clean, Zero-Drift Architecture)

- **Core Rules Engine & AI:** **TypeScript** (strict mode, zero UI dependencies) inside `src/engine/` and `src/ai/`.
  - *Why?* The **exact same code** runs both the playable browser tabletop AND the fast Node.js self-play trainer (100% zero rules drift between training and live gameplay!).
- **Frontend Tabletop UI:** **React + Vite + TypeScript + Tailwind CSS** (crisp 2D tabletop board, smooth card-flip & dice-roll animations, wood/linen textures, audio feedback).
- **Testing & Simulation:** **Vitest** (rules edge-case tests) + Node.js CLI runner for **Evolutionary Self-Play Training** and **10,000-game Balance Audits**.

---

## Phase 1 — Data Gathering & Asset Preparation *(Mostly Complete!)*

- [x] **1.1 Rules Research:** Verified exact *CV* rules (4–7 dice, 2 rerolls, frozen Bad Luck, 3 Bad Luck = Misfortune, 3 Good Luck = free card, up to 2 cards/turn, Health/Knowledge/Relationship top-or-tuck vs. Work/Possession forced-top, Social Assistance, leftmost track discard, Old Age end trigger, triangular scoring $\frac{n(n+1)}{2}$, fewest-cards tie-breaker). → [`docs/01-complete-rules-spec.md`](./docs/01-complete-rules-spec.md)
- [x] **1.2 Card Economy & Life Goals:** Locked all 8 exact Life Goal scoring formulas, 83-card deck structure (`12 Childhood / 26 Early / 20 Mid / 17 Old / 8 Goals`), and 12 orthogonal ability primitives. → [`docs/02-card-economy-and-life-goals.md`](./docs/02-card-economy-and-life-goals.md)
- [x] **1.3 AI Algorithm Design:** Designed 2-layer non-LLM AI (Exact Expectimax Dice Solver + Parameterized Evaluator + CMA-ES Self-Play). → [`docs/03-ai-architecture-and-training.md`](./docs/03-ai-architecture-and-training.md)
- [x] **1.4 Visual Vibe & Palette Locked:** Locked **Sky & Wisteria** (*Orange* × *The Irregular at Magic High School*) palette, 6 harmonized categories, placeholder art-slot design, and Banana master style prefix. → [`docs/04-visual-style-guide.md`](./docs/04-visual-style-guide.md)
- [x] **1.5 Author Complete 83-Card Dataset (`src/data/cards.ts`, `src/data/goals.ts`) & Banana Prompt Sheet (`docs/06-banana-card-prompts.md`):** Authored all 75 universal everyday life cards + 8 exact Life Goals (83 total) + exported all 75 grounded *Orange* Banana prompts!
- [x] **1.6 Graphics & Atmosphere Prototype First (User Priority):** Built the sunlit *Orange*-style anime wooden study desk (`desk-bg.jpg`), grounded notebook card back (`card-back.jpg`), horizontal sealed lavender envelope Life Goal back (`goal-card-back.jpg`), folded envelope web icon (`favicon.png`), proportional auto-fit 100vh physical tabletop, and synthesized Web Audio tabletop SFX!

---

## Phase 2 — Project Scaffolding & Core Rules Engine *(COMPLETE!)*

- [x] **2.1 Scaffold `My CV` App:** Initialized Vite + React + TypeScript + Tailwind + Vitest (`src/engine`, `src/data`, `src/components`, `scripts/`, `tests/`).
- [x] **2.2 Implement Deterministic State Machine (`src/engine/`):** Seedable Mulberry32 PRNG, Childhood 3-pick draft with First Sky-Blue Bicycle starter, 5-slot market track, 4–7 dice rolling & Bad Luck freezing, active dice manipulators (Flip 1 Die, Fix 1 Bad Luck, Borrow Neighbor Work), single-use Events, Misfortune + Shield events, 3 Good Luck free cards, buying up to 2 cards with Top-or-Tuck choice, leftmost track discard, Age transitions, Social Assistance catch-up, triangular + Life Goal Final Scoring, and fewest-cards tie-breaker.
- [x] **2.3 Playable Live Desk UI + Interim AI Opponents:** Wired full playable match into the sunlit wooden desk UI with step-by-step AI opponents (*Leo*, *Maya*, *Victoria*).
- [x] **2.4 Comprehensive Engine Unit Tests (`tests/engine.test.ts`):** 9/9 Vitest tests passing, including all 8 Life Goal formulas, tie-breaker, Misfortune shield, Top vs. Tuck stacking, and a 30-game multi-player bot fuzz test with zero deadlocks!

---

## Phase 3 — Building & Training the Non-LLM AI *(COMPLETE!)*

- [x] **3.1 High-Speed Exact Expectimax Dice Solver (`src/ai/diceSolver.ts`):** Precomputed exact multinomial probability tables for 1–7 dice + precomputed single/2-card turn purchase tables (~1 ms per turn, with exact 2-step Expectimax refinement on `MASTER`!).
- [x] **3.2 Strategic State Evaluator (`src/ai/evaluator.ts` & `src/ai/weights.ts`):** 24 phase-aware weights covering exact VP, triangular momentum, active engine tempo, Life Goal fractional synergy, Top-vs-Tuck optimization, Misfortune risk math, and public-only Opponent Denial.
- [x] **3.3 Evolutionary Self-Play Trainer (`scripts/train-ai.ts`):** Trained across **1,740 full 4-player simulated matches** on CPU; converged `MASTER` champion achieves **88.3% 4-player win rate** against 3 Phase-2 baseline bots (**79.2 VP vs. 49.1 VP**)!
- [x] **3.4 Difficulty Tiers & Personalities (`src/data/aiProfiles.json` + Setup UI):** Exported verified `CASUAL / CLEVER / MASTER` ladder (`41.3% > 28.7% > 27.5% >> 2.5%` baseline) + distinct personality offsets for *Leo (Daredevil)*, *Maya (Zen Scholar)*, *Victoria (Tycoon)*, and *Sam (Social Shark)*.
- [x] **3.5 Automated Balance Audit (`scripts/audit-balance.ts` → `docs/07-ai-training-and-balance-report.md`):** Verified **23.0%** first-player fairness (ideal = 25% in 4P), all 8 Life Goal win rates, and card-by-card win rates across 380 simulated matches!

---

## Phase 4 — Tactile Tabletop UI, Graphics & Feel

- [ ] **4.1 Tabletop Visual Design System:**
  - Warm wooden table surface, crisp linen-textured cards with clear color-coded category headers, readable cost pips, stack-depth indicators, and hover-zoom inspection.
- [ ] **4.2 Interactive Gameplay Loop:**
  - **Setup Screen:** Choose player count (2–4), pick your AI opponents & difficulties/personalities, view Public Goals & your Secret Goal.
  - **Childhood Draft Modal:** Clean 3-card opening draft with clear Bicycle first-player reveal.
  - **Main Tabletop Board:**
    - Top: Opponents' compact CVs (hover/click to inspect full stacks & active tokens) + Public Life Goals + Age Deck progress bar.
    - Center: 5-card Market Track (highlighting affordable cards live!) + Dice Tray with tactile click-to-lock dice, frozen Bad Luck indicator, and roll animations.
    - Bottom: Your full personal CV (stacked cards showing depth + top active symbols), your Hand of Events, and your Secret Life Goal peek toggle.
  - **Readable AI Turns:** Watch AI bots roll, lock dice, and slide cards into their CV at adjustable speed (Normal / Fast) with crisp action log & visual highlights so you can read what they're chasing!
  - **End-of-Game Life Summary Screen:** Animated score breakdown (Triangular Stacks, Possessions, Personal Goal, Public Goals) + a chronological "Your Life Story" recap!
- [ ] **4.3 Original Card Art & Tabletop Audio:**
  - Generate/integrate cohesive whimsical editorial illustrations for all 83 cards + Kenney tabletop SFX (toggleable sound/volume).

---

## Phase 5 — Checking, Testing & Game Balance Audit

- [ ] **5.1 Automated 10,000-Game Balance Audit (`scripts/audit-balance.ts`):**
  - Measure first-player advantage (is *First Bicycle* balanced around ~25% in 4P / ~50% in 2P?).
  - Check **all 8 Life Goals** win rates & average point yields (nerf/buff any outlier goal!).
  - Check **every single card's** pick rate and win-rate delta across 10,000 AI games to catch overpowered or dead cards!
  - Verify Misfortune frequency (~1–2 times per player per game—exciting, not punishing) and Social Assistance frequency.
- [ ] **5.2 AI Quality Check:**
  - Verify `Master > Clever > Casual > Random` win-rate ladder cleanly.
  - Verify each AI personality visibly wins via different strategies (e.g., Tycoon buys more Possessions, Zen Scholar builds deeper Health/Knowledge stacks).
- [ ] **5.3 Human Playtest & UX Polish:**
  - Play full 2P, 3P, and 4P matches end-to-end in the browser; verify zero soft-locks, clear rule tooltips, undo-safe dice selection, responsive layout, and snappy < 50 ms AI turns.

---

## Phase 6 — Future Ideas & Expansions (Post-V1)

1. ***Gossip & Fate* Expansion Mode:** Add optional Gossip cards (playful sabotage between players) and Fate cards purchased with leftover Good Luck symbols!
2. **Optional Witty AI Table Banter (Hybrid LLM Toggle):** Even though the AI plays purely with math/self-play, add an optional fun commentary feed where AI opponents react in character to your wild life choices (*"Wait, you dropped out of grad school to buy a yacht at 24?!"*).
3. **"Print Your Life Story" Poster / PDF Export:** At game end, export a funny illustrated 1-page resume poster summarizing your character's life journey and final score.
4. **Printable Print-and-Play (PnP) PDF Generator:** Export all 83 original cards at 300 DPI with cut lines so you can literally print *My CV* and play it physically with friends!
5. **Pass-and-Play / Online Multiplayer:** Play with human friends or hybrid (2 humans + 2 AI bots).
6. **Return to HQ for Game #2 (*Avalon*):** Reuse our polished tabletop UI patterns and tabletop audio system when we move back to `My AI Domain Game` to build our character-driven LLM social deduction game!
