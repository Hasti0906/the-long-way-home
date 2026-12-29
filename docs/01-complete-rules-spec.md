# My CV — Complete Rules Specification (Engine-Ready)

> This document locks down every single rule and edge case needed to implement an exact, deterministic rules engine and fast AI simulator for **My CV**.

---

## 1. Players & Setup (2–4 Players: 1 Human + 1–3 AI Opponents)

1. **Dice Supply:** 7 custom six-sided dice total (4 base dice per player's turn; up to 3 additional dice can be unlocked via active cards or single-use Event cards).
2. **Board Market Track:** 5 face-up card slots numbered `Slot 0` (leftmost / oldest) through `Slot 4` (rightmost / newest).
3. **Decks Prepared:**
   - **Childhood Deck:** 12 cards (must include the **First Bicycle** starting-player card).
   - **Age Decks (stacked in chronological order):**
     - **Early Adulthood:** 26 cards
     - **Middle Age:** 20 cards
     - **Old Age:** 17 cards
     *(Note: In 2- or 3-player games, trim a balanced subset of Early/Mid/Old cards if tuning match length, or use full decks with the 2-player rapid track-discard rule.)*
   - **Life Goals Deck:** 8 cards.
4. **Dealing Life Goals:**
   - Deal **1 Secret Personal Life Goal** face-down to each player.
   - Reveal **Public Life Goals** face-up on the board (typically 2–3 depending on player count; e.g., 2 public goals in 2P, 3 in 3P–4P).
5. **Childhood Draft:**
   - Deal **3 Childhood cards** to each player (or draft pass-left 1-by-1 until each player holds 3 starting cards).
   - Each player places their starting Childhood cards into their personal CV stacks (and any Childhood Event into their hand).
   - Whoever holds the **First Bicycle** card takes the **Start Player Token** and goes first.
6. **Initial Market Track:**
   - Reveal the top **5 cards** from **Early Adulthood** onto `Slots 0..4`.
7. **Sync Active Tokens:**
   - Each player's passive symbol pool (Health, Knowledge, Relationship, Money, Good Luck, Bad Luck) is computed directly from the **top visible card** of each of their CV stacks.

---

## 2. The 6 Dice Faces

Each die has 6 equally likely faces ($\frac{1}{6}$ probability each):

| Face | Symbol | Primary Use | Special Dice Rule |
| --- | --- | --- | --- |
| `HEALTH` | Heart / Cross | Buy Health cards & certain milestones | Normal (can lock or reroll) |
| `KNOWLEDGE` | Lightbulb / Book | Buy Knowledge cards & advanced jobs | Normal (can lock or reroll) |
| `RELATIONSHIP` | People / Bond | Buy Relationship cards & social cards | Normal (can lock or reroll) |
| `MONEY` | Banknote / Coin | Buy Possessions & Work cards | Normal (can lock or reroll) |
| `GOOD_LUCK` | Clover / Smile | **3 Good Luck** = take ANY 1 card on track for **FREE** | Normal (can lock or reroll) |
| `BAD_LUCK` | Storm / Frown | **3 Bad Luck** (dice + active card penalties) = **MISFORTUNE** | **FROZEN immediately** — cannot be rerolled! |

---

## 3. Exact Turn Structure (6 Sub-Phases)

Play proceeds clockwise. On a player's turn:

### Sub-Phase 1: Determine Dice Pool & Pre-Roll Events
- Base pool = **4 dice** + permanent extra dice from active CV top cards (capped at **7 dice** total).
- Player may play single-use **Event cards** from hand at their allowed timing (e.g., "+2 dice this turn" before rolling, or symbol bursts during buying).

### Sub-Phase 2: Roll & Reroll (Up to 3 Total Rolls)
1. **Roll 1:** Roll all dice in the turn's pool. Any `BAD_LUCK` face is immediately **frozen**.
2. **Reroll 1 (Optional):** Player chooses any subset of *unfrozen* dice to keep, and rerolls the rest. Any new `BAD_LUCK` freezes immediately.
3. **Reroll 2 (Optional):** Player may reroll any subset of *unfrozen* dice one final time. Any new `BAD_LUCK` freezes immediately.
- **Active Card Dice Manipulation:** Cards whose active top-card power allows **changing a die face** or **converting Bad Luck** may be used once per turn after rolling (respecting card rules—e.g., basic changers cannot alter `GOOD_LUCK`/`BAD_LUCK` unless the card explicitly converts `BAD_LUCK`).

### Sub-Phase 3: Resolve Luck & Misfortune
- **Check Misfortune First:** Count total `BAD_LUCK` symbols = (frozen `BAD_LUCK` dice) + (permanent `BAD_LUCK` penalties on active CV top cards, e.g., high-stress jobs).
  - If total `BAD_LUCK >= 3`: **Misfortune strikes!**
  - Unless prevented by a reactive Event card (e.g., *Insurance Policy*), the player must **discard 1 active top card** from their CV (returning it to the discard pile; the card underneath—if any—becomes the newly active top card!).
  - *(Rule note: Even after Misfortune, if the player still has remaining valid symbols/dice, resolve according to clean consistent ruleset—in official CV, Misfortune forces discarding 1 active CV card AND still lets you spend remaining symbols unless 3+ Bad Luck ends your buying; we will make this rule explicit and crystal clear in both UI and engine: **3+ Bad Luck = discard 1 active card**, and you may still buy only if you can afford cards with remaining non-Bad-Luck symbols, OR toggle strict "lose turn" rule—we'll standardize on official CV: lose 1 active CV card, then proceed to spend remaining symbols!)*
- **Check Good Luck:** Count total `GOOD_LUCK` symbols (dice + active top-card `GOOD_LUCK` bonuses).
  - If total `GOOD_LUCK >= 3`: Player unlocks a **Free Acquisition** (may take any 1 card from the 5-card track ignoring its symbol cost—this counts as 1 of the turn's up to 2 card purchases!).

### Sub-Phase 4: Acquire Cards (Up to 2 Cards Per Turn)
- Combine:
  - Final rolled dice symbols (`HEALTH`, `KNOWLEDGE`, `RELATIONSHIP`, `MONEY`)
  - Permanent passive tokens from **active top cards** in the player's CV
  - Any active neighbor-borrowing or single-use Event bonus symbols
- Each rolled die and each active token symbol can be spent **once** this turn toward card costs (tokens remain permanently for future turns—they are *not* discarded!).
- Player may buy **0, 1, or 2 cards** from the 5-card market track:
  - **Health / Knowledge / Relationship cards:** Player chooses to place the new card **ON TOP** (activating its new ability/tokens and hiding the previous top card's ability) OR **TUCK UNDERNEATH** the stack (keeping the old top card's ability active while still increasing stack count for end-game points!).
  - **Work & Possession cards:** **MUST** be placed **ON TOP** of their respective stack (a new Job replaces your previous Job's active effect!).
  - **Event cards:** Placed into the player's personal hand (limit/play rules apply; single-use, discarded when played, do not count as CV stack cards).

### Sub-Phase 5: Track Refill, Age Transition & Social Assistance
1. **Refill Empty Slots:** Slide remaining track cards left and refill empty slots from the active Age deck (`Early Adulthood` → `Middle Age` → `Old Age`).
2. **Track Cycling (Leftmost Discard):**
   - **3–4 Players:** At the end of a full round (right after the player to the right of the Start Player finishes), discard the **leftmost card (`Slot 0`)**, slide left, and refill from the active deck.
   - **2 Players:** Discard `Slot 0` and refill at the end of **every single turn** so the market stays fresh!
3. **Age Deck Exhaustion → Social Assistance Check:**
   - Whenever an Age deck (`Early Adulthood` or `Middle Age`) runs completely empty:
     - Pause immediately and check CV card counts of all players (excluding unplayed Events in hand).
     - Any player who has **less than or equal to half** the number of CV cards of the leading player ($\text{leaderCards} \ge 2 \times \text{playerCards}$) immediately receives **Social Assistance**: take **1 card from the track for free** (clockwise from active player), then refill!

### Sub-Phase 6: Sync Passive Tokens & Check Game End
- Recompute the player's active passive symbols from the top cards of each stack.
- **Game End Trigger:** When attempting to refill the track from the **Old Age** deck and there are **fewer cards left in the Old Age deck than the number of players**, finish the current round (so every player gets an equal number of turns) and proceed immediately to **Final Scoring**!

---

## 4. Exact Final Scoring & Tie-Breaker

1. **Triangular Set Scoring (Health, Knowledge, Relationships):**
   For each of these 3 categories independently, count **all cards** in the stack (active + tucked underneath):
   $$\text{Score}(n) = \frac{n(n+1)}{2}$$
   - `0 → 0`, `1 → 1`, `2 → 3`, `3 → 6`, `4 → 10`, `5 → 15`, `6 → 21`, `7 → 28`, `8 → 36`, `9 → 45`, `10 → 55`
   - Apply any active endgame multiplier card (e.g., an active *Professor / Tenured Chair* card that doubles a specific stack's score or boosts category points).
2. **Possessions Scoring:**
   - Sum the static Victory Points printed on **all** Possession cards in your CV.
3. **Secret Personal Life Goal:**
   - Reveal each player's secret Life Goal and score its exact formula.
4. **Public Life Goals:**
   - Evaluate each Public Life Goal on the board for every player.
   - *(Note: In CV, both Personal and Public Life Goals are scored directly by every player who meets/accumulates their criteria—or if using competitive majority Public Goals, tied players all receive full points. We will support the exact official 8 Life Goal formulas, which score cleanly per-player for both Personal and Public goals!)*
5. **Tie-Breaker:**
   - Highest total VP wins.
   - **Tie-breaker:** Player with the **fewest total CV cards** wins (most efficient life!).
