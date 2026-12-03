"""Generated parts of the turntable screen: knob scale ticks and the headshell (black / silver)."""
import math

KNOB_CX, KNOB_CY = 96.67, 768.33
TICK_COUNT = 14
TICK_STEP_DEG = 15
TICK_START_DEG = 180
LONG_EVERY = 4
R_INNER = 33.4
R_SHORT_OUTER = 37.8
R_LONG_OUTER = 41.6
EMBOSS_DX, EMBOSS_DY = 0.35, 0.5

# Headshell placement: rear-centre point and rotation so it sits in line with the arm tail.
HEAD_X, HEAD_Y, HEAD_ROT = 301.48, 453.94, 75.9
HEAD_TRANSFORM = f'translate({HEAD_X} {HEAD_Y}) rotate({HEAD_ROT})'
PLATE_PATH = (
    'M1.6 -8 26.2 -7Q28 -6.9 28 -5.2V5.2Q28 6.9 26.2 7L1.6 8Q0 8.05 0 6.4V-6.4Q0 -8.05 1.6 -8z'
)
LIFT_PATH = 'M20.5 6C21.2 10.5 19.8 13.4 17 15.6'

VARIANTS = {
    'black': {
        'title': '黑色唱頭',
        'plate': 'url(#rg-head-black)',
        'plate_stroke': '#000',
        'brush': False,
        'collar': 'url(#rg-collar-dark)',
        'sheen': '.08',
        'edge_lit': ('#fff', '.5'),
        'edge_shade': ('#fff', '.13'),
        'edge_front': ('#fff', '.16'),
        'slot': '#020203',
        'slot_stroke': ('#fff', '.22'),
        'screw': 'url(#rg-hub)',
        'screw_slot': '#1c1d1f',
        'rib_hi': '.22',
        'tick': ('#fff', '.32'),
        'nose': '#2a2b2e',
        'lift_dark': '#000',
        'lift_light': '#3d3f42',
        'pin': '#050506',
    },
    'silver': {
        'title': '銀色唱頭',
        'plate': 'url(#rg-head-silver)',
        'plate_stroke': '#3f4245',
        'brush': True,
        'collar': 'url(#rg-collar-silver)',
        'sheen': '.28',
        'edge_lit': ('#fff', '.95'),
        'edge_shade': ('#000', '.28'),
        'edge_front': ('#fff', '.6'),
        'slot': '#17181a',
        'slot_stroke': ('#000', '.55'),
        'screw': 'url(#rg-screw)',
        'screw_slot': '#050506',
        'rib_hi': '.75',
        'tick': ('#000', '.45'),
        'nose': '#18191b',
        'lift_dark': '#3f4245',
        'lift_light': '#e3e5e7',
        'pin': '#2a2b2e',
    },
}


def tick_lines() -> str:
    dark, light = [], []
    for k in range(TICK_COUNT):
        a = math.radians(TICK_START_DEG + TICK_STEP_DEG * k)
        is_long = k % LONG_EVERY == 0
        r_out = R_LONG_OUTER if is_long else R_SHORT_OUTER
        width = 2.2 if k == 0 else (1.1 if is_long else 0.8)
        x1, y1 = KNOB_CX + R_INNER * math.cos(a), KNOB_CY + R_INNER * math.sin(a)
        x2, y2 = KNOB_CX + r_out * math.cos(a), KNOB_CY + r_out * math.sin(a)
        line = '<line x1="{:.2f}" y1="{:.2f}" x2="{:.2f}" y2="{:.2f}" stroke-width="{}"></line>'
        dark.append(line.format(x1, y1, x2, y2, width))
        light.append(
            line.format(x1 + EMBOSS_DX, y1 + EMBOSS_DY, x2 + EMBOSS_DX, y2 + EMBOSS_DY, width)
        )
    return (
        '<g stroke="#ffffff" stroke-opacity=".9" stroke-linecap="round">' + ''.join(light) + '</g>\n'
        '<g stroke="#4a4740" stroke-linecap="round">' + ''.join(dark) + '</g>'
    )


def head_shadow() -> str:
    return (
        f'<g transform="{HEAD_TRANSFORM}"><rect x="-6.4" y="-8" width="37.6" height="16" rx="1.8">'
        f'</rect><path d="{LIFT_PATH}" fill="none" stroke="#000" stroke-width="2.2"></path></g>'
    )


def _screw(cx: float, cy: float, rot: int, v: dict) -> str:
    return (
        f'<circle cx="{cx}" cy="{cy + .35}" r="2.3" fill="#000" opacity=".35"></circle>'
        f'<circle cx="{cx}" cy="{cy}" r="2.1" fill="{v["screw"]}" stroke="#000" '
        'stroke-opacity=".6" stroke-width=".3"></circle>'
        f'<rect x="{cx - 1.6}" y="{cy - .32}" width="3.2" height=".64" fill="{v["screw_slot"]}" '
        f'transform="rotate({rot} {cx} {cy})"></rect>'
    )


def _slot(y: float, v: dict) -> str:
    colour, opacity = v['slot_stroke']
    return (
        f'<rect x="9.5" y="{y}" width="13" height="2.2" rx="1.1" fill="{v["slot"]}" '
        f'stroke="{colour}" stroke-opacity="{opacity}" stroke-width=".3"></rect>'
    )


def _line(d: str, pair: tuple, width: str) -> str:
    return (
        f'<path d="{d}" fill="none" stroke="{pair[0]}" stroke-opacity="{pair[1]}" '
        f'stroke-width="{width}" stroke-linecap="round"></path>'
    )


def head_group(variant: str) -> str:
    v = VARIANTS[variant]
    parts = [
        f'<g transform="{HEAD_TRANSFORM}">',
        '<ellipse cx="29" cy="3" rx="3" ry="1.8" fill="#000" opacity=".5"></ellipse>',
        f'<path d="M24 -4.6 31.2 -3.2V3.2L24 4.6z" fill="{v["nose"]}" stroke="#000" stroke-width=".3"></path>',
        '<path d="M29 -2.9 30.8 -2.6V-.8z" fill="#fff" opacity=".3"></path>',
        '<path d="M31.2 -1.6V1.6" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width=".4"></path>',
        f'<path d="{LIFT_PATH}" fill="none" stroke="{v["lift_dark"]}" stroke-width="2.2" stroke-linecap="round"></path>',
        f'<path d="{LIFT_PATH}" fill="none" stroke="{v["lift_light"]}" stroke-width="1.1" stroke-linecap="round"></path>',
        f'<circle cx="17" cy="15.6" r="1.35" fill="{v["lift_light"]}" stroke="{v["lift_dark"]}" stroke-width=".5"></circle>',
        f'<rect x="-6.4" y="-5" width="5.6" height="10" rx="1" fill="{v["collar"]}" stroke="#000" stroke-width=".4"></rect>',
        '<rect x="-5.8" y="-4.6" width="4.4" height="9.2" fill="url(#rg-knurl-h)"></rect>',
        f'<rect x="-.9" y="-4.2" width="1.7" height="8.4" fill="{v["collar"]}" stroke="#000" stroke-width=".3"></rect>',
        f'<path d="{PLATE_PATH}" fill="{v["plate"]}" stroke="{v["plate_stroke"]}" stroke-width=".45"></path>',
    ]
    if v['brush']:
        parts.append(f'<path d="{PLATE_PATH}" fill="url(#rg-brush)"></path>')
    parts += [
        f'<path d="M2 -6.8 26 -5.9V-3L2 -3.4z" fill="#fff" opacity="{v["sheen"]}"></path>',
        _line('M1.8 -7.4 26 -6.4', v['edge_lit'], '.5'),
        _line('M1.8 7.4 26 6.4', v['edge_shade'], '.45'),
        _line('M27.4 -5V5', v['edge_front'], '.4'),
        _line('M5.2 -7.3V7.3', ('#000', '.5'), '.45'),
        _line('M5.75 -7.2V7.2', ('#fff', v['rib_hi']), '.35'),
        _slot(-4.6, v),
        _slot(2.4, v),
        _line('M7 .3H24.5', ('#000', '.4'), '.5'),
        _line('M7 -.2H24.5', ('#fff', v['rib_hi']), '.35'),
        _screw(18.5, -3.5, -25, v),
        _screw(18.5, 3.5, 40, v),
        f'<circle cx="2.6" cy="0" r="1" fill="{v["pin"]}" stroke="#fff" stroke-opacity=".25" stroke-width=".3"></circle>',
        _line('M25.2 -2.2H26.6M25.2 0H26.6M25.2 2.2H26.6', v['tick'], '.35'),
        '</g>',
    ]
    return '\n'.join(parts)
