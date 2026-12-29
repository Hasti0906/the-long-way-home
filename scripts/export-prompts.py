import re
from pathlib import Path

ROOT = Path(r"d:\My Projects\ai-drama-studio\My CV")
text = (ROOT / "src" / "data" / "cards.ts").read_text(encoding="utf-8")

pattern = re.compile(
    r"\{\s*id:\s*'([^']+)',\s*name:\s*'([^']+)',\s*age:\s*'([^']+)',\s*category:\s*'([^']+)'.*?flavor:\s*'([^']+)'.*?sceneBrief:\s*'([^']+)'",
    re.S,
)
blocks = pattern.findall(text)

STYLE_PREFIX = (
    "Grounded everyday slice-of-life manga color illustration in the tamed, naturalistic watercolor style of "
    "Ichigo Takano's Orange, delicate sketchy fine ink linework on matte cotton sketchbook paper, "
    "calm natural daylight, understated diary-like realism, centered 1:1 square card illustration, "
    "strictly NO magic, NO sparkles, NO glowing aura, NO stars, NO ornate filigree, NO text, NO letters, "
    "NO numbers, NO Japanese characters, NO watermark."
)

CATEGORY_ACCENT = {
    "HEALTH": "Fresh airy morning light with subtle soft sage-teal and muted daytime sky-blue watercolor washes.",
    "KNOWLEDGE": "Quiet sunlit study atmosphere with muted cerulean sky-blue and warm cream notebook tones.",
    "RELATIONSHIP": "Tender golden-hour afternoon warmth blended with soft dusty-lavender and sky-blue watercolor tones.",
    "WORK": "Cozy grounded everyday workplace warmth with muted slate-indigo, natural wood, and soft sky-blue accents.",
    "POSSESSION": "Intimate sunlit still-life composition with warm honey afternoon sunlight, cream paper, and soft muted blue-lavender shadows.",
    "EVENT": "Breezy fleeting slice-of-life moment with soft pale blossom-pink, dusty lavender, and airy sky-blue watercolor wash.",
}

AGES = [
    ("CHILDHOOD", "Batch 1 — Childhood (12 Cards) ★ Start Here!"),
    ("EARLY_ADULTHOOD", "Batch 2 — Early Adulthood (26 Cards)"),
    ("MIDDLE_AGE", "Batch 3 — Middle Age (20 Cards)"),
    ("OLD_AGE", "Batch 4 — Old Age (17 Cards)"),
]

lines = [
    "# My CV — Art-Directed Nano Banana / Gemini Card Prompts (All 75 Life Cards)\n\n",
    "## Quick Workflow Guide\n",
    "1. **Aspect Ratio in Banana / Gemini:** Choose **1:1 (Square)** or **4:3** so the illustration fills the card's art window cleanly with zero awkward cropping.\n",
    "2. **Exact Drop-In Folder:** Save each finished image as `My CV/public/assets/cards/<card-id>.png`.\n",
    "3. **Live Auto-Load:** Because your game checks `/assets/cards/<card-id>.png` automatically, every image you save appears **live in the game immediately** (no code edits needed!).\n",
    "4. **Recommended Order:** Start with **Batch 1 (12 Childhood Cards)** — you see them in the very first 10 seconds of every single match!\n\n",
    "---\n\n",
]

for age_key, title in AGES:
    age_cards = [b for b in blocks if b[2] == age_key]
    lines.append(f"## {title}\n\n")
    for idx, (cid, name, age, cat, flavor, brief) in enumerate(age_cards, start=1):
        accent = CATEGORY_ACCENT.get(cat, "")
        prompt = f"{STYLE_PREFIX} {accent} Scene: {brief}."
        lines.append(f"- [ ] **{idx}. {name}** (`{cat}`) → save as `public/assets/cards/{cid}.png`\n")
        lines.append(f"  *Flavor:* “{flavor}”\n")
        lines.append(f"```text\n{prompt}\n```\n\n")

out_path = ROOT / "docs" / "06-banana-card-prompts.md"
out_path.write_text("".join(lines), encoding="utf-8")
print(f"Exported {len(blocks)} art-directed card prompts OK")
