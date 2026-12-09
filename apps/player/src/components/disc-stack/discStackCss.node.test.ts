// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./discStack.css', import.meta.url)), 'utf8');
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** 呢個 selector（或者以佢開頭嘅一組 selector）第一條規則嘅宣告 */
const declarationsOf = (css: string, selector: string): string => {
    const at = css.indexOf(selector);
    if (at < 0) return '';
    return css.slice(css.indexOf('{', at) + 1, css.indexOf('}', at)).trim();
};

/*
 * W-081（設計稿第 22 版補三 template.html:161）：擰緊旋鈕時碟疊同白紗冇過場（直接跟手指）；
 * 鬆手（data-live 冇咗）照用 discChange 沿弧線吸附。減少動態效果本身冇過場
 */
describe('discStack.css', () => {
    it('should keep the slide along the arc when motion is welcome', () => {
        const motion = CSS.slice(CSS.indexOf(MOTION_QUERY));
        expect(declarationsOf(motion, '.stack-disc {')).toContain('--motion-scene-disc-change');
    });

    it('should drop the transitions of the discs and their veils while the knob turns', () => {
        const motion = CSS.slice(CSS.indexOf(MOTION_QUERY));
        const live = ".stack-disc[data-live='true']";
        expect(motion).toContain(`${live},\n    ${live} .stack-veil {`);
        expect(declarationsOf(motion, `${live},`)).toBe('transition: none;');
    });

    // B-110 ①（S-320）：即時到位（例如成部唱片機由細唱片機放大返嚟）由 DiscStack 出 data-instant，規則喺呢度
    it('should drop the transitions of the discs and their veils when told to land at once', () => {
        const instant = ".stack-disc[data-instant='true']";
        expect(CSS).toContain(`${instant},\n${instant} .stack-veil {`);
        expect(declarationsOf(CSS, `${instant},`)).toBe('transition: none;');
    });
});
