// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./infoBlock.css', import.meta.url)), 'utf8');
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** `@media (prefers-reduced-motion: no-preference) { … }` 入面嘅內容（冇就空字串） */
const motionBlock = (): string => {
    const at = CSS.indexOf(MOTION_QUERY);
    if (at < 0) return '';
    const open = CSS.indexOf('{', at);
    let depth = 0;
    for (let index = open; index < CSS.length; index += 1) {
        if (CSS[index] === '{') depth += 1;
        if (CSS[index] === '}') depth -= 1;
        if (depth === 0) return CSS.slice(open + 1, index);
    }
    return '';
};

/* D129（設計稿第 21 版 eqBounce）：音量條假跳動，純 CSS；減少動態效果 = 靜止喺設計稿嘅高度 */
describe('infoBlock.css equalizer', () => {
    it('should only bounce the bars when motion is welcome', () => {
        const block = motionBlock();
        expect(block).toContain('.eq-on .eq-bar');
        expect(CSS.replace(block, '')).not.toMatch(/animation\s*:/);
    });

    it('should scale each bar from its foot with the loop tokens', () => {
        const block = motionBlock();
        expect(block).toContain('transform-origin: 50% 100%');
        expect(block).toContain('var(--motion-loop-eq-bar-1)');
        expect(block).toContain('var(--motion-loop-eq-bar-phase-3)');
        expect(CSS).toMatch(/@keyframes eq-bounce/);
    });
});
