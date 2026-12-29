import shutil
from pathlib import Path
from PIL import Image

ROOT = Path(r"d:\My Projects\ai-drama-studio\My CV")
PUBLIC_ASSETS = ROOT / "public" / "assets"
CARDS_DIR = PUBLIC_ASSETS / "cards"
ORIGINALS_DIR = ROOT / "art-originals"
ORIGINALS_CARDS = ORIGINALS_DIR / "cards"

ORIGINALS_CARDS.mkdir(parents=True, exist_ok=True)

def save_webp(src: Path, dst: Path, max_size: tuple[int, int], quality: int = 86):
    with Image.open(src) as im:
        im = im.convert("RGB")
        im.thumbnail(max_size, Image.Resampling.LANCZOS)
        im.save(dst, format="WEBP", quality=quality, method=6)

before_bytes = 0
after_bytes = 0
count = 0

# 1. Process all 75 Life Cards + card-back + goal-card-back
for f in sorted(CARDS_DIR.iterdir()):
    if not f.is_file():
        continue
    if f.suffix.lower() not in {".jpeg", ".jpg", ".png"}:
        continue

    before_bytes += f.stat().st_size
    backup_path = ORIGINALS_CARDS / f.name
    if not backup_path.exists():
        shutil.copy2(f, backup_path)

    if f.stem == "card-back":
        target_size = (640, 960)
    elif f.stem == "goal-card-back":
        target_size = (960, 640)
    else:
        target_size = (768, 768)

    webp_path = CARDS_DIR / f"{f.stem}.webp"
    save_webp(backup_path, webp_path, target_size, quality=85)
    after_bytes += webp_path.stat().st_size

    # Remove the heavy original from public/assets/cards (safely stored in art-originals/cards!)
    f.unlink()
    count += 1

# 2. Process sunlit desk background
desk_src = PUBLIC_ASSETS / "desk-bg.jpg"
if desk_src.exists():
    before_bytes += desk_src.stat().st_size
    desk_backup = ORIGINALS_DIR / "desk-bg.jpg"
    if not desk_backup.exists():
        shutil.copy2(desk_src, desk_backup)
    desk_webp = PUBLIC_ASSETS / "desk-bg.webp"
    save_webp(desk_backup, desk_webp, (1920, 1080), quality=86)
    after_bytes += desk_webp.stat().st_size
    desk_src.unlink()
    count += 1

# Clean up empty archive dir if present
archive_dir = PUBLIC_ASSETS / "archive"
if archive_dir.exists() and not any(archive_dir.iterdir()):
    archive_dir.rmdir()

print(f"Optimized {count} images to WebP!")
print(f"Originals backed up safely in: {ORIGINALS_DIR}")
print(f"Before: {before_bytes / (1024*1024):.1f} MB -> After: {after_bytes / (1024*1024):.2f} MB ({(1 - after_bytes/max(1,before_bytes))*100:.1f}% smaller!)")
