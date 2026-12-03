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
        const selector = ".dial-ring[data-open='true'][data-respread='true'] .dial-key";
        expect(declarationsOf(CSS.slice(0, motionAt), selector)).toBe('');
        const rule = declarationsOf(CSS.slice(motionAt), selector);
        expect(rule).toContain('--motion-scene-scale-respread');
        expect(rule).toContain('transition-delay: 0ms');
    });

    /*
     * T-132（用戶 2026-12-03 揀方案 1；設計稿第 22 版補四）：收返時字母同底盤一齊淡走（dialPlateFade，唔逐個遲、
     * 唔向內縮）；淡走完位置先即刻（0 秒）跳返起點，等下次打開照彈出。打開不變；減少動態效果冇過場
     */
    it('should fade the letters out with the plate on close, then jump them home', () => {
        const motionAt = CSS.indexOf(MOTION_QUERY);
        const selector = ".dial-ring[data-open='false'] .dial-key";
        expect(declarationsOf(CSS.slice(0, motionAt), selector)).toBe('');
        const rule = declarationsOf(CSS.slice(motionAt), selector);
        expect(rule).toContain('opacity var(--motion-scene-dial-plate-fade) ease');
        expect(rule).toContain('transform 0s linear var(--motion-scene-dial-plate-fade)');
        expect(rule).not.toContain('--motion-scene-dial-key');
    });

    /*
     * S-328：收返嗰陣如果啱啱重新分佈緊（♥ 變咗 0.4 秒內），收返嘅規則都要贏：重新分佈只限開住，
     * 否則字母又會向內縮（同補四相反）
     */
    it('should re-spread only while open, so that closing always fades the letters in place', () => {
        const respreadRules = CSS.split('}')
            .map((rule) => rule.slice(0, rule.indexOf('{')).trim())
            .filter((selector) => selector.includes("[data-respread='true']"));
        expect(respreadRules.length).toBeGreaterThan(0);
        respreadRules.forEach((selector) => expect(selector).toContain("[data-open='true']"));
    });
});
