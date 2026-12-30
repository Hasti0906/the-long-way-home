<p align="center">
  <img src="public/favicon.png" alt="The Long Way Home Emblem" width="96" />
</p>

<h1 align="center">The Long Way Home</h1>

<p align="center">
  <strong>A cozy, solo-vs-AI illustrated slice-of-life tabletop board game</strong><br />
  Inspired by <em>CV (Curriculum Vitae)</em> — set on a sunlit wooden study desk with <strong>75 custom-illustrated everyday life cards</strong>, <strong>8 Life Goals</strong>, synthesized Web Audio SFX, and <strong>self-play-trained Expectimax AI opponents</strong>.
</p>

<p align="center">
  <a href="https://hasti0906.github.io/the-long-way-home/"><img src="https://img.shields.io/badge/%E2%96%B6_Play_Live-GitHub_Pages-F5B759?style=for-the-badge&logo=githubpages&logoColor=1E1B4B" alt="Play Live on GitHub Pages" /></a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/TypeScript-5.6-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 5.6" />
  <img src="https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react&logoColor=1E1B4B" alt="React 18" />
  <img src="https://img.shields.io/badge/AI-Expectimax%20%2B%20Self--Play-A855F7?style=flat-square" alt="Expectimax + Self-Play AI" />
  <img src="https://img.shields.io/badge/Deck-83%20Illustrated%20Cards-2DD4BF?style=flat-square" alt="83 Illustrated Cards" />
  <a href="https://github.com/Hasti0906/the-long-way-home/actions/workflows/deploy-pages.yml"><img src="https://img.shields.io/github/actions/workflow/status/Hasti0906/the-long-way-home/deploy-pages.yml?style=flat-square&label=CI%20%26%20Pages" alt="CI & GitHub Pages Status" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/Code-MIT-3776AB?style=flat-square" alt="Code MIT License" /></a>
  <a href="ASSETS_LICENSE.md"><img src="https://img.shields.io/badge/Assets-CC%20BY--NC%204.0-F472B6?style=flat-square" alt="Assets CC BY-NC 4.0" /></a>
</p>

<p align="center">
  <a href="#why-i-built-this">Why I Built This</a> &middot;
  <a href="#life-journey-card-gallery">Card Gallery</a> &middot;
  <a href="#how-it-plays">How It Plays</a> &middot;
  <a href="#architecture--expectimax-ai">AI &amp; Architecture</a> &middot;
  <a href="#verified-ai--balance-benchmarks">Benchmarks</a> &middot;
  <a href="#play-locally">Play Locally</a> &middot;
  <a href="#design--engineering-docs">Docs</a>
</p>

<p align="center">
  <a href="https://hasti0906.github.io/the-long-way-home/">
    <img src="docs/screenshots/tabletop-preview.png" alt="The Long Way Home live tabletop gameplay showing Early Age watercolor market cards, Dice Tray with Good and Bad Luck dice, AI opponents Leo, Maya, and Victoria, and the player's CV" width="90%" />
  </a>
  <br />
  <sub><em>Live tabletop view on <a href="https://hasti0906.github.io/the-long-way-home/">GitHub Pages</a> — sunlit study desk, drifting petals, watercolor life cards, Good/Bad Luck dice tray, AI tablemates, and sealed Secret Goal envelope.</em></sub>
</p>

---

## Why I Built This

***CV (Curriculum Vitae)*** is one of my favorite tabletop board games, yet it is surprisingly hard to get to the table because a full game requires gathering friends with plenty of unhurried time. What I love most about it isn't just chasing the highest score—**it is living a life**, watching tiny choices from Childhood through Old Age turn into a warm, unexpected story.

I built **The Long Way Home** in a cozy, sunlit watercolor style so anyone can sit down solo whenever they want and live out their own life story—backed by a **pure deterministic rules engine**, **synthesized Web Audio tabletop SFX**, and **self-play-trained Expectimax AI opponents** (*Leo*, *Maya*, and *Victoria*) that make the table feel genuinely alive.

---

## Life-Journey Card Gallery

*83 illustrated cards in web-optimized `.webp` (`public/assets/cards/`): 12 Childhood, 26 Early Adulthood, 20 Middle Age, 17 Old Age cards + 8 Life Goal cards.*

<p align="center">
  <table>
    <tr>
      <td align="center"><img src="public/assets/cards/card-back.webp" width="142" alt="Card Back" /><br /><sub><strong>Card Back</strong><br /><em>Sky &amp; Wisteria</em></sub></td>
      <td align="center"><img src="public/assets/cards/ch_pos_first_bicycle.webp" width="142" alt="First Sky-Blue Bicycle" /><br /><sub><strong>Childhood</strong><br /><em>First Sky-Blue Bicycle</em></sub></td>
      <td align="center"><img src="public/assets/cards/ea_rel_sunset_bus.webp" width="142" alt="Golden-Hour Bus Ride" /><br /><sub><strong>Early Adulthood</strong><br /><em>Golden-Hour Bus Ride</em></sub></td>
      <td align="center"><img src="public/assets/cards/ma_know_art_atelier.webp" width="142" alt="Evening Painting Class" /><br /><sub><strong>Middle Age</strong><br /><em>Evening Painting Class</em></sub></td>
      <td align="center"><img src="public/assets/cards/oa_pos_hillside_cottage.webp" width="142" alt="Hillside Garden Cottage" /><br /><sub><strong>Old Age</strong><br /><em>Hillside Garden Cottage</em></sub></td>
    </tr>
  </table>
</p>

---

## How It Plays

- **Childhood Draft:** Start with a 3-card pass-left Childhood draft—whoever owns the ***First Sky-Blue Bicycle*** takes the first turn!
- **Push-Your-Luck Life Dice:** Roll 4–7 custom life-aspect dice (*Health*, *Knowledge*, *Bond*, *Money*, *Good Luck*, *Bad Luck*) with up to 2 rerolls. Every **Bad Luck** die freezes automatically:
  - **3 Good Luck** → take *any* market card completely free.
  - **3 Bad Luck** → suffer a **Misfortune** *(preventable with single-use Event shields)*.
- **Build Your Life Story (CV Stacking):** Buy up to 2 cards per turn and choose **Place on Top** *(activate its new ability)* vs. **Tuck Underneath** *(grow your set while preserving your current active ability)* across *Health*, *Knowledge*, and *Bond* stacks.
- **Rich Card Abilities:** *Extra Dice*, *Extra Reroll*, *Flip 1 Die*, *Fix 1 Bad Luck*, *Borrow Neighbor Work*, *Keepsake Discount*, *Stack VP Multipliers*, *Peaceful Retirement*, and tactical single-use *Events*.
- **Ages, Catch-Up & Scoring:** Leftmost market cycling, smooth Age transitions (*Childhood → Early → Middle → Old Age*) with **Social Assistance** catch-up, public + secret **Life Goals**, triangular set scoring (`n(n+1)/2`), and fewest-cards tie-breaker.

---

## Architecture & Expectimax AI

<p align="center">
  <img src="docs/diagrams/architecture.svg" alt="The Long Way Home Architecture: React Tabletop UI & Web Audio -> Deterministic Rules Engine -> Exact Expectimax Dice Solver -> Evolutionary Self-Play Lab" width="100%" />
</p>

- **Zero-LLM, Sub-Millisecond Expectimax Solver (`src/ai/diceSolver.ts`):** Precomputes exact multinomial roll probabilities over 1–7 dice (`~1 ms` per turn) to decide the mathematically optimal dice subset to reroll—including **2-step lookahead** on *Master*.
- **Evolutionary Self-Play Training (`scripts/train-ai.ts`):** Learned strategic weights across **1,740+ simulated 4-player matches**, achieving an **88.3% win rate** against the heuristic baseline.
- **Three Difficulty Tiers & Personalities (`src/data/aiProfiles.json`):** Play against **Casual**, **Clever**, or **Master** tables featuring distinct personalities (*Leo* the Daredevil, *Maya* the Zen Scholar, and *Victoria* the Tycoon).

---

## Verified AI & Balance Benchmarks

### 1. AI Difficulty Ladder *(4-Player Mixed Table · 25% = Equal)*

| AI Tier | 4P Win Rate | Avg Final VP |
| :--- | ---: | ---: |
| **Master** *(Trained Champion + 2-Step Expectimax)* | **41.3%** | `68.0 VP` |
| **Clever** *(Mid-Trained + 1-Step Expectimax)* | **28.7%** | `63.9 VP` |
| **Casual** *(Relaxed)* | **27.5%** | `62.9 VP` |
| **Baseline Heuristic** *(Phase-2 Simple Bot)* | **2.5%** | `46.7 VP` |

### 2. Automated 300-Match Game Balance Audit (`scripts/audit-balance.ts`)

| Match Health Metric | Measured Value | Target / Notes |
| :--- | :---: | :--- |
| **First-Player (*First Sky-Blue Bicycle*) Win Rate** | **`23.0%`** | Near-ideal `25%` 4-player fairness |
| **Average Winning Score** | **`77.4 VP`** | Healthy late-game set & goal scaling |
| **Avg. 3-Good-Luck Free Snipes / Game** | **`10.53`** | Rewards smart Expectimax reroll play |
| **Avg. Misfortunes / Game (all 4 players)** | **`2.74`** | Meaningful push-your-luck tension |

Full per-card & per-goal breakdown: [`docs/07-ai-training-and-balance-report.md`](docs/07-ai-training-and-balance-report.md).

---

## Play Locally

```bash
git clone https://github.com/Hasti0906/the-long-way-home.git
cd the-long-way-home
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Tests, Build & Offline AI Scripts

```bash
npm test                                    # Runs Vitest rules engine + AI test suites (11/11)
npm run build                               # Type-checks (tsc) and builds production dist/ bundle
npx tsx scripts/audit-balance.ts            # Re-run 300+ match balance audit
npx tsx scripts/train-ai.ts                 # Re-run evolutionary self-play training
```

---

## Design & Engineering Docs

| Document | Focus |
| :--- | :--- |
| [`docs/01-complete-rules-spec.md`](docs/01-complete-rules-spec.md) | Complete deterministic rules, phases, dice freezing, stacking & edge cases |
| [`docs/02-card-economy-and-life-goals.md`](docs/02-card-economy-and-life-goals.md) | Full 75-card economy, abilities, and all 8 Secret/Public Life Goals |
| [`docs/03-ai-architecture-and-training.md`](docs/03-ai-architecture-and-training.md) | Expectimax multinomial math, state evaluator & evolutionary self-play design |
| [`docs/04-visual-style-guide.md`](docs/04-visual-style-guide.md) | Locked *"Sky & Wisteria"* palette, 6-category emblems & card anatomy |
| [`docs/05-prompts-log.md`](docs/05-prompts-log.md) & [`docs/06-banana-card-prompts.md`](docs/06-banana-card-prompts.md) | Art direction & per-card illustration prompt logs |
| [`docs/07-ai-training-and-balance-report.md`](docs/07-ai-training-and-balance-report.md) | 380-match AI ladder benchmark, Life Goal stats & top/bottom card win rates |

---

## Project Structure

<details>
<summary><strong>Expand Repository Tree</strong></summary>

```text
the-long-way-home/
├── .github/workflows/deploy-pages.yml  # Automatic Vitest + tsc + Vite build + GitHub Pages deploy
├── README.md                           # Project overview & benchmarks
├── LICENSE                             # MIT License (source code, engine, AI & tests)
├── ASSETS_LICENSE.md                   # CC BY-NC 4.0 assets, AI disclosure & CV inspiration notice
├── docs/
│   ├── 01-complete-rules-spec.md ... 07-ai-training-and-balance-report.md
│   ├── diagrams/architecture.svg       # Sky & Wisteria system architecture diagram
│   └── screenshots/tabletop-preview.png# Live GitHub Pages gameplay screenshot
├── public/assets/                      # Web-optimized .webp cards, card backs & wooden desk art
├── scripts/                            # Self-play trainer, balance auditor & WebP asset optimizer
├── src/
│   ├── ai/                             # Exact Expectimax dice solver, evaluator & trained smartBot
│   ├── components/                     # Tabletop UI, CVCard, DiceTray, OpponentSeat & overlays
│   ├── data/                           # 75 life cards, 8 life goals & trained aiProfiles.json
│   ├── engine/                         # Pure deterministic rules engine, seeded RNG & scoring
│   └── utils/sfx.ts                    # Synthesized Web Audio tabletop sound effects
└── tests/                              # Vitest engine & Expectimax AI unit test suites
```

</details>

---

## Licensing & Transparency

- **Source Code, Engine, AI & Tests:** Released under the **[MIT License](LICENSE)**.
- **Illustrated Cards, Desk Art & Design Docs:** Released under **CC BY-NC 4.0** with transparent AI-assisted artwork disclosure and non-commercial *CV* tabletop inspiration notice — see **[`ASSETS_LICENSE.md`](ASSETS_LICENSE.md)**.
