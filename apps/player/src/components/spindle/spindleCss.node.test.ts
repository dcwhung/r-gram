// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./spindle.css', import.meta.url)), 'utf8');

/** 呢個 selector（完全一樣）嘅規則嘅宣告；冇 = '' */
const declarationsOf = (selector: string): string => {
    const at = CSS.indexOf(`${selector} {`);
    if (at < 0) return '';
    return CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at)).trim();
};

describe('spindle.css', () => {
    /*
     * S-298（T-118）：碟滑緊時真嘅唱片夾收埋個樣（轉盤層有一份喺全部碟下面），感應圓（掣、focus）照留。
     * 用 visibility，唔用 opacity（唔開透明圖層）、唔用 display（focus 會冇咗）
     */
    it('should hide the look of a concealed clamp but keep its hit circle and focus ring', () => {
        const rule = declarationsOf(
            ".spindle[data-concealed='true'] > :not([data-part='hit'], [data-part='focus-ring'])",
        );
        expect(rule).toContain('visibility: hidden');
        expect(rule).not.toMatch(/opacity|display/);
    });

    /*
     * S-295（T-118）：碟滑緊時，唱片壓碟嘅虛線 focus 框都唔可以畫喺郁緊嘅碟上面：收埋（focus 照留），
     * 碟停定就出返。T-119：字母盤開住、碟冇郁（壓碟喺碟下面）時 focus 框照畫
     */
    it('should not draw the focus frame over the sliding discs', () => {
        const shown = declarationsOf(".spindle:focus-visible [data-part='focus-ring']");
        const sliding = declarationsOf(
            ".spindle[data-sliding='true']:focus-visible [data-part='focus-ring']",
        );
        expect(shown).toContain('stroke-dasharray');
        expect(sliding).toContain('stroke: none');
        expect(CSS.indexOf(sliding)).toBeGreaterThan(CSS.indexOf(shown));
        expect(CSS).not.toContain(".spindle[data-concealed='true']:focus-visible");
    });

    /*
     * T-119（D125；設計稿 clampfade）：字母盤開住時壓碟淡出（感應圓同 focus 框唔淡），碟疊下面嗰份一樣；
     * 淡出淡入用 chromeFade token，減少動態效果時即時
     */
    it('should fade the look of the weight but not its hit circle while the dial is open', () => {
        expect(
            declarationsOf(
                ".spindle[data-faded='true'] > :not([data-part='hit'], [data-part='focus-ring'])",
            ),
        ).toBe('opacity: 0;');
        expect(declarationsOf(".spindle-under[data-faded='true']")).toBe('opacity: 0;');
    });

    // B-026：focus 圈 2px（螢幕像素，配 non-scaling-stroke），唔再係 3 個舞台單位（390pt 上約 1px）
    it('should draw a 2px focus ring', () => {
        const rule = declarationsOf(".spindle:focus-visible [data-part='focus-ring']");
        expect(rule).toContain('stroke-width: 2px;');
        expect(rule).toContain('stroke: var(--color-paper);');
        expect(CSS).not.toContain(":focus-visible [data-part='hit']");
    });

    it('should fade with the chrome fade token only when motion is welcome', () => {
        const motion = /@media \(prefers-reduced-motion: no-preference\) \{([\s\S]*?)\n\}/.exec(
            CSS,
        )?.[1];
        expect(motion).toContain(".spindle > :not([data-part='hit'], [data-part='focus-ring'])");
        expect(motion).toContain('.spindle-under');
        expect(motion).toContain('transition: opacity var(--motion-scene-chrome-fade) ease;');
    });
});
