"""LIFE — 삶 iOS 앱 아이콘(1024×1024 RGB) · 런치 스플래시(2732×2732) 생성.
원본: mini-apps/life/cover.png (757×1344) — 종이 콜라주 장면을 그대로 잘라 쓴다.

아이콘: 밤하늘(달·별) 띠 + 대리석 벽 아치(문) 를 종이 콜라주처럼 겹쳐 1:1 정사각으로 구성.
스플래시: 밤하늘 남색 배경 + 가운데 둥근 모서리 아이콘.
"""
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance
import random, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(os.path.dirname(ROOT), 'mini-apps', 'life', 'cover.png')
ASSETS = os.path.join(ROOT, 'assets')
os.makedirs(ASSETS, exist_ok=True)

cover = Image.open(SRC).convert('RGB')
W, H = cover.size  # 756 x 1344

# ---------- 1) 아이콘 (756×756 콜라주 → 1024×1024) ----------
A_END = 240          # 밤하늘 + 달 + 성벽 윗부분
B_START = 520        # 아치(문) 윗부분부터
A = cover.crop((0, 0, W, A_END))
B = cover.crop((0, B_START, W, B_START + (W - A_END)))   # 높이 756-240 = 516
sq = Image.new('RGB', (W, W), (10, 16, 24))
sq.paste(A, (0, 0))
sq.paste(B, (0, A_END))
# 겹친 종이 경계 그림자
sh = Image.new('RGBA', (W, W), (0, 0, 0, 0))
d = ImageDraw.Draw(sh)
d.rectangle([0, A_END - 9, W, A_END], fill=(0, 0, 0, 105))
sh = sh.filter(ImageFilter.GaussianBlur(6))
sq = Image.alpha_composite(sq.convert('RGBA'), sh).convert('RGB')

icon = sq.resize((1024, 1024), Image.LANCZOS)
icon = icon.filter(ImageFilter.UnsharpMask(radius=2.2, percent=55, threshold=2))
icon = ImageEnhance.Color(icon).enhance(1.04)
icon = ImageEnhance.Contrast(icon).enhance(1.02)
assert icon.size == (1024, 1024) and icon.mode == 'RGB'
icon.save(os.path.join(ASSETS, 'appicon-1024.png'), 'PNG', optimize=True)

# ---------- 2) 스플래시 (2732×2732) ----------
S = 2732
bg = Image.new('RGB', (S, S), (13, 21, 31))
# 가운데가 살짝 밝은 남색 라디얼 그라데이션
grad = Image.new('L', (S, S), 0)
gd = ImageDraw.Draw(grad)
steps = 90
for i in range(steps, 0, -1):
    r = int(S * 0.72 * i / steps)
    v = int(255 * (1 - i / steps) ** 1.6)
    gd.ellipse([S // 2 - r, S // 2 - r, S // 2 + r, S // 2 + r], fill=v)
glow = Image.new('RGB', (S, S), (32, 52, 74))
bg = Image.composite(glow, bg, grad.point(lambda v: int(v * 0.55)))

# 별 (작은 점 + 몇 개 반짝임)
random.seed(7)
d = ImageDraw.Draw(bg)
for _ in range(260):
    x = random.randint(0, S - 1); y = random.randint(0, int(S * 0.42))
    r = random.choice([2, 2, 3, 3, 4, 5])
    a = random.randint(70, 200)
    d.ellipse([x - r, y - r, x + r, y + r], fill=(246 - a // 6, 239 - a // 8, 226 - a // 8))

# 가운데 아이콘 (둥근 모서리)
ic = 860
icon_s = icon.resize((ic, ic), Image.LANCZOS)
mask = Image.new('L', (ic, ic), 0)
ImageDraw.Draw(mask).rounded_rectangle([0, 0, ic - 1, ic - 1], radius=int(ic * 0.225), fill=255)
# 부드러운 그림자
shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sx, sy = (S - ic) // 2, (S - ic) // 2
ImageDraw.Draw(shadow).rounded_rectangle([sx - 10, sy + 26, sx + ic + 10, sy + ic + 40], radius=int(ic * 0.225), fill=(0, 0, 0, 170))
shadow = shadow.filter(ImageFilter.GaussianBlur(46))
bg = Image.alpha_composite(bg.convert('RGBA'), shadow).convert('RGB')
bg.paste(icon_s, (sx, sy), mask)
assert bg.size == (S, S) and bg.mode == 'RGB'
bg.save(os.path.join(ASSETS, 'splash-2732x2732.png'), 'PNG', optimize=True)

print('icon:', icon.size, icon.mode)
print('splash:', bg.size, bg.mode)
