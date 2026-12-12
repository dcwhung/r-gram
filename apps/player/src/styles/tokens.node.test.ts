// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PAPER } from '../components/metal/paper';
import { MOTION } from '../config/motion';

const CSS = readFileSync(fileURLToPath(new URL('./tokens.css', import.meta.url)), 'utf8');

/** `--name: value;` → value（冇就 undefined） */
const token = (name: string) => new RegExp(`${name}:\\s*([^;]+);`).exec(CSS)?.[1]?.trim();

/** 將 `var(--x)` 換成佢嘅值（可以一層套一層），等測試睇到真正嘅字體次序 */
const resolved = (value: string): string =>
    value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => resolved(token(name) ?? ''));

const GENERIC_FAMILY = /(^|,\s*)(serif|sans-serif|monospace|system-ui)\s*(,|$)/;

describe('tokens.css', () => {
    // W-004：generic family 排喺中文字體前面，瀏覽器會用平台嘅 serif 畫漢字（變明體），輪唔到 Noto Sans HK
    it('should not put a generic family before the CJK families in the mixed stack', () => {
        const mixed = token('--font-mixed') ?? '';
        const cjkAt = mixed.indexOf('var(--font-cjk)');
        expect(cjkAt).toBeGreaterThan(0);
        // 連 var() 入面嘅值都展開先驗（之前 `var(--font-slab)` 入面收埋咗 `serif`）
        const beforeCjk = resolved(mixed.slice(0, cjkAt)).replace(/,\s*$/, '');
        expect(beforeCjk).toMatch(/^'RB Slab Light'/);
        expect(GENERIC_FAMILY.test(beforeCjk)).toBe(false);
        expect(mixed.trim().endsWith('var(--font-cjk)')).toBe(true);
    });

    // T-044：slab 字體跟設計稿：「RB Slab」畫碟名同歌號，「RB Slab Light」畫版本號同混排（fonts.css）
    it.each([
        ['--font-slab', 'RB Slab'],
        ['--font-slab-light', 'RB Slab Light'],
        ['--font-mixed', 'RB Slab Light'],
    ])('should start %s with the %s face from fonts.css', (name, family) => {
        expect(token(name)?.split(',')[0]?.trim()).toBe(`'${family}'`);
    });

    it('should end the CJK stack with a generic family', () => {
        expect(token('--font-cjk')).toMatch(/sans-serif$/);
    });

    // B-027、B-056 ⑤（S-041、S-080）：光圈同 icon 係即時切換，掣嘅轉色時長冇人用：兩份都拎走
    it('should not keep the unused button toggle duration', () => {
        expect(token('--motion-feedback-toggle')).toBeUndefined();
        expect(MOTION.feedback).not.toHaveProperty('toggleMs');
    });

    // config/motion.ts 同 tokens.css 係同一組時長嘅兩份：JS 用前者，CSS 用後者
    it.each([
        ['--motion-feedback-fade', MOTION.feedback.fadeMs],
        ['--motion-feedback-swap', MOTION.feedback.swapMs],
        ['--motion-scene-disc-change', MOTION.scene.discChangeMs],
        ['--motion-scene-dial-key', MOTION.scene.dialKeyMs],
        ['--motion-scene-dial-key-fade', MOTION.scene.dialKeyFadeMs],
        ['--motion-scene-dial-plate-fade', MOTION.scene.dialPlateFadeMs],
        ['--motion-scene-chrome-fade', MOTION.scene.chromeFadeMs],
        ['--motion-scene-scale-respread', MOTION.scene.scaleRespreadMs],
        ['--motion-scene-mini-return', MOTION.scene.miniReturnMs],
        ['--motion-scene-column-row-in', MOTION.scene.columnRowInMs],
        ['--motion-scene-grid-float', MOTION.scene.gridFloatMs],
        ['--motion-scene-column-collapse', MOTION.scene.columnCollapseMs],
        ['--motion-scene-list-veil', MOTION.scene.listVeilMs],
        ['--motion-scene-list-line-fan', MOTION.scene.listLineFanMs],
        ['--motion-scene-list-line-fan-delay', MOTION.scene.listLineFanDelayMs],
        ['--motion-scene-list-veil-out', MOTION.scene.listVeilOutMs],
        ['--motion-scene-list-line-fold', MOTION.scene.listLineFoldMs],
        ['--motion-scene-disc-rotation', MOTION.scene.discRotationMs],
        ['--motion-scene-tonearm', MOTION.scene.tonearmMs],
        ['--motion-scene-needle-drop', MOTION.scene.needleDropMs],
        ['--motion-scene-booklet-veil-in', MOTION.scene.bookletVeilInMs],
        ['--motion-scene-booklet-credit-in', MOTION.scene.bookletCreditInMs],
        ['--motion-scene-booklet-credit-delay', MOTION.scene.bookletCreditDelayMs],
        ['--motion-scene-booklet-credit-step', MOTION.scene.bookletCreditStepMs],
        ['--motion-scene-booklet-veil-out', MOTION.scene.bookletVeilOutMs],
        ['--motion-scene-booklet-credit-out', MOTION.scene.bookletCreditOutMs],
        ['--motion-scene-booklet-line-fan', MOTION.scene.bookletLineFanMs],
        ['--motion-scene-booklet-line-fan-delay', MOTION.scene.bookletLineFanDelayMs],
        ['--motion-scene-booklet-line-fold', MOTION.scene.bookletLineFoldMs],
        ['--motion-scene-booklet-plain-in', MOTION.scene.bookletPlainInMs],
        ['--motion-scene-booklet-plain-in-delay', MOTION.scene.bookletPlainInDelayMs],
        ['--motion-scene-booklet-plain-out', MOTION.scene.bookletPlainOutMs],
        ['--motion-scene-card-out', MOTION.scene.cardOutMs],
        ['--motion-scene-card-in', MOTION.scene.cardInMs],
        ['--motion-scene-card-in-delay', MOTION.scene.cardInDelayMs],
        ['--motion-scene-card-veil-in', MOTION.scene.cardVeilInMs],
        ['--motion-scene-tv-rise', MOTION.scene.tvRiseMs],
        ['--motion-scene-crt-on', MOTION.scene.crtOnMs],
        ['--motion-scene-crt-off', MOTION.scene.crtOffMs],
        ['--motion-scene-tv-drop', MOTION.scene.tvDropMs],
        ['--motion-scene-tv-antenna-out', MOTION.scene.tvAntennaOutMs],
        ['--motion-scene-tv-antenna-out-delay', MOTION.scene.tvAntennaOutDelayMs],
        ['--motion-scene-tv-antenna-in', MOTION.scene.tvAntennaInMs],
        ['--motion-scene-crt-on-delay', MOTION.scene.crtOnDelayMs],
        ['--motion-scene-crt-flash-out', MOTION.scene.crtFlashOutMs],
        ['--motion-scene-crt-flash-out-delay', MOTION.scene.crtFlashOutDelayMs],
        ['--motion-scene-crt-flash-in', MOTION.scene.crtFlashInMs],
        ['--motion-scene-tv-drop-delay', MOTION.scene.tvDropDelayMs],
        ['--motion-scene-tv-veil-in', MOTION.scene.tvVeilInMs],
        ['--motion-scene-tv-veil-out', MOTION.scene.tvVeilOutMs],
        ['--motion-scene-mv-deck-in', MOTION.scene.mvDeckInMs],
        ['--motion-scene-mv-deck-in-delay', MOTION.scene.mvDeckInDelayMs],
        ['--motion-scene-mv-deck-out', MOTION.scene.mvDeckOutMs],
        ['--motion-scene-mv-deck-out-delay', MOTION.scene.mvDeckOutDelayMs],
        ['--motion-scene-flag-fade', MOTION.scene.flagFadeMs],
        ['--motion-scene-preload-step', MOTION.scene.preloadStepMs],
        ['--motion-scene-preload-bar-delay', MOTION.scene.preloadBarDelayMs],
        ['--motion-scene-preload-bar-in', MOTION.scene.preloadBarInMs],
        ['--motion-loop-update-blink', MOTION.loop.updateBlinkMs],
        ['--motion-loop-eq-bar-1', MOTION.loop.eqBarMs[0]],
        ['--motion-loop-eq-bar-2', MOTION.loop.eqBarMs[1]],
        ['--motion-loop-eq-bar-3', MOTION.loop.eqBarMs[2]],
        ['--motion-loop-eq-bar-phase-1', MOTION.loop.eqBarPhaseMs[0]],
        ['--motion-loop-eq-bar-phase-2', MOTION.loop.eqBarPhaseMs[1]],
        ['--motion-loop-eq-bar-phase-3', MOTION.loop.eqBarPhaseMs[2]],
    ])('should define %s with the same duration as config/motion.ts', (name, ms) => {
        expect(token(name)).toBe(`${ms}ms`);
    });

    // T-121（D127）：LIST_FLOAT 嘅 token 拎走；設計稿第 23 版補四：T-139 弧線歌單冇框，框線時長拎走；T-138 歌書框線開收嘅 token 拎走
    it.each([
        '--motion-scene-list-row-float',
        '--motion-scene-list-frame-delay',
        '--motion-scene-list-ghost-out',
        '--motion-scene-list-frame',
        '--motion-scene-booklet-frame-out',
        '--motion-scene-booklet-frame-in',
    ])('should no longer define %s', (name) => {
        expect(token(name)).toBeUndefined();
    });

    // T-109：版本掣嘅橙黃（設計稿第 20 版 UPDATE_PILL.color）
    it('should define the amber of the update button from mockup version 20', () => {
        expect(token('--color-update')).toBe('#f09a00');
    });
});

/** `#rrggbb` → [r, g, b]（0–255） */
const rgbOf = (hex: string): number[] =>
    [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16));

/** WCAG 2.1 相對亮度 */
const luminance = (hex: string): number => {
    const [r = 0, g = 0, b = 0] = rgbOf(hex)
        .map((v) => v / 255)
        .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** WCAG 2.1 對比度 */
const contrast = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05);
};

const hexOf = (rgb: number[]) => `#${rgb.map((v) => v.toString(16).padStart(2, '0')).join('')}`;

/** 象牙底（StageGradient）喺舞台 (x, y)（0–1）嘅顏色：橢圓放射漸變，色標之間線性插值 */
const paperAt = (x: number, y: number): string => {
    const t = Math.min(
        1,
        Math.hypot((x - PAPER.at.x) / PAPER.size.x, (y - PAPER.at.y) / PAPER.size.y),
    );
    const next = PAPER.stops.findIndex(([, at]) => at >= t);
    const [toColour, toAt] = PAPER.stops[next] ?? PAPER.stops[0];
    const [fromColour, fromAt] = PAPER.stops[Math.max(0, next - 1)] ?? PAPER.stops[0];
    const k = toAt === fromAt ? 0 : (t - fromAt) / (toAt - fromAt);
    const [from, to] = [rgbOf(fromColour), rgbOf(toColour)];
    return hexOf(from.map((v, i) => Math.round(v + ((to[i] ?? v) - v) * k)));
};

const WCAG_AA = 4.5;
const GREY_INKS = ['--color-info-soft', '--color-info-faint', '--color-version'] as const;

/* T-144（CR-019 D172、D175；設計稿第 25 版 REAL_PAPER、REAL_INK）：象牙色底、灰字加深 */
describe('tokens.css ivory stage and grey text', () => {
    it('should make the stage ivory (the middle stop of the paper)', () => {
        expect(token('--color-stage')).toBe(PAPER.stops[1][0]);
    });

    it.each([
        ['--color-info-soft', '#55524c'],
        ['--color-info-faint', '#67635b'],
        ['--color-version', '#67635b'],
    ])(
        'should darken %s to %s (mockup version 25; faint grey darker still, D175 option A)',
        (name, colour) => {
            expect(token(name)).toBe(colour);
        },
    );

    it('should dim the ivory stage under 80 % black for the list and booklet', () => {
        const dimmed = hexOf(rgbOf(token('--color-stage') ?? '').map((v) => Math.round(v * 0.2)));
        expect(token('--color-stage-dimmed')).toBe(dimmed);
    });

    // 左上資訊同右上版本號：喺舞台色同頂兩個角嘅象牙底（漸變最暗嘅地方）都要過 WCAG AA
    it.each(GREY_INKS)('should keep %s at 4.5:1 or more on the ivory stage', (name) => {
        const ink = token(name) ?? '';
        for (const paper of [token('--color-stage') ?? '', paperAt(0, 0), paperAt(1, 0)]) {
            expect(contrast(ink, paper)).toBeGreaterThanOrEqual(WCAG_AA);
        }
    });

    // D175（用戶 2026-12-04 揀 A）：歌單底部都落到漸變最暗嘅色標，灰字喺嗰度都要過 WCAG AA（S-649）
    it.each(GREY_INKS)('should keep %s at 4.5:1 or more on the darkest paper stop', (name) => {
        const darkest = PAPER.stops[PAPER.stops.length - 1]?.[0] ?? '';
        expect(contrast(token(name) ?? '', darkest)).toBeGreaterThanOrEqual(WCAG_AA);
    });

    // D180：未有碟之前嘅著燈色都係預設綠色（同 DEFAULT_GLOW），唔再係近白
    it('should default the glow to the green of D180', () => {
        expect(token('--color-glow')).toBe('hsl(146 95% 52%)');
    });

    // D182：MV 背景清少少、見到唱片機輪廓（用戶 2026-12-04 揀 C：模糊 14 + 薄紗 0.6；原本 30 + 0.8）
    it('should soften the MV backdrop to the D182 blur and veil', () => {
        expect(PAPER.veilBlur).toBe(14);
        expect(PAPER.veil).toBe(0.6);
    });

    it('should blur the MV backdrop by the paper veil blur', () => {
        expect(token('--tv-veil-blur')).toBe(String(PAPER.veilBlur));
    });

    it('should veil the MV backdrop with the ivory gradient at the paper veil opacity', () => {
        const veil = (token('--tv-veil-paper') ?? '').replace(/\s+/g, ' ').replace(/\(\s/g, '(');
        const pct = (value: number) => `${Math.round(value * 100)}%`;
        const { at, size } = PAPER;
        expect(veil).toContain(
            `radial-gradient(${pct(size.x)} ${pct(size.y)} at ${pct(at.x)} ${pct(at.y)},`,
        );
        for (const [colour, offset] of PAPER.stops) {
            const [r, g, b] = rgbOf(colour);
            expect(veil).toContain(`rgb(${r} ${g} ${b} / ${pct(PAPER.veil)}) ${pct(offset)}`);
        }
    });

    it('should no longer define the white MV veil', () => {
        expect(token('--color-tv-veil')).toBeUndefined();
    });
});

/*
 * S-936、S-941（T-167c、T-167e review）：歌書弧線、弧線歌單、歌資訊卡、機蓋白字、MV 資訊同一條入場曲線
 *（設計稿 cubic-bezier(.2, .8, .3, 1)）：一個 token，元件 CSS 唔再寫死
 */
describe('tokens.css settle easing', () => {
    const SETTLE = 'cubic-bezier(0.2, 0.8, 0.3, 1)';
    const cssFiles = (dir: string): string[] =>
        readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
            const path = join(dir, entry.name);
            if (entry.isDirectory()) return cssFiles(path);
            return entry.name.endsWith('.css') ? [path] : [];
        });

    it('should keep the settle curve in one token', () => {
        expect(token('--ease-settle')).toBe(SETTLE);
    });

    it('should not write the settle curve in any other stylesheet', () => {
        const src = fileURLToPath(new URL('..', import.meta.url));
        const others = cssFiles(src).filter(
            (path) => !path.endsWith('tokens.css') && readFileSync(path, 'utf8').includes(SETTLE),
        );
        expect(others).toEqual([]);
    });
});
