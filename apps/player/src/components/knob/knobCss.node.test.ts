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

    /* CR-013 D141：刻度重新分佈（收藏第一首／全部取消）用 scaleRespread；減少動態效果即時 */
    it('should re-spread the ticks and the pointer over the re-spread time only when motion is welcome', () => {
        const motionAt = CSS.indexOf(MOTION_QUERY);
        const before = CSS.slice(0, motionAt);
        const motion = CSS.slice(motionAt);
        expect(declarationsOf(before, '.scale-tick')).not.toContain('transition');
        expect(declarationsOf(motion, '.scale-tick')).toContain('--motion-scene-scale-respread');
        expect(declarationsOf(motion, '.knob-move--respread')).toContain(
            '--motion-scene-scale-respread',
        );
    });

    it('should hide the heart when there is no Favourites disc', () => {
        expect(declarationsOf(CSS, ".fav-heart[data-shown='false']")).toContain('opacity: 0');
        expect(declarationsOf(CSS, ".scale-tick[data-shown='false']")).toContain('opacity: 0');
    });
});
