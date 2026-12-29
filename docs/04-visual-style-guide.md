# My CV — Official Visual Style Guide ("Sky & Wisteria")

**Status:** LOCKED IN  
**Setting:** **Universal Modern Everyday Life** (relatable, funny, heartfelt life milestones from Childhood through Old Age: first bicycle, late-night study, café shift, road trips, cozy apartment, vintage camera, world travel — **NO Japanese text or Japan-specific cultural references**).  
**Primary Art Style Focus:** ***Orange*** (Ichigo Takano — luminous nostalgic shoujo manga watercolor, delicate fine ink linework, sunlit skies, gentle drifting petals, heartfelt coming-of-age atmosphere), framed on a **real physical parlor game table** (not a web dashboard!).

---

## 1. Core Color Palette — *Sky & Wisteria*

| Role | Name | Hex | Usage |
| --- | --- | --- | --- |
| **Tabletop Base (Start)** | Deep Sky Navy | `#173466` | Outer tabletop gradient anchor |
| **Tabletop Midtone** | Cerulean Twilight | `#2D4C96` | Main luminous board surface |
| **Tabletop Accent Glow** | Soft Wisteria | `#5B4899` | Dreamy violet corner wash & atmospheric depth |
| **Primary Blue** | Sky Cerulean | `#60A5FA` | Primary buttons, active highlights, sleek geometric trim |
| **Primary Violet** | Wisteria Lavender | `#A78BFA` | Secondary accents, glow halos, shoujo ornamental dividers |
| **Warm Contrast Accent** | Sunbeam Gold | `#FDE68A` / `#F5B759` | Victory Points, Good Luck starlight, *Orange*-style warm highlights |
| **Card Paper Stock** | Pearl Stationery | `#FDFCFF` → `#F4F1FB` | Clean light card body so anime artwork & icons stay bright and readable |
| **Card Ink Text** | Deep Indigo Ink | `#1E1B4B` | Crisp, softer-than-black typography |

---

## 2. Harmonized 6-Category Color System

Every card category has an unmistakable color band and SVG emblem while staying harmonious against the **Sky & Wisteria** tabletop:

| Category | Accent Hex | Soft Tint (Ability Box) | Emblem Motif |
| --- | --- | --- | --- |
| **Knowledge** | `#3B82F6` *(Sapphire Blue)* | `#EFF6FF` | Open Book / Spark |
| **Relationship** | `#A855F7` *(Wisteria Violet)* | `#FAF5FF` | Intertwined Ribbon / Hearts |
| **Health** | `#2DD4BF` *(Seafoam Mint)* | `#F0FDFA` | Fresh Leaf / Pulse Heart |
| **Work (Career)** | `#6366F1` *(Royal Indigo)* | `#EEF2FF` | Briefcase / Star Crest |
| **Possession** | `#F5B759` *(Champagne Gold)* | `#FFFBEB` | Crown / Keepsake Key |
| **Event (Single-Use)** | `#F472B6` *(Sakura Rose)* | `#FDF2F8` | Sakura Petal / Shooting Star |

### Dice Face Styling
- **Basic Faces** (`HEALTH`, `KNOWLEDGE`, `RELATIONSHIP`, `MONEY`): Luminous pearl-white beveled dice with category-colored etched icons.
- **Good Luck (`GOOD_LUCK`)**: Warm sunbeam-gold star emblem (`#F5B759` / `#FDE68A`) with a subtle shimmer border.
- **Bad Luck (`BAD_LUCK` — Frozen)**: Deep storm-plum die (`#3B0764` → `#1E1B4B`) with a crimson-violet cracked/lightning lock border (`#FB7185`) so frozen dice are impossible to miss!

---

## 3. Card Anatomy & Placeholder Slot System

Every card (`aspect-[5/7]`) follows a crisp Japanese collector-card layout:
1. **Header Bar:** Card title (left) + Cost Symbol Pips (right, color-coded pills).
2. **Artwork Window (`4:3` or `1:1` crisp inner frame):**
   - Automatically attempts to load `/assets/cards/<card-id>.png` (or `.webp`).
   - Until custom Banana/Gemini artwork is dropped in, renders a **styled Sky & Wisteria shoujo placeholder** featuring a soft watercolor gradient, subtle starlight geometry, category emblem, and the card's life-stage tag—so the game looks cohesive and playable from Day 1!
3. **Active Ability / Passive Token Strip:** Clean tinted box showing permanent symbols (`+1 💡`, `+1 Die`, `Flip 1 Die`, or flat `VP` badge for Possessions).
4. **Footer:** Era badge (`Childhood` / `Early Age` / `Middle Age` / `Old Age`) + Stacking Rule indicator (`Stack or Tuck` vs. `Must Top` vs. `One-Time Event`).

---

## 4. Master Style-Anchor Prompt for Nano Banana / Gemini

When generating the 83 card illustrations in Banana/Gemini, every card prompt will share this **locked visual DNA** so the entire deck feels illustrated by one artist:

> **Master Style Prefix:**
> `Shoujo manga slice-of-life color illustration in the delicate nostalgic art style of Orange (Ichigo Takano), fine expressive ink linework, luminous watercolor and soft cel-shaded lighting, airy cerulean blue and soft wisteria violet atmosphere with warm golden-hour sunbeams, universal modern everyday life storytelling, crisp high-detail collector card art, strictly no text, no letters, no Japanese characters, no watermark, clean balanced composition`

*(Card back prompts, web icon prompt, and future card-by-card prompts are documented in `docs/05-prompts-log.md`.)*
