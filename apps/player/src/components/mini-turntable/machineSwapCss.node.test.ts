// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./machineSwap.css', import.meta.url)), 'utf8');

const MOTION_QUERY = /@media \(prefers-reduced-motion: no-preference\) \{\n([\s\S]*?)\n\}/;
/** 只喺「冇要求減少動態」時先生效嘅規則 */
const MOTION_RULES = MOTION_QUERY.exec(CSS)?.[1] ?? '';
const OTHER_RULES = CSS.replace(MOTION_QUERY, '');

/** `selector { … }` 入面嘅宣告，空白摺成一格（Prettier 會斷長行；冇呢條規則就係空字串） */
const declarations = (css: string, selector: string): string => {
    const start = css.indexOf(`${selector} {`);
    if (start < 0) return '';
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return body.replace(/\s+/g, ' ').trim();
};

/** 每個 @keyframes 入面改到嘅屬性 */
const keyframeProperties = (): string[] =>
    [...CSS.matchAll(/@keyframes [\w-]+ \{([\s\S]*?)\n\}/g)].flatMap(([, body = '']) =>
        [...body.matchAll(/([a-z-]+)\s*:/g)].map(([, name = '']) => name),
    );

/*
 * T-127（D142；設計稿第 22 版補一嘅 machineShrink、heldAway 同返去嘅 transition）：
 * 去 = 替身沿 (.7, 0, .7, .3) 縮細；返 = 倒轉嘅 (.3, .7, .3, 1) 放大（㩒細唱片機 = 真嘅唱片機，
 * 字母盤開住轉返 = 替身）；手上隻碟 (.4, 0, .7, 1) 滑走淡出；全部 miniReturnMs。只郁 transform、opacity；
 * 減少動態效果冇動畫
 */
describe('machineSwap.css', () => {
    it('should shrink the stand-in machine with the mockup curve over miniReturnMs', () => {
        expect(declarations(MOTION_RULES, ".machine-ghost[data-direction='shrinking']")).toBe(
            'animation: machine-shrink var(--motion-scene-mini-return) cubic-bezier(0.7, 0, 0.7, 0.3) both;',
        );
    });

    it('should grow the stand-in or the real machine back with the reversed curve', () => {
        const selector =
            ".machine-ghost[data-direction='growing'],\n    .machine[data-growing='true']";
        expect(declarations(MOTION_RULES, selector)).toBe(
            'animation: machine-grow var(--motion-scene-mini-return) cubic-bezier(0.3, 0.7, 0.3, 1) both;',
        );
    });

    it('should slide the held disc away with the mockup curve', () => {
        expect(declarations(MOTION_RULES, '.held-ghost')).toBe(
            'animation: held-away var(--motion-scene-mini-return) cubic-bezier(0.4, 0, 0.7, 1) both;',
        );
    });

    it('should only animate transform and opacity', () => {
        expect(keyframeProperties().length).toBeGreaterThan(0);
        expect(new Set(keyframeProperties())).toEqual(new Set(['transform', 'opacity']));
    });

    // 㩒細唱片機返去（設計稿 data-returning="prep"）：放大緊嘅唱片機入面嘅碟即時到位，唔滑
    it('should not slide the discs while the real machine grows back', () => {
        const selector =
            ".machine[data-growing='true'] .stack-disc,\n.machine[data-growing='true'] .stack-veil";
        expect(declarations(OTHER_RULES, selector)).toBe('transition: none;');
    });

    it('should not animate outside the no-preference query', () => {
        expect(MOTION_RULES).not.toBe('');
        expect(OTHER_RULES).not.toMatch(/animation(-[a-z-]+)?\s*:/);
    });
});
