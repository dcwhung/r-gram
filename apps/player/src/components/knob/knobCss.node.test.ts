// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./knob.css', import.meta.url)), 'utf8');
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** 呢個 selector 第一條規則嘅宣告 */
const declarationsOf = (css: string, selector: string): string => {
    const at = css.indexOf(`${selector} {`);
    if (at < 0) return '';
    return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).trim();
};

/* CR-012 D131：擰緊指針即時跟手指（冇過場）；鬆手吸附同 Esc 滑返有過場；減少動態效果全部即時 */
describe('knob.css', () => {
    it('should move the pointer with a transition only when motion is welcome', () => {
        const motionAt = CSS.indexOf(MOTION_QUERY);
        expect(motionAt).toBeGreaterThanOrEqual(0);
        expect(declarationsOf(CSS.slice(0, motionAt), '.knob-move')).toBe('');
        expect(declarationsOf(CSS.slice(motionAt), '.knob-move')).toContain('transition');
    });

    it('should follow the finger without a transition while turning', () => {
        const motion = CSS.slice(CSS.indexOf(MOTION_QUERY));
        expect(declarationsOf(motion, '.knob-move--live')).toContain('transition: none');
    });

    it('should not keep the jump of the looping knob', () => {
        expect(CSS).not.toContain('knob-move--jump');
    });
});
