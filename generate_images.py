
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
import random
import re
import ast
import json

# Настройки
BASE = Path(__file__).resolve().parent
OUTPUT = BASE / "images"
OUTPUT.mkdir(exist_ok=True)
FONT_DIR = Path("C:/Windows/Fonts")

fonts = [
    "arial.ttf",
    "arialbd.ttf",
    "ariali.ttf",
    "times.ttf",
    "timesbd.ttf",
    "timesi.ttf",
    "georgia.ttf",
    "georgiab.ttf",
    "comic.ttf",
    "comicbd.ttf",
    "cour.ttf",
    "courbd.ttf",
    "verdana.ttf",
    "verdanab.ttf",
    "trebuc.ttf",
    "trebucbd.ttf"
]

colors = [
    "#222222",
    "#315D86",
    "#BD6048",
    "#654A80",
    "#34634B",
    "#853C48",
    "#805C28"
]

# Получение слов из data.js
data = (BASE / "data.js").read_text(encoding="utf-8-sig")

match = re.search(
    r"const\s+sentenceGroups\s*=\s*(\[.*?\]);",
    data,
    re.DOTALL
)

if not match:
    raise ValueError("Коллекция sentenceGroups не найдена")

groups = ast.literal_eval(match.group(1))

words = sorted({
    word
    for group in groups
    for phrase in group
    for word in phrase.split()
}, key=str.lower)

# Существующие изображения
existing = {
    "Солнце": "sun.png",
    "Кошка": "cat.png",
    "книгу": "book.png",
    "ярко": "bright.png",
    "Дети": "children.png",
    "вкусный": "tasty.png",
    "летят": "fly.png",
    "Мальчик": "boy.png"
}

available_fonts = [
    FONT_DIR / name
    for name in fonts
    if (FONT_DIR / name).exists()
]

if not available_fonts:
    raise ValueError("Не найдены шрифты")

# Генерация изображения
def create_image(word, filename):
    font_path = random.choice(available_fonts)
    font = ImageFont.truetype(str(font_path), 100)
    color = random.choice(colors)

    temp = Image.new("RGBA", (1, 1))
    draw = ImageDraw.Draw(temp)

    left, top, right, bottom = draw.textbbox(
        (0, 0), word, font=font
    )

    padding = 12
    width = right - left + padding * 2
    height = bottom - top + padding * 2

    image = Image.new(
        "RGBA", (width, height), (0, 0, 0, 0)
    )

    draw = ImageDraw.Draw(image)

    draw.text(
        (padding - left, padding - top),
        word,
        font=font,
        fill=color
    )

    image.save(OUTPUT / filename)

# Создание изображений
mapping = []
created = 0

for i, word in enumerate(words, 1):
    filename = existing.get(word, f"word_{i:03d}.png")

    if not (OUTPUT / filename).exists():
        create_image(word, filename)
        created += 1
        print(f"Создано: {filename} — {word}")
    else:
        print(f"Пропущено: {filename} — {word}")

    mapping.append({
        "word": word,
        "image": f"images/{filename}"
    })

# Формирование массива JavaScript
lines = ["const wordImages = ["]

for item in mapping:
    word = json.dumps(item["word"], ensure_ascii=False)
    path = json.dumps(item["image"], ensure_ascii=False)

    lines.append(
        f"    {{ word: {word}, image: {path} }},"
    )

lines.append("];")

(BASE / "wordImages.txt").write_text(
    "\n".join(lines),
    encoding="utf-8"
)

print(f"\nВсего уникальных слов: {len(words)}")
print(f"Создано изображений: {created}")
print("Массив сохранён в wordImages.txt")
