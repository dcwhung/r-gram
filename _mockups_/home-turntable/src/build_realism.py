"""Build ../realism.html: the approved template + 擬真質感層 (realism preview, not approved yet).

Run: python3 tools/make_textures.py && python3 src/build_realism.py   (from _mockups_/home-turntable)
template.html is NOT modified; every patch below anchors on text that must appear exactly once.
Every added layer carries class="real", so the page toggle (擬真 開 / 關) hides them for comparison.
"""
import base64
from pathlib import Path

import build

SRC = Path(__file__).resolve().parent
TEX = SRC / 'textures'


def data_uri(name: str) -> str:
    return 'data:image/webp;base64,' + base64.b64encode((TEX / f'{name}.webp').read_bytes()).decode('ascii')


DEFS = f'''
        <pattern id="pPaper" width="512" height="512" patternUnits="userSpaceOnUse"><image href="{data_uri('paper')}" width="512" height="512"/></pattern>
        <pattern id="pBrush" width="512" height="128" patternUnits="userSpaceOnUse"><image href="{data_uri('brushed')}" width="512" height="128" preserveAspectRatio="none"/></pattern>
        <image id="tLathe" href="{data_uri('lathe')}" x="-1" y="-1" width="2" height="2"/>
        <image id="tVinyl" href="{data_uri('vinyl')}" x="-1" y="-1" width="2" height="2"/>
        <image id="tKnurl" href="{data_uri('knurl')}" x="-1" y="-1" width="2" height="2"/>
        <linearGradient id="gRimSpec" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient>
        <radialGradient id="gWarmLight" cx="22%" cy="8%" r="105%"><stop offset="0" stop-color="#fffaf0" stop-opacity=".55"/><stop offset=".55" stop-color="#f3ead9" stop-opacity="0"/><stop offset="1" stop-color="#6b5a3e" stop-opacity=".16"/></radialGradient>
        <linearGradient id="gArmCylY" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#6e6f71"/><stop offset=".22" stop-color="#f8f8f8"/><stop offset=".5" stop-color="#b9babc"/><stop offset=".82" stop-color="#8b8c8e"/><stop offset="1" stop-color="#58595b"/></linearGradient>
        <linearGradient id="gArmCylX" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6e6f71"/><stop offset=".24" stop-color="#f8f8f8"/><stop offset=".55" stop-color="#b9babc"/><stop offset=".85" stop-color="#858688"/><stop offset="1" stop-color="#535456"/></linearGradient>
        <linearGradient id="gHeadshell" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#55565a"/><stop offset=".3" stop-color="#36373a"/><stop offset="1" stop-color="#151517"/></linearGradient>
        <filter id="fContact" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.6"/></filter>'''

CSS = '''
    .real-ov { mix-blend-mode: overlay; }
    .real-soft { mix-blend-mode: soft-light; }
    .real-mul { mix-blend-mode: multiply; }
    .real-scr { mix-blend-mode: screen; }
    html.real-off .real { display: none; }
    #armSwitch { position: fixed; top: 64px; right: 12px; z-index: 99; padding: 8px 12px; border-radius: 14px; background: #111; color: #fff; font: 600 14px/1 system-ui, sans-serif; display: flex; gap: 10px; align-items: center; }
    #armSwitch a { color: #9fd3ff; }
    #realToggle { position: fixed; top: 12px; right: 12px; z-index: 99; padding: 10px 16px; border-radius: 999px; border: 0; font: 600 15px/1 system-ui, sans-serif; background: #111; color: #fff; box-shadow: 0 4px 14px rgba(0,0,0,.3); cursor: pointer; }
'''

TOGGLE = '''<nav id="armSwitch" aria-label="唱臂版本">唱臂：<a href="?arm=off">原本</a><a href="?arm=a">A SVG</a><a href="?arm=b">B 3D</a><a href="?arm=c">C AI 圖</a></nav>
<button type="button" id="realToggle" aria-pressed="true">擬真：開</button>
<script>
    (() => {
        const btn = document.getElementById('realToggle');
        const set = (on) => { document.documentElement.classList.toggle('real-off', !on); btn.textContent = on ? '擬真：開' : '擬真：關'; btn.setAttribute('aria-pressed', String(on)); };
        set(!new URLSearchParams(location.search).has('off'));
        btn.addEventListener('click', () => set(document.documentElement.classList.contains('real-off')));
    })();
</script>
'''

def sprite_uri(name: str) -> str:
    """b / c 唱臂圖：未生成就留空（tonearm.js 會退返 SVG 版）。"""
    return data_uri(name) if (TEX / f'{name}.webp').exists() else ''


ARM_JS = ((SRC / 'realism' / 'tonearm.js').read_text(encoding='utf-8')
          .replace('__ARM_3D__', sprite_uri('arm-3d'))
          .replace('__BASE_3D__', sprite_uri('base-3d'))
          .replace('__ARM_AI__', sprite_uri('arm-ai')))

PATCHES = [
    # 樣式 + 切換掣
    ('</style>', CSS + '</style>'),
    ('<body>', '<body>\n' + TOGGLE),
    # 質感 defs
    ('<filter id="fBokeh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>',
     '<filter id="fBokeh" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="12"/></filter>' + DEFS),
    # 1. 底：象牙色細紋紙 + 左上暖光、右下收暗
    ('`<rect width="${W}" height="${H}" fill="url(#gStage)"/>`,',
     '`<rect width="${W}" height="${H}" fill="url(#gStage)"/>`,'
     ' `<rect class="real real-mul" width="${W}" height="${H}" fill="#f1e9da" opacity=".55"/>`,'
     ' `<rect class="real real-soft" width="${W}" height="${H}" fill="url(#pPaper)"/>`,'
     ' `<rect class="real" width="${W}" height="${H}" fill="url(#gWarmLight)"/>`,'),
    # 2. 所有圓形金屬件（細掣、唱臂座、轉盤、旋鈕面、螺絲）：貼地陰影 + 車床同心拉絲質感 + 邊緣高光
    ('(withShadow ? shadow(cx, cy, r) : \'\') +',
     '(withShadow ? shadow(cx, cy, r) + `<circle class="real" cx="${n(cx + 1)}" cy="${n(cy + 3)}" r="${n(r + 0.5)}" fill="#000" opacity=".32" filter="url(#fContact)"/>` : \'\') +'),
    ('`<use href="#lathe" transform="translate(${n(cx)} ${n(cy)}) rotate(${rot}) scale(${n(r)})"/>` +',
     '`<use href="#lathe" transform="translate(${n(cx)} ${n(cy)}) rotate(${rot}) scale(${n(r)})"/>` +'
     '`<use class="real real-ov" href="#tLathe" transform="translate(${n(cx)} ${n(cy)}) rotate(${rot}) scale(${n(r)})"/>` +'),
    ('stroke="url(#gBevel)" stroke-width="${n(bw)}"/>` +',
     'stroke="url(#gBevel)" stroke-width="${n(bw)}"/>` +'
     '`<circle class="real" cx="${n(cx)}" cy="${n(cy)}" r="${n(r - 1.2)}" fill="none" stroke="url(#gRimSpec)" stroke-width="${n(Math.max(1.2, r * 0.025))}"/>` +'),
    # 3. 細掣 icon：刻入去（下面一條白邊）
    ('out += icon(glyph, x, y, ICON_SIZE, lit ? glow : ICON_COLOR);',
     'out += `<g class="real" opacity=".7">${icon(glyph, x, y + 1.8, ICON_SIZE, \'#fff\')}</g>`; out += icon(glyph, x, y, ICON_SIZE, lit ? glow : ICON_COLOR);'),
    # 4. 黑膠：高密度微坑紋 + 異向反光（靜止）+ 碟邊厚度
    ('<circle r="${r}" fill="url(#gVinyl)"/>${grooves(r, S.grooves)}`;',
     '<circle r="${r}" fill="url(#gVinyl)"/>${grooves(r, S.grooves)}<use class="real real-scr" href="#tVinyl" transform="scale(${r})" opacity=".6"/>`;'),
    ('out += `<circle r="${r}" fill="none" stroke="#000" stroke-opacity=".7" stroke-width="1.5"/>`;\n        return out + holeEdge(r * S.hole);\n    };\n    /** 圖案黑膠',
     'out += `<circle r="${r}" fill="none" stroke="#000" stroke-opacity=".7" stroke-width="1.5"/>`;\n'
     '        out += `<circle class="real" r="${n(r - 2.5)}" fill="none" stroke="url(#gRimSpec)" stroke-opacity=".35" stroke-width="2.5"/>`;\n'
     '        return out + holeEdge(r * S.hole);\n    };\n    /** 圖案黑膠'),
    # 5. 唱臂座四粒點 → 一字螺絲
    ('out += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(base * 0.07)}" fill="#6a6a6a"/>`;',
     'out += `<circle cx="${n(sx)}" cy="${n(sy)}" r="${n(base * 0.07)}" fill="#6a6a6a"/>`; out += `<g class="real">${screw([sx, sy], base * 0.075)}</g>`;'),
    # 6. 配重：拉絲 + 坑紋
    ('rx="7" fill="url(#gCyl)" stroke="#5c5c5c" stroke-width="1.5"/>`;',
     'rx="7" fill="url(#gCyl)" stroke="#5c5c5c" stroke-width="1.5"/>`;'
     ' out += `<g class="real"><rect class="real-ov" x="${n(-base * 1.62)}" y="${n(-base * 0.4)}" width="${n(base * 1.05)}" height="${n(base * 0.8)}" rx="7" fill="url(#pBrush)" transform="rotate(90 ${n(-base * 1.1)} 0)"/>`'
     ' + [0.18, 0.3, 0.42].map((k) => `<path d="M${n(-base * 1.62 + base * 1.05 * k)} ${n(-base * 0.4 + 2)}V${n(base * 0.4 - 2)}" stroke="#3a3a3a" stroke-opacity=".55" stroke-width="2"/><path d="M${n(-base * 1.62 + base * 1.05 * k + 2)} ${n(-base * 0.4 + 2)}V${n(base * 0.4 - 2)}" stroke="#fff" stroke-opacity=".7" stroke-width="1.4"/>`).join(\'\') + \'</g>\';'),
    # 7. 臂管：圓柱感（底邊暗、銳利高光）
    ('stroke-opacity=".85" stroke-width="${n(tube * 0.22)}" stroke-linecap="round" transform="translate(0 ${n(-tube * 0.16)})"/>`;',
     'stroke-opacity=".85" stroke-width="${n(tube * 0.22)}" stroke-linecap="round" transform="translate(0 ${n(-tube * 0.16)})"/>`;'
     ' out += `<g class="real"><path d="${path}" fill="none" stroke="#000" stroke-opacity=".22" stroke-width="${n(tube * 0.2)}" stroke-linecap="round" transform="translate(0 ${n(tube * 0.3)})"/>'
     '<path d="${path}" fill="none" stroke="#fff" stroke-width="${n(tube * 0.06)}" stroke-linecap="round" transform="translate(0 ${n(-tube * 0.2)})"/></g>`;'),
    # 8. 唱頭：螺絲 + 唱針
    ('out += `<rect x="6" y="-12" width="30" height="24" rx="3" fill="#2a2a2a"/>`;',
     'out += `<rect x="6" y="-12" width="30" height="24" rx="3" fill="#2a2a2a"/>`;'
     ' out += `<g class="real"><rect x="6" y="-12" width="30" height="3" rx="1.5" fill="#fff" opacity=".18"/>'
     '<circle cx="12" cy="-6" r="2.4" fill="#9a9a9a"/><circle cx="12" cy="6" r="2.4" fill="#9a9a9a"/>'
     '<path d="M36 0L43 0" stroke="#c8c8c8" stroke-width="1.6" stroke-linecap="round"/><circle cx="43.5" cy="0" r="1.3" fill="#111"/></g>`;'),
    # 擬真唱臂：原本嘅 tonearm 改名，新嘅喺 knob 前面插入（src/realism/tonearm.js）
    ('    const tonearm = (st) => {', '    const tonearmOrig = (st) => {'),
    ('    const knob = (st) => {', ARM_JS + '    const knob = (st) => {'),
    # 截圖用：露出 scene / VIEWS
    ('    const render = () => {', '    window.__preview = { scene, VIEWS };\n    const render = () => {'),
    # 9. 大旋鈕：真滾花齒圈
    ('body += `<circle cx="${x}" cy="${y}" r="${r - 5}" fill="none" stroke="#6b6b6b" stroke-opacity=".7" stroke-width="9" stroke-dasharray="3 4.2"/>`; // 滾花',
     'body += `<circle cx="${x}" cy="${y}" r="${r - 5}" fill="none" stroke="#6b6b6b" stroke-opacity=".7" stroke-width="9" stroke-dasharray="3 4.2"/>`;'
     ' body += `<use class="real" href="#tKnurl" transform="translate(${x} ${y}) scale(${r})"/>`; // 滾花'),
    ('let body = shadow(x, y, r, { dx: 7, dy: 13, opacity: 0.36 });',
     'let body = shadow(x, y, r, { dx: 7, dy: 13, opacity: 0.36 }) + `<circle class="real" cx="${x + 1}" cy="${y + 3}" r="${r + 1}" fill="#000" opacity=".4" filter="url(#fContact)"/>`;'),
]


def main() -> None:
    html = (SRC / 'template.html').read_text(encoding='utf-8')
    for anchor, replacement in PATCHES:
        html = build.replace_once(html, anchor, replacement)
    html = build.replace_once(html, build.FONTS_MARKER, (SRC / 'fonts.css').read_text(encoding='utf-8'))
    logo = base64.b64encode((SRC / 'logo-full.png').read_bytes()).decode('ascii')
    html = build.replace_once(html, build.LOGO_MARKER, f'data:image/png;base64,{logo}')
    (SRC.parent / 'realism.html').write_text(html, encoding='utf-8')
    print(f'built realism.html ({len(html) // 1024} KB)')


if __name__ == '__main__':
    main()
