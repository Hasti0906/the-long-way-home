# My CV — Card Economy, 8 Life Goals & JSON Schema

> **Legal & Creative Approach:** We use the exact, proven mathematical structure of *CV* (83 cards across 5 decks, 6 dice symbols, 8 Life Goal formulas, and exact ability archetypes) while authoring **100% original card titles, humorous flavor text, and bespoke original card artwork** so the entire game is legally ours to share, expand, or publish.

---

## 1. Exact Deck Breakdown (83 Cards Total)

| Deck | Count | Category Distribution Target | Cost Curve |
| --- | --- | --- | --- |
| **Childhood** | 12 | 3 Health, 3 Knowledge, 2 Relationship, 2 Possession (*First Bicycle* + 1), 2 Events | Free (drafted at setup) |
| **Early Adulthood** | 26 | 5 Health, 5 Knowledge, 5 Relationship, 5 Work, 3 Possession, 3 Events | Low cost (2–3 symbols); strong early engine |
| **Middle Age** | 20 | 3 Health, 3 Knowledge, 3 Relationship, 4 Work, 4 Possession, 3 Events | Medium cost (3–5 symbols); combo powers & big jobs |
| **Old Age** | 17 | 3 Health, 3 Knowledge, 3 Relationship, 2 Work (*Early Retirement*, *Emeritus*), 4 Possession, 2 Events (*Pension Fund*, etc.) | High cost (4–6 symbols) or prerequisites; high VP payoffs |
| **Life Goals** | 8 | All 8 exact scoring formulas below | N/A (assigned at setup) |
| **TOTAL** | **83** | Balanced across all 6 strategies | Smooth Early → Mid → Old progression |

---

## 2. All 8 Life Goals (Exact Formulas)

Every Life Goal is cleanly computable as a pure deterministic function of a player's final CV:

| ID | Original / Classic Title | Exact Scoring Formula | Strategic Archetype |
| --- | --- | --- | --- |
| `goal_collector` | **The Collector** | `+1 VP` per **Possession** card | Money / Wealth builder |
| `goal_jack` | **Jack of All Trades** | `+1 VP` per **active passive token** shown on your top CV cards | Engine / high-active-symbol tableau |
| `goal_renaissance` | **Renaissance Soul** | `+7 VP` per complete **5-category set** (1 Health + 1 Knowledge + 1 Relationship + 1 Possession + 1 Work) | Balanced generalist |
| `goal_workaholic` | **Career Climber** (*Hard Worker*) | `+3 VP` per **Work** card in your CV | Job-hopping career builder |
| `goal_mind_body` | **Sound Mind, Sound Body** | `+2 VP` per pair of `(Knowledge + Health)` cards | Wellness + Scholar |
| `goal_activist` | **Community Champion** (*Activist*) | `+2 VP` per pair of `(Relationship + Health)` cards | Social + Wellness |
| `goal_mogul` | **Self-Made Success** (*Successful Person*) | `+3 VP` per set of `(2 Possessions + 1 Work)` | High-income luxury |
| `goal_socialite` | **Life of the Party** | `+2 VP` per pair of `(Relationship + Knowledge)` cards | Charismatic intellectual |

---

## 3. Card Ability Primitives (Engine Building Blocks)

Rather than writing 83 fragile one-off scripts, every card's effect composes cleanly from **12 orthogonal engine primitives**:

1. `passiveSymbols`: Grants permanent recurring symbols while on top of its stack (e.g., `{ MONEY: 2, BAD_LUCK: 1 }` for a stressful corporate job).
2. `extraDice`: Adds `+1` (or `+2` for Events) dice to your turn roll (capped at 7 total).
3. `rerollBonus`: Grants `+1` extra reroll per turn.
4. `changeDieFace`: Once per turn, change 1 basic die (`HEALTH`/`KNOWLEDGE`/`RELATIONSHIP`/`MONEY`) to another basic symbol.
5. `convertBadLuck`: Once per turn, turn 1 frozen `BAD_LUCK` die into any basic symbol (massive late-game power, e.g., *World Tour*).
6. `ignoreBadLuck`: Reduces effective `BAD_LUCK` count by 1 (Health / Meditation style protection).
7. `borrowNeighborWork`: Once per turn, copy 1 symbol from an adjacent player's active Work card (e.g., *Office Ally*).
8. `discountCategory`: Reduces purchase cost of a specific category (e.g., `-1 MONEY` on Possessions).
9. `staticVP`: Flat Victory Points printed on Possessions (e.g., `2`, `4`, `6`, `8`, `10 VP`).
10. `stackMultiplier`: Endgame bonus while active on top (e.g., *Tenured Professor* grants `+50%` or `×2` Knowledge stack, or `+2 VP` per extra card of a category).
11. `workLockout`: Prerequisite + restriction (e.g., *Early Retirement*: costs 0 if you own ≥ 1 Work card, grants strong passive Good Luck/Health, prevents buying future Work cards).
12. `eventEffect`: Single-use hand card effects:
    - `EXTRA_DICE_ONCE` (+2 dice this turn)
    - `PREVENT_MISFORTUNE` (cancel 1 Misfortune card loss, e.g., *Safety Net / Insurance*)
    - `BURST_SYMBOLS` (e.g., *Pension Payout*: playable in Old Age for +4 Money!)
    - `FREE_SWAP_TRACK` (refresh a track slot or discount any card by 2 symbols)

---

## 4. Target JSON Schema for `data/cards.json`

```json
{
  "id": "ea_work_intern",
  "name": "Coffee-Run Intern",
  "age": "EARLY_ADULTHOOD",
  "category": "WORK",
  "stackRule": "MUST_TOP",
  "cost": { "KNOWLEDGE": 1, "RELATIONSHIP": 1 },
  "prerequisite": null,
  "passiveSymbols": { "MONEY": 1 },
  "abilities": [
    { "type": "EXTRA_DICE", "amount": 1 }
  ],
  "staticVP": 0,
  "flavor": "You don't make much, but you learn where every shortcut in the building is.",
  "artPrompt": "Whimsical editorial book illustration of a cheerful young intern balancing four coffee cups and folders, warm cream paper texture"
}
```

---

## 5. Visual & Audio Asset Manifest (100% Free + Custom Original Art)

| Component | Source | Format |
| --- | --- | --- |
| **6 Dice Icons & Category Badges** | **Game-Icons.net** (CC BY 3.0) | Crisp SVGs recolored to warm tabletop palette |
| **Card Frames & Parchment/Linen Stock** | Custom SVG + **Poly Haven / ambientCG** (CC0) | High-DPI linen texture & warm wood tabletop |
| **Card Illustrations (83 cards)** | Original cohesive editorial-illustration style (generated or curated CC0 vintage prints) | Consistent aspect ratio, cached PNG/WebP |
| **Tabletop Sound Effects** | **Kenney Casino Audio & RPG Audio** (CC0) | Dice cup rattle, wooden dice bounce, card snap, coin/token tap, milestone chime |
