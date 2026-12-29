# My CV — AI Training & Game Balance Audit Report

> Generated automatically across **380 full 4-player simulated matches** (26.6s on CPU).

## 1. AI Difficulty Ladder Benchmark (4-Player Mixed Table)
*Ideal: `MASTER > CLEVER > CASUAL`, beating the Phase-2 heuristic baseline cleanly (25% = equal).*

| Bot Tier | Win Rate | Avg Final VP |
| --- | ---: | ---: |
| **MASTER** | **41.3%** | 68.0 VP |
| **CLEVER** | **28.7%** | 63.9 VP |
| **CASUAL** | **27.5%** | 62.9 VP |
| **SIMPLE_BOT** | **2.5%** | 46.7 VP |

## 2. Core Match Health Metrics (300 4-Player Matches)

- **First-Player (*First Sky-Blue Bicycle*) Win Rate:** **23.0%** *(Ideal 4P target: ~25%)*
- **Average Winning Score:** **77.4 VP**
- **Average Misfortunes per Game (all 4 players):** **2.74**
- **Average 3-Good-Luck Free Snipes per Game:** **10.53**
- **Average Social Assistance Catch-Ups per Game:** **0.22**

## 3. All 8 Secret Life Goals Balance

| Life Goal | Times Dealt | Avg Secret Goal VP | Win Rate |
| --- | ---: | ---: | ---: |
| **Jack of All Trades** | 152 | 9.9 VP | 41.4% |
| **Renaissance Soul** | 147 | 10.2 VP | 31.3% |
| **Sound Mind & Body** | 163 | 5.3 VP | 25.2% |
| **Career Climber** | 160 | 8.8 VP | 24.4% |
| **Community Spirit** | 138 | 5.5 VP | 22.5% |
| **Life of the Party** | 157 | 4.9 VP | 19.7% |
| **Self-Made Success** | 139 | 3.5 VP | 18.7% |
| **The Collector** | 144 | 3.3 VP | 16.0% |

## 4. Top 10 Highest Win-Rate Cards (≥ 25 Picks)

| Card | Age | Category | Times Owned | Owner Win Rate |
| --- | --- | --- | ---: | ---: |
| **Hillside Garden Cottage** | OLD_AGE | POSSESSION | 257 | 41.6% |
| **First Homemade Meal** | EARLY_ADULTHOOD | HEALTH | 285 | 40.7% |
| **Letter to Future Me** | CHILDHOOD | RELATIONSHIP | 280 | 37.5% |
| **Trip Around the World** | OLD_AGE | POSSESSION | 259 | 35.5% |
| **Ten-Year Reunion** | MIDDLE_AGE | RELATIONSHIP | 280 | 35.0% |
| **Handwritten Memoir** | OLD_AGE | KNOWLEDGE | 266 | 35.0% |
| **Golden-Hour Bus Ride** | EARLY_ADULTHOOD | RELATIONSHIP | 270 | 34.8% |
| **Evening Painting Class** | MIDDLE_AGE | KNOWLEDGE | 290 | 34.5% |
| **Acoustic Guitar Chords** | EARLY_ADULTHOOD | KNOWLEDGE | 276 | 33.7% |
| **Sunday Park Picnic** | EARLY_ADULTHOOD | RELATIONSHIP | 274 | 32.8% |

## 5. Bottom 10 Lowest Win-Rate Cards (≥ 25 Picks)

| Card | Age | Category | Times Owned | Owner Win Rate |
| --- | --- | --- | ---: | ---: |
| **Peaceful Retirement** | OLD_AGE | WORK | 193 | 15.5% |
| **Pastel City Scooter** | EARLY_ADULTHOOD | POSSESSION | 251 | 17.5% |
| **Late-Shift Barista** | EARLY_ADULTHOOD | WORK | 205 | 18.0% |
| **First Watercolor Set** | CHILDHOOD | POSSESSION | 263 | 18.6% |
| **Studio Headphones** | EARLY_ADULTHOOD | POSSESSION | 242 | 19.8% |
| **Summer Swim Class** | CHILDHOOD | HEALTH | 296 | 20.3% |
| **Backyard Citrus Orchard** | OLD_AGE | HEALTH | 186 | 21.5% |
| **Beloved Mentor** | OLD_AGE | WORK | 186 | 22.0% |
| **Executive Consultant** | MIDDLE_AGE | WORK | 172 | 22.1% |
| **City Half-Marathon** | MIDDLE_AGE | HEALTH | 252 | 23.0% |
