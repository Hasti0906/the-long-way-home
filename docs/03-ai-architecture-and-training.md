# My CV — Non-LLM AI Architecture & Self-Play Training Spec

> **Design Goal:** Build fast, genuinely smart, zero-LLM AI opponents that understand probability, engine building, stack-tucking, Life Goals, Misfortune risk, and opponent blocking—with distinct difficulty levels and fun playable personalities.

---

## 1. Two-Layer AI Architecture

*CV* splits cleanly into a **Tactical Dice Layer** (exact math) and a **Strategic Value Layer** (trained via self-play):

### Layer 1: Exact Expectimax Dice Solver (Tactical)
- **Why exact math works:** Order of dice doesn't matter. With 6 faces and $d \in \{4,5,6,7\}$ dice, the number of distinct multisets is $\binom{d+5}{5}$:
  - `4 dice`: 126 states
  - `5 dice`: 252 states
  - `6 dice`: 462 states
  - `7 dice`: 792 states
- **How a single turn is solved:**
  1. At the start of the AI's turn, pre-score every valid **outcome action** given the current 5-card market track:
     - Buying 0, 1, or 2 specific cards (including the `ON_TOP` vs `TUCK_UNDER` decision for Health/Knowledge/Relationships!).
     - Triggering `3 GOOD_LUCK` (taking the single highest-value card on the track for free).
     - Triggering `3 BAD_LUCK` (expected penalty of losing the least-valuable active top card, or spending an *Insurance* Event).
  2. Working backward from `rerollsLeft = 0` → `1` → `2`, compute the exact expected value $\mathbb{E}[V]$ of every possible subset of unfrozen dice to keep!
  3. On `Roll 1` and `Roll 2`, pick the exact keep-mask that maximizes $\mathbb{E}[V(\text{terminal state})]$.
- **Performance:** Precomputing transition tables for $k \in \{1..7\}$ rerolled dice takes milliseconds and lets an AI decide its exact optimal dice hold in **< 3–5 ms per turn**!

---

### Layer 2: Parameterized Strategic State Evaluator $V(\text{state})$ (Trained via Self-Play)

To score any candidate board state after buying card(s), the AI evaluates a clean vector of **~35 domain features** scaled by the current game phase (`earlyProgress` $\in [0, 1]$ based on remaining Age cards):

1. **Immediate & Marginal VP Features:**
   - Current exact VP (triangular stacks + Possessions + Personal Goal + Public Goals).
   - Marginal triangular upside: extra weight on deepening an existing Health/Knowledge/Relationship stack vs. starting a new stack of size 1.
2. **Engine Tempo Features (scaled down smoothly as `Old Age` nears!):**
   - Value of each active passive symbol (`HEALTH`, `KNOWLEDGE`, `RELATIONSHIP`, `MONEY`, `GOOD_LUCK`).
   - Penalty for active `BAD_LUCK` symbols on top cards.
   - Value of `+1 Extra Die`, `+1 Reroll`, `Change Die Face`, and `Convert Bad Luck` abilities multiplied by estimated remaining turns!
3. **Stack-Tucking Intelligence:**
   - Explicitly evaluates **both** `placeOnTop(card)` and `tuckUnder(card)` so the AI never accidentally buries an extra-die or dice-changer card in Early Adulthood, yet happily places a late-game multiplier on top!
4. **Life Goal Synergy Features:**
   - Fractional progress toward the AI's **Secret Personal Life Goal** and all **Public Life Goals** (e.g., if holding *Sound Mind, Sound Body*, value the *scarcer* of Knowledge vs. Health higher to complete pairs!).
5. **Risk & Misfortune Protection Features:**
   - Cost of exposing a high-value active card to Misfortune; value of holding an *Insurance* Event or `ignoreBadLuck` card.
6. **Opponent Awareness & Card Denial:**
   - Look at visible stacks of opponents and Public Goals: add a bonus weight when drafting a card that **blocks** an opponent from completing a big stack or snagging a huge Old Age Possession.
   - Track **Social Assistance** threshold (avoid handing an opponent a free card right as a deck empties, if avoidable).

---

## 2. Self-Play Training Pipeline (Runs on Any Normal CPU!)

### Stage A: Headless Simulation Gym
- Pure TypeScript engine (`src/engine/`) shared identically by **both** the web game and the Node.js training runner (zero rule drift!).
- Target speed: **500–2,000 full 4-player games/second** (using fast lookup dice probabilities during training).

### Stage B: Evolutionary Self-Play (CMA-ES / Tournament Evolution)
1. Initialize a population of 32–64 candidate weight vectors $\theta_i \in \mathbb{R}^{35}$.
2. Each generation, run round-robin 4-player matches (randomizing seating & Childhood drafts across fixed paired seeds to reduce dice variance!).
3. Fitness = **Win Rate** (primary) + **Average Score Margin** (secondary tie-breaker).
4. Update mean & covariance via **CMA-ES** (or elitist mutation + crossover) across **200–500 generations (~50,000–200,000 games)**.
5. Validate every checkpoint against a fixed **Hall of Fame** benchmark pool to guarantee monotonic improvement (no cycling).

### Stage C: Extracting Difficulty Tiers & Playable AI Personalities
From the training archive + small targeted weight nudges, export clean JSON weight profiles (`src/ai/profiles.json`):
- **Difficulty Tiers:**
  - **Casual (Easy):** Shallower lookahead + slight noise on dice holds (makes human-like optimistic gambles).
  - **Clever (Medium):** Mid-training checkpoint weights + exact 1-step dice solver.
  - **Master (Hard):** Fully converged CMA-ES champion weights + full exact 2-reroll Expectimax solver + opponent denial.
- **4 Fun Playable AI Personalities** *(selectable at game setup!)*:
  1. **The Daredevil ("Leo")** — Lower Misfortune aversion, aggressively chases `3 GOOD_LUCK` snipes & extra-die jobs.
  2. **The Tycoon ("Victoria")** — Prioritizes Work → Money → high-VP Possessions and *Collector / Self-Made* goals.
  3. **The Zen Scholar ("Maya")** — Prioritizes Health + Knowledge dice-control engine and safe, steady triangular stacks.
  4. **The Social Shark ("Sam")** — High opponent-denial weight, Relationship/Good Luck combos, and Public Goal sniping.

### Stage D (Optional Future Upgrade): Neural Value Net (PPO / TD-Self-Play) + ISMCTS
- Once the pure TypeScript simulator & CMA-ES champion are rock-solid, optionally export self-play trajectories to PyTorch to train a lightweight MLP value network + Information Set MCTS for even deeper multi-turn lookahead.
