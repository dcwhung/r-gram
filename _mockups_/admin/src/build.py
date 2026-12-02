"""由 template.html + 初始資料砌出 ../index.html（單一檔案；唯一外部來源係媒體 bucket 嘅字體檔，載入唔到就用內嵌嘅 Rokkitt）。

用法（喺 _mockups_/admin 入面）：python3 src/build.py
資料：apps/api/seed/discography.json、credits.json（只抽 mockup 用到嘅欄位）。
"""
import base64
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent
SEED = HERE.parents[2] / 'apps' / 'api' / 'seed'
DEMO_ALBUM = 'komorebi'
# 示意：呢張碟喺媒體資料夾入面有音檔嘅歌號（第 4、6、8、11 首未出：info.txt 有列，播放端變灰；CR-007）
DEMO_AUDIO = {1, 2, 3, 5, 7, 9, 10, 12}
NO_VALUE = '—'
# 設計稿 v16 嘅預設專輯色（_mockups_/r-gram/src/anim.js）；冇嘅用中性灰
ACCENTS = {
    'apollo-18': '#2b4bd6', 'beaming': '#d49b00', 'rubberband-concert-1': '#e4267b', 'connected': '#0f8b8d',
    'dedicated-to': '#a12a45', 'easy': '#3d8fb8', 'frank': '#d7263d', 'frank-ep': '#d7263d',
    'we-are-rubberband': '#c1121f', 'gotta-go': '#1f9a5c', 'hours': '#4a44c8', 'i': '#6f6f6f',
    'rubberband-ciao-2021-live': '#b0413e', 'men-on-the-dragon-ost': '#1565c0', 'juntos': '#e8611a',
    'komorebi': '#2f8a4f',
}
NEUTRAL = '#6e6e6e'
# 同播放端設計稿用同一套字體（RB Slab）
FONTS = HERE.parents[1] / 'home-turntable' / 'src' / 'fonts.css'
FONTS_MARKER = '/*__FONTS__*/'
# 第 5 版：同播放端一樣，本機 Lubalin → 媒體 bucket 嘅字體檔（T-044、U-16）→ 內嵌 Rokkitt。字體檔永遠唔入 repo
WRANGLER = HERE.parents[2] / 'apps' / 'api' / 'wrangler.toml'
FONT_FILE = '_fonts/lubalin-graph-book.otf'
LAST_LOCAL = 'local("ITC Lubalin Graph Std"),'
FONT_FACES = 2  # RB Slab、RB Slab Light
# 頂條同登入畫面嘅 app icon（方案 D，backlog B-089）
APP_ICON = HERE.parents[1] / 'app-icon' / 'export' / 'd-black-disc' / 'icon.svg'
APP_ICON_MARKER = '__APP_ICON__'
# 未有封面嘅碟用 Favourites 碟嗰個預設封面（黑底 + 用戶提供嘅 logo）
LOGO = HERE.parents[1] / 'home-turntable' / 'src' / 'logo-full.png'
LOGO_MARKER = '__LOGO_FULL__'


def media_base():
    match = re.search(r'^MEDIA_BASE\s*=\s*"(https://[^"]+/)"', WRANGLER.read_text(encoding='utf-8'), re.MULTILINE)
    assert match, 'MEDIA_BASE not found in apps/api/wrangler.toml'
    return match.group(1)


def fonts_css():
    """喺每個 @font-face 嘅 local() 之後、內嵌 Rokkitt 之前加 bucket 字體（同 apps/player/src/styles/fonts.css 嘅次序一樣）。"""
    css = FONTS.read_text(encoding='utf-8')
    assert css.count(LAST_LOCAL) == FONT_FACES
    remote = f'url("{media_base()}{FONT_FILE}") format("opentype"),'
    return css.replace(LAST_LOCAL, f'{LAST_LOCAL} {remote}')


def clean(value):
    return None if value in (None, '', NO_VALUE) else value


def main():
    discography = json.loads((SEED / 'discography.json').read_text(encoding='utf-8'))
    credits = json.loads((SEED / 'credits.json').read_text(encoding='utf-8'))
    albums = [
        {
            'id': a['id'], 'title': a['title'], 'year': a['year'], 'key': a['wheelKey'],
            'category': a['category'], 'categoryNo': a['categoryNo'],
            'tracks': len(a['tracks']), 'accent': ACCENTS.get(a['id'], NEUTRAL),
        }
        for a in discography['albums']
    ]
    demo = next(a for a in discography['albums'] if a['id'] == DEMO_ALBUM)
    rows = {t['no']: t for a in credits['albums'] if a['albumId'] == DEMO_ALBUM for t in a['tracks']}
    tracks = [
        {
            'no': t['no'], 'title': t['title'], 'audio': t['no'] in DEMO_AUDIO,
            **{k: clean(rows.get(t['no'], {}).get(k)) for k in ('composer', 'lyricist', 'arranger', 'producer')},
        }
        for t in demo['tracks']
    ]
    titles = {t['no']: t['title'] for t in demo['tracks']}
    data = json.dumps({'albums': albums, 'tracks': tracks, 'titles': titles}, ensure_ascii=False, separators=(',', ':'))
    html = (HERE / 'template.html').read_text(encoding='utf-8')
    assert html.count('/*__DATA__*/null') == 1
    assert html.count(FONTS_MARKER) == 1
    html = html.replace(FONTS_MARKER, fonts_css())
    assert html.count(LOGO_MARKER) == 1
    html = html.replace(LOGO_MARKER, 'data:image/png;base64,' + base64.b64encode(LOGO.read_bytes()).decode('ascii'))
    assert html.count(APP_ICON_MARKER) == 1
    html = html.replace(APP_ICON_MARKER, 'data:image/svg+xml;base64,' + base64.b64encode(APP_ICON.read_bytes()).decode('ascii'))
    out = HERE.parent / 'index.html'
    out.write_text(html.replace('/*__DATA__*/null', data), encoding='utf-8')
    print(f'built {out.name} ({out.stat().st_size // 1024} KB), {len(albums)} albums, {len(tracks)} demo tracks')


if __name__ == '__main__':
    main()
