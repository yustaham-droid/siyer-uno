"""Uygulama simgelerini üretir (Android mipmap + Play Store 512px). Çalıştır: python scripts/make_icons.py"""
import math
import os
from PIL import Image, ImageDraw, ImageFilter

ROOT = os.path.join(os.path.dirname(__file__), '..')
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
STORE = os.path.join(ROOT, 'store')
BG = (122, 31, 26)
CREAM = (246, 234, 210)
GOLD = (201, 162, 90)
COLORS = [(31, 111, 208), (43, 148, 64), (238, 179, 26), (216, 49, 44)]


def rot(points, ang, cx, cy):
    a = math.radians(ang)
    return [((x - cx) * math.cos(a) - (y - cy) * math.sin(a) + cx, (x - cx) * math.sin(a) + (y - cy) * math.cos(a) + cy) for x, y in points]


def rounded_rect_poly(x0, y0, x1, y1, r, steps=8):
    pts = []
    for cx, cy, a0 in ((x1 - r, y0 + r, -90), (x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180)):
        for i in range(steps + 1):
            a = math.radians(a0 + 90 * i / steps)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts


def star(cx, cy, R):
    pts = []
    for i in range(16):
        rr = R if i % 2 == 0 else R * 0.62
        a = math.radians(i * 22.5 - 90)
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


def foreground(size):
    """Şeffaf zeminde kart yelpazesi; adaptif simgenin güvenli alanı (merkez %66) içinde."""
    S = size * 4
    im = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    cx, cy = S / 2, S / 2 + S * 0.03
    w, h = S * 0.27, S * 0.38  # dikey kart
    shadow = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    sd = ImageDraw.Draw(shadow)
    angles = [-27, -9, 9, 27]
    for ang, col in zip(angles, COLORS):
        poly = rot(rounded_rect_poly(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, S * 0.025), ang, cx, cy + h * 0.9)
        sd.polygon([(x + S * 0.008, y + S * 0.014) for x, y in poly], fill=(0, 0, 0, 110))
    shadow = shadow.filter(ImageFilter.GaussianBlur(S * 0.012))
    im.alpha_composite(shadow)
    d = ImageDraw.Draw(im)
    for i, (ang, col) in enumerate(zip(angles, COLORS)):
        poly = rot(rounded_rect_poly(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, S * 0.025), ang, cx, cy + h * 0.9)
        d.polygon(poly, fill=col + (255,))
        inner = rot(rounded_rect_poly(cx - w / 2 + S * 0.018, cy - h / 2 + S * 0.018, cx + w / 2 - S * 0.018, cy + h / 2 - S * 0.018, S * 0.014), ang, cx, cy + h * 0.9)
        d.line(inner + [inner[0]], fill=(255, 255, 255, 150), width=max(2, int(S * 0.005)))
    # En üstteki krem kart ve yıldız
    top = rounded_rect_poly(cx - w / 2, cy - h / 2 - S * 0.02, cx + w / 2, cy + h / 2 - S * 0.02, S * 0.025)
    d.polygon(top, fill=CREAM + (255,))
    st = star(cx, cy - S * 0.02, w * 0.36)
    d.polygon(st, fill=BG + (255,))
    d.polygon(star(cx, cy - S * 0.02, w * 0.17), fill=GOLD + (255,))
    return im.resize((size, size), Image.LANCZOS)


def background(size):
    im = Image.new('RGBA', (size, size), BG + (255,))
    # hafif hatem deseni ayrı katmanda çizilip saydam olarak bindirilir
    layer = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    step = size / 4
    for i in range(5):
        for j in range(5):
            d.polygon(star(i * step, j * step, step * 0.32), outline=(255, 214, 150, 255), width=max(1, size // 220))
    a = layer.getchannel('A').point(lambda v: v * 0.12)
    layer.putalpha(a)
    im.alpha_composite(layer)
    return im


def legacy(size, round_mask=False):
    S = size * 4
    bg = background(S)
    fg = foreground(S).resize((S, S), Image.LANCZOS)
    full = bg.copy()
    full.alpha_composite(fg)
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    pad = S * 0.04
    if round_mask:
        md.ellipse([pad, pad, S - pad, S - pad], fill=255)
    else:
        md.rounded_rectangle([pad, pad, S - pad, S - pad], radius=S * 0.2, fill=255)
    out = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    out.paste(full, (0, 0), mask)
    return out.resize((size, size), Image.LANCZOS)


densities = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
for name, k in densities.items():
    d = os.path.join(RES, 'mipmap-' + name)
    os.makedirs(d, exist_ok=True)
    legacy(int(48 * k)).save(os.path.join(d, 'ic_launcher.png'))
    legacy(int(48 * k), True).save(os.path.join(d, 'ic_launcher_round.png'))
    foreground(int(108 * k)).save(os.path.join(d, 'ic_launcher_foreground.png'))
    background(int(108 * k)).save(os.path.join(d, 'ic_launcher_background.png'))

anydpi = os.path.join(RES, 'mipmap-anydpi-v26')
os.makedirs(anydpi, exist_ok=True)
xml = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@mipmap/ic_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
    <monochrome android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
'''
for n in ('ic_launcher.xml', 'ic_launcher_round.xml'):
    open(os.path.join(anydpi, n), 'w', encoding='utf8').write(xml)

os.makedirs(STORE, exist_ok=True)
# Play Store simgesi: 512x512, tam kare (Play kendi maskesini uygular)
ic = background(2048)
ic.alpha_composite(foreground(2048))
ic.resize((512, 512), Image.LANCZOS).convert('RGB').save(os.path.join(STORE, 'play-icon-512.png'))
ic.resize((192, 192), Image.LANCZOS).save(os.path.join(ROOT, 'public', 'icon-192.png'))
print('simgeler hazır')
