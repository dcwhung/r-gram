"""
R Gram 擬真材質預覽（唱盤主畫面 + MV 電視）。

用法（repo 根）：python3 _mockups_/realistic-skin/src/build.py
輸出：_mockups_/realistic-skin/index.html（唔好直接改，改 template 再跑呢個 script）

兩個畫面都係 393 × 852 CSS px（iPhone 直度 1x）；搬入 app 時乘 DESIGN_SCALE 變設計單位。
assets/tv-bg.jpg 係唱盤畫面嘅縮圖（電視後面嘅模糊背景）：唱盤改咗之後要重新截圖。
"""
from pathlib import Path

import turntable_parts
import tv_parts

SRC = Path(__file__).resolve().parent
OUT = SRC.parent / 'index.html'
ASSETS = 'src/assets'
HEADSHELL = 'silver'  # 用戶 2026-12-03 揀銀色；'black' 仲喺 turntable_parts.VARIANTS
FRAME_WIDTH, FRAME_HEIGHT = 393, 852
DESIGN_SCALE = 1080 / FRAME_WIDTH  # app 嘅 DESIGN_WIDTH（stage/fitStage.ts）；y 要用相對位移換算，見 HANDOFF §4
FONT_LINK = (
    'https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@300;400;700'
    '&family=Noto+Sans+HK:wght@700&display=swap'
)

PAGE = """<!doctype html>
<html lang="zh-Hant-HK">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>R Gram 擬真材質預覽</title>
<link rel="stylesheet" href="{font_link}">
<style>
{materials}
html{{background:#d9d6cf}}
.rs-page{{display:flex;flex-wrap:wrap;gap:40px;justify-content:center;padding:32px 16px;font-family:system-ui,sans-serif;color:#26272a}}
.rs-frame h2{{margin:0 0 10px;font-size:14px;font-weight:600}}
.rs-frame > div{{box-shadow:0 10px 30px rgba(0,0,0,.25)}}
</style>
</head>
<body>
<main class="rs-page">
<section class="rs-frame"><h2>唱盤主畫面（{width} × {height}）</h2>
{turntable}</section>
<section class="rs-frame"><h2>MV 電視（{width} × {height}）</h2>
{tv}</section>
</main>
</body>
</html>
"""


def fill(template_name: str, values: dict[str, str]) -> str:
    html = (SRC / template_name).read_text(encoding='utf-8')
    for token, value in values.items():
        if token not in html:
            raise SystemExit(f'{template_name}: token missing: {token}')
        html = html.replace(token, value)
    return html


def turntable() -> str:
    return fill(
        'turntable.template.html',
        {
            '__TICKS__': turntable_parts.tick_lines(),
            '__LABEL__': f'{ASSETS}/label-placeholder.png',
            '__HEAD_SHADOW__': turntable_parts.head_shadow(),
            '__HEAD__': turntable_parts.head_group(HEADSHELL),
        },
    )


def tv() -> str:
    return fill(
        'tv.template.html',
        {
            '__KNOB_TICKS__': tv_parts.knob_ticks(),
            '__BG__': f'{ASSETS}/tv-bg.jpg',
            '__SCREEN__': tv_parts.screen_block(f'{ASSETS}/mv-placeholder.png'),
            '__ISLAND__': f'{ASSETS}/island-placeholder.png',
        },
    )


def main() -> None:
    page = PAGE.format(
        font_link=FONT_LINK,
        materials=(SRC / 'materials.css').read_text(encoding='utf-8'),
        width=FRAME_WIDTH,
        height=FRAME_HEIGHT,
        turntable=turntable(),
        tv=tv(),
    )
    OUT.write_text(page, encoding='utf-8')
    print(f'wrote {OUT} (design scale × {DESIGN_SCALE:.3f})')


if __name__ == '__main__':
    main()
