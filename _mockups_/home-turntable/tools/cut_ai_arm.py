"""Cut the tonearm out of the user's AI-generated reference image (唱臂 C 版，只作比較).

Run: python3 tools/cut_ai_arm.py <AI 圖 path>   (from _mockups_/home-turntable)
The AI image itself is NOT committed; only the cut-out sprite src/textures/arm-ai.webp is.
The cartridge logo on the headshell (a real brand's trademark) is painted over.
Output is arm-local (pivot at origin, arm along +x), same box as ARM_SPRITE in src/realism/tonearm.js.
"""
import math
import sys
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'textures' / 'arm-ai.webp'
CROP_AT = (580, 300)  # 下面嘅座標全部係由呢點開始嘅 crop 座標（AI 圖 851×1847）
PIVOT = (146, 145)
NEEDLE = (124, 716)
LOCAL_NEEDLE = (619.7, -86.6)  # SVG 版唱針喺 arm-local 嘅位置
SPRITE = {'x': -200, 'y': -120, 'w': 900, 'h': 240}
PX_PER_UNIT = 1  # 原圖只有約 0.9 px／單位，放大都唔會清
WEBP_QUALITY = 88

BASE = ((142, 152), 79)
BALL = ((144, 146), 32)
COUNTERWEIGHT = (120, 18, 201, 111)
TUBE = [(142, 160), (141, 175), (121, 300), (98, 400), (75, 490), (69, 550), (71, 590), (78, 612), (83, 625)]
TUBE_WIDTH = 24
VINYL_DARK = 52  # 臂管遮罩入面光度低過呢個 = 黑膠，挖走
COLLAR = [(64, 610), (96, 606), (100, 640), (68, 645)]
HEADSHELL = [(65, 647), (113, 629), (142, 700), (95, 722)]
NEEDLE_BOX = (116, 706, 131, 725)
LOGO = ((106, 675), 17)
LOGO_SAMPLE = (84, 690)  # 唱頭素面嘅一點，用嚟蓋商標


def at(p):
    return (p[0] + CROP_AT[0], p[1] + CROP_AT[1])


def circle(draw, centre, r, fill):
    x, y = at(centre)
    draw.ellipse((x - r, y - r, x + r, y + r), fill=fill)


def build_mask(size):
    mask = Image.new('L', size, 0)
    d = ImageDraw.Draw(mask)
    circle(d, *BASE, 255)
    circle(d, *BALL, 255)
    x0, y0, x1, y1 = COUNTERWEIGHT
    d.rounded_rectangle((*at((x0, y0)), *at((x1, y1))), radius=18, fill=255)
    for poly in (COLLAR, HEADSHELL):
        d.polygon([at(p) for p in poly], fill=255)
    x0, y0, x1, y1 = NEEDLE_BOX
    d.rectangle((*at((x0, y0)), *at((x1, y1))), fill=255)
    return mask


def tube_mask(img):
    tube = Image.new('L', img.size, 0)
    ImageDraw.Draw(tube).line([at(p) for p in TUBE], fill=255, width=TUBE_WIDTH, joint='curve')
    not_vinyl = img.convert('L').point(lambda v: 255 if v > VINYL_DARK else 0)
    return Image.composite(not_vinyl, tube, tube)


def cover_logo(img):
    colour = img.getpixel(at(LOGO_SAMPLE))
    patch = Image.new('L', img.size, 0)
    circle(ImageDraw.Draw(patch), LOGO[0], LOGO[1], 255)
    flat = Image.new('RGB', img.size, colour)
    img.paste(flat, mask=patch.filter(ImageFilter.GaussianBlur(2)))


def affine():
    """Output pixel → source pixel (PIL AFFINE 要嘅係反向映射)。"""
    px, py = at(PIVOT)
    nx, ny = at(NEEDLE)
    src_len = math.hypot(nx - px, ny - py)
    src_deg = math.degrees(math.atan2(ny - py, nx - px))
    dst_len = math.hypot(*LOCAL_NEEDLE)
    dst_deg = math.degrees(math.atan2(LOCAL_NEEDLE[1], LOCAL_NEEDLE[0]))
    k = src_len / dst_len / PX_PER_UNIT  # 每個輸出 px 對應幾多原圖 px
    t = math.radians(src_deg - dst_deg)
    c, s = math.cos(t) * k, math.sin(t) * k
    ox, oy = -SPRITE['x'] * PX_PER_UNIT, -SPRITE['y'] * PX_PER_UNIT
    return (c, -s, px - c * ox + s * oy, s, c, py - s * ox - c * oy)


def main(path: str) -> None:
    img = Image.open(path).convert('RGB')
    cover_logo(img)
    rgba = img.copy()
    mask = ImageChops.lighter(build_mask(img.size), tube_mask(img))
    rgba.putalpha(mask.filter(ImageFilter.GaussianBlur(0.8)))
    size = (SPRITE['w'] * PX_PER_UNIT, SPRITE['h'] * PX_PER_UNIT)
    out = rgba.transform(size, Image.Transform.AFFINE, affine(), resample=Image.Resampling.BICUBIC)
    out.save(OUT, 'WEBP', quality=WEBP_QUALITY, method=6)
    print(f'{OUT.name}: {OUT.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main(sys.argv[1])
