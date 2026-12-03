"""Generate static material textures for the realism preview (擬真 preview).

Run: python3 tools/make_textures.py   (from _mockups_/home-turntable)
Output: src/textures/*.webp — deterministic (fixed seed), no third-party art.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

OUT = Path(__file__).resolve().parent.parent / 'src' / 'textures'
SEED = 20261203
WEBP_QUALITY = 82

PAPER_SIZE = 512
PAPER_FINE = 0.055  # 細噪點強度
PAPER_BLOTCH = 0.035  # 低頻明暗強度
PAPER_BLOTCH_BLUR = 18

LATHE_SIZE = 768
LATHE_RING_NOISE = 0.10  # 同心拉絲紋強度
LATHE_SPEC = 0.16  # 角度高光（光源左上）

VINYL_SIZE = 1024
VINYL_GROOVE_PITCH = 2.2  # 每條微坑紋幾多 px
VINYL_LOBES = ((-58, 16), (122, 16))  # 反光方向同半闊（度），同 template 嘅 VINYL.sheen 一致
VINYL_LOBE_GAIN = 0.85
VINYL_QUALITY = 60

KNURL_SIZE = 512
KNURL_TEETH = 180
KNURL_INNER = 0.80  # 齒圈內徑（相對半徑）

BRUSH_W, BRUSH_H = 512, 128


def rng() -> np.random.Generator:
    return np.random.default_rng(SEED)


def save(arr: np.ndarray, name: str, mode: str, quality: int = WEBP_QUALITY) -> None:
    img = Image.fromarray(np.clip(arr * 255, 0, 255).astype(np.uint8), mode)
    path = OUT / f'{name}.webp'
    img.save(path, 'WEBP', quality=quality, method=6)
    print(f'{path.name}: {path.stat().st_size // 1024} KB')


def seamless_blur(arr: np.ndarray, radius: float) -> np.ndarray:
    """Gaussian blur that wraps around edges, so the tile repeats without seams."""
    h, w = arr.shape
    tiled = np.tile(arr, (3, 3))
    img = Image.fromarray(((tiled + 1) * 127.5).astype(np.uint8), 'L').filter(ImageFilter.GaussianBlur(radius))
    out = np.asarray(img, dtype=np.float32)[h:2 * h, w:2 * w] / 127.5 - 1
    return out / (np.abs(out).max() or 1)


def polar_grid(size: int) -> tuple[np.ndarray, np.ndarray]:
    c = (size - 1) / 2
    y, x = np.mgrid[0:size, 0:size].astype(np.float32)
    dx, dy = x - c, y - c
    return np.hypot(dx, dy) / c, np.degrees(np.arctan2(dy, dx))


def paper() -> None:
    g = rng()
    fine = g.normal(0, 1, (PAPER_SIZE, PAPER_SIZE)).astype(np.float32)
    blotch = seamless_blur(g.normal(0, 1, (PAPER_SIZE, PAPER_SIZE)).astype(np.float32), PAPER_BLOTCH_BLUR)
    v = 0.5 + fine * PAPER_FINE + blotch * PAPER_BLOTCH  # 中灰 = 唔改色（配 overlay / soft-light）
    save(v, 'paper', 'L')


def ring_noise(r: np.ndarray, size: int, g: np.random.Generator) -> np.ndarray:
    """1-D noise along the radius → concentric streaks (spun-metal look)."""
    samples = g.normal(0, 1, size * 2).astype(np.float32)
    smooth = np.convolve(samples, np.ones(3) / 3, mode='same')
    idx = np.clip((r * size).astype(np.int32), 0, size * 2 - 1)
    return smooth[idx]


def lathe() -> None:
    g = rng()
    r, a = polar_grid(LATHE_SIZE)
    streak = ring_noise(r, LATHE_SIZE, g) * LATHE_RING_NOISE
    spec = LATHE_SPEC * (np.cos(np.radians(2 * (a + 135))) + 0.35 * np.cos(np.radians(6 * a + 40)))
    v = 0.5 + streak + spec * (0.4 + 0.6 * r)
    alpha = np.clip((1 - r) * LATHE_SIZE / 2, 0, 1)  # 圓形，邊緣 1px 反鋸齒
    save(np.dstack([v, v, v, alpha]), 'lathe', 'RGBA')


def lobe(a: np.ndarray, centre: float, half: float) -> np.ndarray:
    d = np.abs(((a - centre + 180) % 360) - 180)
    return np.clip(1 - d / half, 0, 1) ** 1.6


def vinyl() -> None:
    g = rng()
    r, a = polar_grid(VINYL_SIZE)
    px = r * VINYL_SIZE / 2
    jitter = ring_noise(r, VINYL_SIZE, g) * 0.6
    groove = 0.5 + 0.5 * np.sin(2 * np.pi * px / VINYL_GROOVE_PITCH + jitter)
    sheen = sum(lobe(a, c, h) for c, h in VINYL_LOBES) * VINYL_LOBE_GAIN
    light = groove * (0.10 + sheen) + sheen * 0.25 * r
    alpha = np.clip(light, 0, 1) * np.clip((1 - r) * VINYL_SIZE / 2, 0, 1)
    save(np.dstack([np.ones_like(r), np.ones_like(r), np.ones_like(r), alpha]), 'vinyl', 'RGBA', VINYL_QUALITY)  # 白光 + alpha，配 screen


def knurl() -> None:
    r, a = polar_grid(KNURL_SIZE)
    teeth = 0.5 + 0.5 * np.cos(np.radians(a * KNURL_TEETH))
    light = 0.35 + 0.45 * np.cos(np.radians(a + 135))  # 左上光
    v = 0.22 + teeth * light
    alpha = ((r > KNURL_INNER) & (r <= 1)).astype(np.float32)
    save(np.dstack([v, v, v, alpha]), 'knurl', 'RGBA')


def brushed() -> None:
    g = rng()
    rows = g.normal(0, 1, BRUSH_H).astype(np.float32)
    streak = np.repeat(rows[:, None], BRUSH_W, axis=1) * 0.08
    grain = g.normal(0, 1, (BRUSH_H, BRUSH_W)).astype(np.float32)
    v = 0.5 + streak + grain * 0.02
    save(v, 'brushed', 'L')


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    for make in (paper, lathe, vinyl, knurl, brushed):
        make()


if __name__ == '__main__':
    main()
