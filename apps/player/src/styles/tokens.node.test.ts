// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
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

    // config/motion.ts 同 tokens.css 係同一組時長嘅兩份：JS 用前者，CSS 用後者
    it.each([
        ['--motion-feedback-toggle', MOTION.feedback.toggleMs],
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
        ['--motion-scene-column-collapse', MOTION.scene.columnCollapseMs],
        ['--motion-scene-list-veil', MOTION.scene.listVeilMs],
        ['--motion-scene-list-line-fan', MOTION.scene.listLineFanMs],
        ['--motion-scene-list-line-fan-delay', MOTION.scene.listLineFanDelayMs],
        ['--motion-scene-disc-rotation', MOTION.scene.discRotationMs],
        ['--motion-scene-tonearm', MOTION.scene.tonearmMs],
        ['--motion-scene-needle-drop', MOTION.scene.needleDropMs],
        ['--motion-scene-booklet-open', MOTION.scene.bookletOpenMs],
        ['--motion-scene-booklet-close', MOTION.scene.bookletCloseMs],
        ['--motion-scene-booklet-veil-in', MOTION.scene.bookletVeilInMs],
        ['--motion-scene-booklet-frame-out', MOTION.scene.bookletFrameOutMs],
        ['--motion-scene-booklet-credit-in', MOTION.scene.bookletCreditInMs],
        ['--motion-scene-booklet-credit-delay', MOTION.scene.bookletCreditDelayMs],
        ['--motion-scene-booklet-credit-step', MOTION.scene.bookletCreditStepMs],
        ['--motion-scene-booklet-veil-out', MOTION.scene.bookletVeilOutMs],
        ['--motion-scene-booklet-frame-in', MOTION.scene.bookletFrameInMs],
        ['--motion-scene-booklet-credit-out', MOTION.scene.bookletCreditOutMs],
        ['--motion-scene-booklet-line-fan', MOTION.scene.bookletLineFanMs],
        ['--motion-scene-booklet-line-fan-delay', MOTION.scene.bookletLineFanDelayMs],
        ['--motion-scene-booklet-line-fold', MOTION.scene.bookletLineFoldMs],
        ['--motion-scene-booklet-plain-in', MOTION.scene.bookletPlainInMs],
        ['--motion-scene-booklet-plain-in-delay', MOTION.scene.bookletPlainInDelayMs],
        ['--motion-scene-booklet-plain-out', MOTION.scene.bookletPlainOutMs],
        ['--motion-scene-lyric-advance', MOTION.scene.lyricAdvanceMs],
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

    // T-121（D127）：LIST_FLOAT 嘅 token 拎走；T-139（設計稿第 23 版補四）：弧線歌單冇框，框線時長拎走
    it.each([
        '--motion-scene-list-row-float',
        '--motion-scene-list-frame-delay',
        '--motion-scene-list-ghost-out',
        '--motion-scene-list-frame',
    ])('should no longer define %s', (name) => {
        expect(token(name)).toBeUndefined();
    });

    // T-109：版本掣嘅橙黃（設計稿第 20 版 UPDATE_PILL.color）
    it('should define the amber of the update button from mockup version 20', () => {
        expect(token('--color-update')).toBe('#f09a00');
    });
});
