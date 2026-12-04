// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./tonearm.css', import.meta.url)), 'utf8');

/** 某個 selector（成個 selector 清單入面有佢）嘅 transition（冇空白） */
const transitionOf = (selector: string): string | undefined => {
    const rules = CSS.matchAll(/([^{}]+)\{([^{}]*)\}/g);
    for (const [, selectors = '', body = ''] of rules) {
        const list = selectors.split(',').map((item) => item.trim());
        const transition = /transition:([^;]+);/.exec(body)?.[1];
        if (list.includes(selector) && transition) return transition.replace(/\s+/g, '');
    }
    return undefined;
};

const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** `@media (prefers-reduced-motion: no-preference) { … }` 成段（數括號） */
const motionBlock = (): string => {
    const start = CSS.indexOf(MOTION_QUERY);
    let depth = 0;
    for (let at = CSS.indexOf('{', start); at < CSS.length; at += 1) {
        if (CSS[at] === '{') depth += 1;
        if (CSS[at] === '}') depth -= 1;
        if (depth === 0) return CSS.slice(start, at + 1);
    }
    return '';
};

/*
 * S-651（CR-019）：落影喺唱臂轉動組入面轉返 −角度再移位。兩層轉動要同唱臂用同一個過場（時長同 easing），
 * 轉動途中先會互相抵銷，影一直喺畫面左下
 */
describe('tonearm.css shadow turn', () => {
    it('should turn the shadow counter-rotation with the same transition as the arm', () => {
        const arm = transitionOf('.tonearm-arm');
        expect(arm).toBe('transformvar(--motion-scene-tonearm)cubic-bezier(0.4,0,0.2,1)');
        expect(transitionOf('.tonearm-shadow-turn')).toBe(arm);
    });

    it('should move the shadow offset with the needle drop', () => {
        expect(transitionOf('.tonearm-shadow')).toBe(transitionOf('.tonearm-lift'));
    });

    it('should drop every transition when the arm moves out of sight', () => {
        expect(transitionOf(".tonearm-arm[data-instant='true'] .tonearm-shadow-turn")).toBe('none');
        expect(transitionOf(".tonearm-arm[data-instant='true'] .tonearm-shadow")).toBe('none');
    });

    // 減少動態效果：會郁嘅過場只喺 no-preference 入面；外面淨係 `transition: none`
    it('should only animate when the user has not asked for reduced motion', () => {
        const outside = CSS.replace(motionBlock(), '');
        expect(motionBlock()).toContain('.tonearm-shadow-turn');
        expect(outside.match(/transition:(?!\s*none)[^;]+;/g) ?? []).toEqual([]);
    });
});
