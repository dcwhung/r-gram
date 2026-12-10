"""Build ../index.html from template.html + realistic.js（Duo 版，唱臂跟 MACHINE_K 縮放）.

字型（fonts.css）同 logo（logo-full.png）同手機稿一模一樣，只讀 _mockups_/home-turntable/src 嘅檔嵌入，唔另存一份。
Run: python3 src/build.py   (from _mockups_/iphone-duo)
"""
import base64
from pathlib import Path

SRC = Path(__file__).resolve().parent
PHONE_SRC = SRC.parent.parent / 'home-turntable' / 'src'  # 只讀
FONTS_MARKER = '/*__FONTS__*/'
LOGO_MARKER = '__LOGO_FULL__'
REALISTIC_MARKER = '/*__REALISTIC__*/'


def replace_once(text: str, marker: str, value: str) -> str:
    if text.count(marker) != 1:
        raise SystemExit(f'template.html must contain {marker} exactly once')
    return text.replace(marker, value)


def main() -> None:
    html = (SRC / 'template.html').read_text(encoding='utf-8')
    fonts = (PHONE_SRC / 'fonts.css').read_text(encoding='utf-8')
    logo = base64.b64encode((PHONE_SRC / 'logo-full.png').read_bytes()).decode('ascii')
    html = replace_once(html, FONTS_MARKER, fonts)
    html = replace_once(html, REALISTIC_MARKER, (SRC / 'realistic.js').read_text(encoding='utf-8'))
    html = replace_once(html, LOGO_MARKER, f'data:image/png;base64,{logo}')
    (SRC.parent / 'index.html').write_text(html, encoding='utf-8')
    print(f'built index.html ({len(html) // 1024} KB)')


if __name__ == '__main__':
    main()
