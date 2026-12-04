// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');
const TV_CSS = read('./tv.css');
const TOKENS = read('../../styles/tokens.css');

/* S-261：電視嘅顏色係 token（tokens.css），tv.css 唔寫死顏色 */
describe('tv.css colours', () => {
    it('should not write colours into tv.css', () => {
        const withoutComments = TV_CSS.replace(/\/\*[\s\S]*?\*\//g, '');
        expect(withoutComments.match(/#[0-9a-f]{3,8}\b|rgba?\(/gi) ?? []).toEqual([]);
    });

    it('should define every colour token tv.css uses', () => {
        const used = new Set(TV_CSS.match(/--color-[\w-]+/g) ?? []);
        const missing = [...used].filter((name) => !new RegExp(`${name}:`).test(TOKENS));
        expect(used.size).toBeGreaterThan(0);
        expect(missing).toEqual([]);
    });
});

/** `.tv-veil { … }` 嘅內容（冇空白） */
const veilRule = () => (/^\.tv-veil\s*\{([^}]*)\}/m.exec(TV_CSS)?.[1] ?? '').replace(/\s+/g, '');

/* T-142（CR-019；設計稿第 25 版 fBackdropR、gStage veil）：MV 背景模糊 30 + 象牙色薄紗 0.8 */
describe('tv.css backdrop veil', () => {
    it('should lay the ivory paper veil over the blurred turntable', () => {
        expect(veilRule()).toContain('background:var(--tv-veil-paper);');
        expect(TOKENS).toMatch(/--tv-veil-paper:/);
    });

    it('should blur by the paper veil blur token, in stage units', () => {
        const blur = 'blur(calc(var(--u)*var(--tv-veil-blur)))';
        expect(veilRule()).toContain(`-webkit-backdrop-filter:${blur};`);
        expect(veilRule()).toContain(`backdrop-filter:${blur};`);
    });
});

/** `selector { … }` 嘅內容（冇空白） */
const ruleOf = (selector: string) => {
    const at = TV_CSS.indexOf(`\n${selector} {`);
    if (at < 0) return '';
    return TV_CSS.slice(at, TV_CSS.indexOf('}', at)).replace(/\s+/g, '');
};

/* T-146（CR-019 D169）：玻璃用 SVG clipPath（Safari 唔支援 CSS clip-path: path()，R-043） */
describe('tv.css realistic skin', () => {
    it('should not clip anything with CSS clip-path', () => {
        expect(TV_CSS).not.toMatch(/clip-path\s*:/);
    });

    it('should let taps through the glass layer above the video', () => {
        expect(ruleOf('.tv-svg--over')).toContain('pointer-events:none;');
    });

    it('should draw the scanlines from the skin pitch and paint the engraving white', () => {
        expect(ruleOf('.tv-crt::after')).toContain('var(--tv-scan-pitch)');
        expect(ruleOf('.tv-crt::after')).toContain('var(--tv-scan-line)');
        expect(ruleOf('.tv-emboss text')).toContain('fill:var(--color-tv-emboss);');
    });
});
