"""Build ../index.html from template.html + 兩個 Rokkitt 字體 + logo-ink.png。

Run: python3 src/build.py   (from _mockups_/rotate-notice)
"""
import base64
from pathlib import Path

SRC = Path(__file__).resolve().parent
FONTS_MARKER = '/*__FONTS__*/'
LOGO_MARKER = '__LOGO_INK__'
FONT_FACES = (
    ('RB Slab', 800, 'rokkitt-extrabold-latin1.woff2'),
    ('RB Slab Light', 300, 'rokkitt-light-latin1.woff2'),
)


def b64(name: str) -> str:
    return base64.b64encode((SRC / name).read_bytes()).decode('ascii')


def replace_once(text: str, marker: str, value: str) -> str:
    if text.count(marker) != 1:
        raise SystemExit(f'template.html must contain {marker} exactly once')
    return text.replace(marker, value)


def main() -> None:
    html = (SRC / 'template.html').read_text(encoding='utf-8')
    fonts = '\n'.join(
        f"@font-face {{ font-family: '{family}'; font-weight: {weight}; src: url(data:font/woff2;base64,{b64(file)}) format('woff2'); }}"
        for family, weight, file in FONT_FACES
    )
    html = replace_once(html, FONTS_MARKER, fonts)
    html = replace_once(html, LOGO_MARKER, f'data:image/png;base64,{b64("logo-ink.png")}')
    (SRC.parent / 'index.html').write_text(html, encoding='utf-8')
    print(f'built index.html ({len(html) // 1024} KB)')


if __name__ == '__main__':
    main()
