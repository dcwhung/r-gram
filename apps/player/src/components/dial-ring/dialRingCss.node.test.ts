// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./dialRing.css', import.meta.url)), 'utf8');
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** 呢個 selector 第一條規則嘅宣告 */
const declarationsOf = (css: string, selector: string): string => {
    const at = css.indexOf(`${selector} {`);
    if (at < 0) return '';
    return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).trim();
};

/* CR-013 D141（設計稿第 22 版補一）：格數變（收藏第一首／全部取消）字母用 scaleRespread 轉去新位置，唔逐個遲 */
describe('dialRing.css', () => {
    it('should move the letters over the re-spread time, all together, only when motion is welcome', () => {
        const motionAt = CSS.indexOf(MOTION_QUERY);
        const selector = ".dial-ring[data-respread='true'] .dial-key";
        expect(declarationsOf(CSS.slice(0, motionAt), selector)).toBe('');
        const rule = declarationsOf(CSS.slice(motionAt), selector);
        expect(rule).toContain('--motion-scene-scale-respread');
        expect(rule).toContain('transition-delay: 0ms');
    });
});
