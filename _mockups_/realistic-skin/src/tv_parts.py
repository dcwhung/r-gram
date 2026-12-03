"""Generated parts of the MV television: dial ticks and the bowed CRT screen (bezel, lip, glass)."""
import math

TICK_COUNT = 24
TICK_STEP_DEG = 15
CARDINAL_EVERY = 6
R_SHORT = (19.6, 22.6)
R_LONG = (18.4, 23.2)
TICK_COLOUR = '#e9e6dc'


def knob_ticks() -> str:
    lines = []
    for k in range(TICK_COUNT):
        a = math.radians(TICK_STEP_DEG * k)
        r_in, r_out = R_LONG if k % CARDINAL_EVERY == 0 else R_SHORT
        width = '1' if k % CARDINAL_EVERY == 0 else '.6'
        lines.append(
            '<line x1="{:.2f}" y1="{:.2f}" x2="{:.2f}" y2="{:.2f}" stroke-width="{}"></line>'.format(
                r_in * math.cos(a), r_in * math.sin(a), r_out * math.cos(a), r_out * math.sin(a), width
            )
        )
    return f'<g stroke="{TICK_COLOUR}" stroke-opacity=".9" stroke-linecap="round">' + ''.join(lines) + '</g>'


CORNER_K = 0.55
GLASS = {'w': 249, 'h': 218.3, 'bx': 2.4, 'by': 5.5, 'c': 26, 'cv': 24}
BEZEL = {'w': 273, 'h': 237.7, 'bx': 1.4, 'by': 3, 'c': 24, 'cv': 23}
BEZEL_EDGE = {'w': 271, 'h': 235.7, 'bx': 1.4, 'by': 3, 'c': 23.5, 'cv': 22.5}
LIP = {'w': 260.4, 'h': 227.7, 'bx': 2, 'by': 4.5, 'c': 26, 'cv': 24}


def barrel(w: float, h: float, bx: float, by: float, c: float, cv: float) -> str:
    """Rounded rectangle whose four edges bow outwards (CRT tube shape)."""
    k = CORNER_K
    span = (w - 2 * c) * 0.3
    vspan = (h - 2 * by - 2 * cv) * 0.3
    top, bottom = by, h - by
    left, right = bx, w - bx
    y1, y2 = by + cv, h - by - cv
    n = lambda v: f'{v:.2f}'.rstrip('0').rstrip('.')
    seg = lambda *pts: 'C' + ' '.join(n(v) for v in pts)
    return ''.join([
        f'M{n(c)} {n(top)}',
        seg(c + span, -by / 3, w - c - span, -by / 3, w - c, top),
        seg(w - c + k * (c - bx), top, right, y1 - k * cv, right, y1),
        seg(w + bx / 3, y1 + vspan, w + bx / 3, y2 - vspan, right, y2),
        seg(right, y2 + k * cv, w - c + k * (c - bx), bottom, w - c, bottom),
        seg(w - c - span, h + by / 3, c + span, h + by / 3, c, bottom),
        seg(c - k * (c - bx), bottom, left, y2 + k * cv, left, y2),
        seg(-bx / 3, y2 - vspan, -bx / 3, y1 + vspan, left, y1),
        seg(left, y1 - k * cv, c - k * (c - bx), top, c, top),
        'z',
    ])


def screen_block(video: str) -> str:
    glass, bezel, edge, lip = barrel(**GLASS), barrel(**BEZEL), barrel(**BEZEL_EDGE), barrel(**LIP)
    return f'''<svg aria-hidden="true" width="279" height="246" viewBox="-3 -3 279 246" style="position: absolute; left: 12.1px; top: 11px; overflow: visible">
<defs>
<filter id="tv-bz-blur" x="-10%" y="-10%" width="120%" height="125%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter>
<linearGradient id="tv-bz" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf6"></stop><stop offset=".28" stop-color="#f3eee1"></stop><stop offset=".74" stop-color="#ddd6c5"></stop><stop offset="1" stop-color="#bdb5a2"></stop></linearGradient>
<linearGradient id="tv-bz-edge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity="1"></stop><stop offset=".4" stop-color="#ffffff" stop-opacity="0"></stop><stop offset=".62" stop-color="#000000" stop-opacity="0"></stop><stop offset="1" stop-color="#000000" stop-opacity=".4"></stop></linearGradient>
<linearGradient id="tv-lip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8f8776"></stop><stop offset=".12" stop-color="#bdb6a5"></stop><stop offset=".45" stop-color="#e6e1d4"></stop><stop offset=".85" stop-color="#fbf8ef"></stop><stop offset="1" stop-color="#fffef9"></stop></linearGradient>
</defs>
<path d="{bezel}" transform="translate(-2.2 4)" fill="#000" opacity=".9" filter="url(#tv-bz-blur)"></path>
<path d="{bezel}" fill="url(#tv-bz)" stroke="#141414" stroke-width=".6"></path>
<path d="{edge}" transform="translate(1 1)" fill="none" stroke="url(#tv-bz-edge)" stroke-width="1.5"></path>
<path d="{lip}" transform="translate(6.3 5)" fill="url(#tv-lip)" stroke="#000" stroke-opacity=".3" stroke-width=".5"></path>
<path d="{glass}" transform="translate(12 9.7)" fill="#050506" stroke="#040404" stroke-width="2.4"></path>
</svg>
<div style="position: absolute; left: 27.1px; top: 23.7px; width: 249px; height: 218.3px; clip-path: path('{glass}'); background: radial-gradient(120% 95% at 46% 40%, #232427 0%, #0c0c0d 60%, #020203 100%)">
<img src="{video}" alt="《Ciao》MV 畫面" style="position: absolute; left: 4.7px; top: 42.3px; width: 239px; height: 134.4px; display: block">
<div aria-hidden="true" style="position: absolute; left: 4.7px; top: 42.3px; width: 239px; height: 134.4px; background: repeating-linear-gradient(180deg, rgba(0,0,0,.2) 0, rgba(0,0,0,.2) .7px, rgba(0,0,0,0) .7px, rgba(0,0,0,0) 2px)"></div>
<svg aria-hidden="true" width="249" height="218.3" viewBox="0 0 249 218.3" style="position: absolute; left: 0; top: 0">
<defs>
<filter id="tv-g6" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="6"></feGaussianBlur></filter>
<filter id="tv-g3" x="-20%" y="-300%" width="140%" height="700%"><feGaussianBlur stdDeviation="2.6"></feGaussianBlur></filter>
<filter id="tv-g1" x="-10%" y="-300%" width="120%" height="700%"><feGaussianBlur stdDeviation=".6"></feGaussianBlur></filter>
<radialGradient id="tv-vig" cx=".5" cy=".5" r=".72"><stop offset=".5" stop-color="#000" stop-opacity="0"></stop><stop offset="1" stop-color="#000" stop-opacity=".75"></stop></radialGradient>
<radialGradient id="tv-spec" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".2"></stop><stop offset="1" stop-color="#fff" stop-opacity="0"></stop></radialGradient>
</defs>
<path d="M3 39H246V46.4Q124.5 39 3 46.4z" fill="#0c0c0d"></path>
<path d="M3 180.2H246V172.6Q124.5 180 3 172.6z" fill="#0a0a0b"></path>
<path d="M3 39H7.2Q3.4 109.5 7.2 180H3z" fill="#0b0b0c"></path>
<path d="M246 39H241.8Q245.6 109.5 241.8 180H246z" fill="#0b0b0c"></path>
<rect width="249" height="218.3" fill="url(#tv-vig)"></rect>
<path d="{glass}" fill="none" stroke="#000" stroke-width="20" opacity=".95" filter="url(#tv-g6)"></path>
<ellipse cx="84" cy="36" rx="118" ry="54" fill="url(#tv-spec)"></ellipse>
<path d="M30 18C92 10 157 10 219 18" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="10" stroke-linecap="round" filter="url(#tv-g3)"></path>
<path d="M32 16.8C93 9 156 9 217 16.8" fill="none" stroke="#fff" stroke-opacity=".62" stroke-width="1.5" stroke-linecap="round" filter="url(#tv-g1)"></path>
<path d="M42 203.6C97 210.4 152 210.4 207 203.6" fill="none" stroke="#fff" stroke-opacity=".09" stroke-width="5" stroke-linecap="round" filter="url(#tv-g3)"></path>
<path d="M10.5 44C6.6 92 6.6 128 10.5 176" fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="4" filter="url(#tv-g3)"></path>
</svg>
</div>'''
