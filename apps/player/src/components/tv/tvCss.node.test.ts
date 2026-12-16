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

/* T-144（CR-019；設計稿第 25 版 fBackdropR、gStage veil）：MV 背景模糊 30 + 象牙色薄紗 0.8 */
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

    /*
     * B-096 ①（S-269）：闊畫面（電腦直向）開 MV，舞台兩邊都要模糊同薄紗，唔可以喺舞台邊留接縫。
     * 外框（`.stage-frame`）左右剪齊舞台，所以模糊層用 fixed 蓋成個視窗（上下同樣伸到螢幕邊，取代 --stage-bleed-inset）
     */
    it('should cover the whole viewport, the sides beside a narrow stage included', () => {
        expect(veilRule()).toContain('position:fixed;');
        expect(veilRule()).toContain('inset:0;');
        expect(veilRule()).not.toContain('--stage-bleed-inset');
    });
});

/** `selector { … }` 嘅內容（冇空白） */
const ruleOf = (selector: string) => {
    const at = TV_CSS.indexOf(`\n${selector} {`);
    if (at < 0) return '';
    return TV_CSS.slice(at, TV_CSS.indexOf('}', at)).replace(/\s+/g, '');
};

/* T-148（CR-019 D174）：玻璃用 SVG clipPath（Safari 唔支援 CSS clip-path: path()，R-044） */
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

/** 全部 `:focus-visible` 規則：[selector, 內容（冇空白）] */
const focusRules = () =>
    [...TV_CSS.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .map(([, selector = '', body = '']) => [selector.trim(), body.replace(/\s+/g, '')] as const)
        .filter(([selector]) => selector.includes(':focus-visible'));

/*
 * 電視掣同旋鈕嘅 focus 框（用戶回報：滑鼠／手指㩒完出現瀏覽器預設嘅藍色長方框）：同金屬掣一樣，
 * 冇 outline；鍵盤 focus（:focus-visible）喺感應範圍畫 SVG 虛線圈（SVG outline 喺 Safari 唔可靠）
 */
describe('tv.css focus ring', () => {
    it.each(['.tv', '.tv-button', '.tv-knob'])(
        'should never draw the browser outline on %s',
        (selector) => {
            expect(ruleOf(selector)).toContain('outline:none;');
        },
    );

    it('should not draw any outline for keyboard focus either', () => {
        expect(focusRules().filter(([, body]) => /outline(-offset)?:(?!none)/.test(body))).toEqual(
            [],
        );
    });

    it.each([
        ['.tv-button', 'var(--color-ink)'],
        ['.tv-knob', 'var(--color-paper)'],
    ])('should ring the hit area of %s with an SVG stroke for keyboard focus', (part, colour) => {
        const ring = focusRules().find(
            ([selector]) => selector === `${part}:focus-visible [data-focus-ring]`,
        );
        expect(ring?.[1]).toContain(`stroke:${colour};`);
        expect(ring?.[1]).toContain('stroke-dasharray:');
    });
});

/** prefers-reduced-motion: no-preference 嗰段（有動畫先有） */
const motionBlock = () => {
    const at = TV_CSS.indexOf('@media (prefers-reduced-motion: no-preference)');
    return at < 0 ? '' : TV_CSS.slice(at, TV_CSS.indexOf('\n}\n', at));
};

/** motionBlock 入面 selector 包含 `part` 嘅規則：[selector, 內容（冇空白）] */
const motionRules = (part: string) =>
    [...motionBlock().matchAll(/([^{}]+)\{([^{}]*)\}/g)]
        .map(([, selector = '', body = '']) => [selector.trim(), body.replace(/\s+/g, '')] as const)
        .filter(([selector]) => selector.includes(part));

/*
 * U-34 S8（效能報告 T-150 §2.2）：電視喺起點（第 0 格）等兩格先升；等嘅時候用同一套動畫、暫停住，
 * 所以天線、開機同機身同一下開始；機身升起同收埋期間有自己嘅合成層。
 * U-34 重驗（㩒觀看 MV 之後半秒冇反應）：第一格（tv--veil）唔畫機身，模糊層即刻開始淡入，等機身期間都唔停
 */
describe('tv.css rise start', () => {
    it('should not draw the set while only the veil is up', () => {
        expect(ruleOf('.tv--veil .tv-motion')).toContain('display:none;');
    });

    it.each(['.tv--veil', '.tv--waiting', '.tv--open'])(
        'should fade the veil in without holding it while %s',
        (stage) => {
            const bodies = motionRules(`${stage} .tv-veil`).map(([, body]) => body);
            expect(bodies.some((body) => body.includes('animation:tv-fade-in'))).toBe(true);
            expect(bodies.some((body) => body.includes('animation-play-state:paused;'))).toBe(
                false,
            );
        },
    );

    it.each(['.tv-motion', '.tv-antenna', '.tv-crt', '.tv-crt-flash'])(
        'should hold %s at its first frame while waiting',
        (part) => {
            const bodies = motionRules(`.tv--waiting ${part}`).map(([, body]) => body);
            expect(bodies.some((body) => body.includes('animation:'))).toBe(true);
            expect(bodies.some((body) => body.includes('animation-play-state:paused;'))).toBe(true);
        },
    );

    it('should keep the rising set on its own layer until it has risen, and while dropping', () => {
        const layered = motionRules('.tv-motion')
            .filter(([, body]) => body.includes('will-change:transform;'))
            .map(([selector]) => selector)
            .join(' ');
        expect(layered).toContain('.tv--waiting .tv-motion');
        expect(layered).toContain('.tv--open:not(.tv--risen) .tv-motion');
        expect(layered).toContain('.tv--closing .tv-motion');
    });

    it('should not move or hold anything when motion is reduced', () => {
        const outside = TV_CSS.replace(motionBlock(), '').replace(/\/\*[\s\S]*?\*\//g, '');
        expect(outside).not.toMatch(/will-change|animation-play-state|tv--waiting/);
    });
});
