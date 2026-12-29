# The Long Way Home — Solo-vs-AI Life-Story Tabletop Board Game

> **Live Web Play (GitHub Pages):** `https://hasti0906.github.io/the-long-way-home/`

A cozy, illustrated digital tabletop board game inspired by *CV (Curriculum Vitae)*—set on a sunlit wooden study desk with a grounded slice-of-life watercolor & stationery aesthetic, **75 custom-illustrated everyday life cards**, **8 Life Goals**, tactile Web Audio sound effects, and **self-play-trained Expectimax AI opponents**.

---

## Highlights

- **Complete 83-Card Illustrated Deck:** 12 Childhood, 26 Early Adulthood, 20 Middle Age, 17 Old Age cards (all 75 uniquely illustrated in web-optimized `.webp`) + 8 exact Life Goal cards.
- **Full Authentic Rules Engine (`src/engine/`):**
  - 3-card pass-left Childhood draft (*First Sky-Blue Bicycle* goes first!)
  - 4–7 custom life-aspect dice with up to 2 rerolls & automatic **Bad Luck** freezing
  - **3 Good Luck** = take any market card free · **3 Bad Luck** = **Misfortune** (preventable with Event shields)
  - Buy up to 2 cards per turn with **Place on Top vs. Tuck Underneath** stacking for Health, Knowledge & Bond
  - Active card abilities (*Extra Dice*, *Extra Reroll*, *Flip 1 Die*, *Fix 1 Bad Luck*, *Borrow Neighbor Work*, *Keepsake Discount*, *Stack VP Multipliers*, *Peaceful Retirement*, and single-use *Events*)
  - Leftmost market cycling, Age transitions with **Social Assistance** catch-up, triangular set scoring ($\frac{n(n+1)}{2}$), and fewest-cards tie-breaker
- **Trained Non-LLM AI Opponents (`src/ai/`):**
  - **Exact Expectimax Dice Solver** precomputing exact multinomial probabilities over 1–7 dice (~1 ms per turn, with 2-step lookahead on *Master*)
  - **Evolutionary Self-Play Trained Weights** (1,740+ simulated 4-player matches — **88.3%** win rate vs. heuristic baseline)
  - **3 Difficulty Tiers** (`Casual` / `Clever` / `Master`) & distinct opponent personalities (*Leo*, *Maya*, *Victoria*)

### Verified AI Benchmark (4-Player Mixed Table · 25% = Equal)

| AI Tier | 4P Win Rate | Avg Final VP |
| --- | ---: | ---: |
| **Master** *(Trained Champion + 2-Step Expectimax)* | **41.3%** | 68.0 VP |
| **Clever** *(Mid-Trained + 1-Step Expectimax)* | **28.7%** | 63.9 VP |
| **Casual** *(Relaxed)* | **27.5%** | 62.9 VP |
| **Baseline Heuristic** | **2.5%** | 46.7 VP |

---

## Play Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Run Tests & Build

```bash
npm test       # Runs Vitest rules engine + AI tests (11/11)
npm run build  # Type-checks and builds static dist/ bundle
```

---

## Project Structure

```text
My CV/
├── .github/workflows/deploy-pages.yml   # Automatic test + build + GitHub Pages deploy
├── docs/                                # Rules spec, visual guide, prompts log & balance audit
├── public/assets/                       # Web-optimized .webp cards, card backs & desk art
├── scripts/                             # Self-play trainer, balance auditor & WebP optimizer
├── src/
│   ├── ai/                              # Expectimax dice solver, evaluator & trained bot
│   ├── components/                      # Tabletop UI, cards, dice tray & overlays
│   ├── data/                            # 75 life cards, 8 life goals & trained AI profiles
│   ├── engine/                          # Pure deterministic rules engine & scoring
│   └── utils/                           # Synthesized Web Audio tabletop SFX
└── tests/                               # Vitest engine & AI test suites
```
