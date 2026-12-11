// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./heldTracks.css', import.meta.url)), 'utf8');

/** 包含呢個 selector 嘅規則嘅宣告（selector 可以同其他 selector 一齊寫） */
const declarationsOf = (selector: string): string => {
    const at = CSS.indexOf(selector);
    if (at < 0) return '';
    return CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at)).trim();
};

describe('heldTracks.css', () => {
    /* S-179：欄本身（長歌單）攞到鍵盤 focus：喺欄外圍畫虛線框 */
    it('should draw a dashed frame around the focused column', () => {
        const column = declarationsOf(".held-list:focus-visible ~ [data-part='held-frame']");
        expect(column).toContain('stroke-dasharray');
    });

    /*
     * T-118：iPhone（WebKit）畫半透明嘅 <text> 時先剪到字嘅框，而個框係按第一個字體（'RB Slab Light'，
     * 只有 Latin 字）嘅高度計；中文字由後備字體畫、高過個框，字頂就被剪走。歌名嘅淡色改用 fill-opacity
     *（只係顏色，冇透明圖層，冇剪），睇落一樣
     */
    it.each(['.held-title {', '.held-row--off .held-title {', '.held-empty {'])(
        'should tint %s with fill-opacity, never opacity',
        (selector) => {
            const rule = declarationsOf(selector);
            expect(rule).not.toBe('');
            expect(rule).not.toMatch(/(^|[\s;])opacity\s*:/);
        },
    );

    it('should keep the mockup tints of the titles', () => {
        expect(declarationsOf('.held-title {')).toContain('fill-opacity: 0.9');
        expect(declarationsOf('.held-row--off .held-title {')).toContain('fill-opacity: 0.32');
    });

    /*
     * D179（設計稿第 25 版）：白邊喺歌名 <text> 上面，設計稿嘅 opacity 連白邊一齊淡（0.9；未有音檔 0.32）。
     * 我哋用 fill-opacity（T-118），所以白邊要用同一個值嘅 stroke-opacity
     */
    it('should tint the title halo with the same opacity as the title', () => {
        expect(declarationsOf('.held-title {')).toContain('stroke-opacity: 0.9');
        expect(declarationsOf('.held-row--off .held-title {')).toContain('stroke-opacity: 0.32');
    });

    /* D127（設計稿第 21 版 panelCollapse）：收起用 columnCollapseMs；減少動態效果冇（即刻開弧線歌單） */
    it('should fold the column with the collapse token only when motion is welcome', () => {
        const at = CSS.indexOf('.held-collapse {');
        expect(at).toBeGreaterThan(CSS.indexOf('@media (prefers-reduced-motion: no-preference)'));
        expect(declarationsOf('.held-collapse {')).toContain('var(--motion-scene-column-collapse)');
        expect(CSS).toMatch(/@keyframes held-collapse[^}]*scaleY\(0\.08\)/);
    });

    /* B-086 ①：行唔係掣，冇自己嘅 focus 樣式 */
    it('should have no focus style for rows', () => {
        expect(CSS).not.toContain('held-button');
    });

    /*
     * U-37（2026-12-09）：飄落播完之後唔可以保留動畫效果（fill-mode both／forwards），
     * 否則 iPhone（WebKit）一直將每行當獨立圖層，喺轉緊嘅碟上面見到行範圍右邊嘅直線
     */
    it('should keep no row animation effect after the row lands', () => {
        const rule = declarationsOf('.held-row-in {');
        expect(rule).toContain('backwards');
        expect(rule).not.toMatch(/\b(both|forwards)\b/);
    });

    /*
     * B-154（Duo 設計稿 col-float、colFloatIn）：分欄歌單欄轉位 = 每欄由右上（同逐行飄落一樣嘅起點）淡入飄去新位，
     * gridFloatMs、cubic-bezier(.22, .75, .25, 1)，一欄遲 --col-delay；減少動態效果即跳；播完唔保留效果（U-37）
     */
    it('should float a moved grid column in with the grid float token only when motion is welcome', () => {
        const at = CSS.indexOf('.grid-col-float {');
        expect(at).toBeGreaterThan(CSS.indexOf('@media (prefers-reduced-motion: no-preference)'));
        expect(at).toBeLessThan(CSS.indexOf('@media (prefers-reduced-motion: reduce)'));
        const rule = declarationsOf('.grid-col-float {');
        expect(rule).toContain('held-row-in var(--motion-scene-grid-float)');
        expect(rule).toContain('cubic-bezier(0.22, 0.75, 0.25, 1)');
        expect(rule).toContain('var(--col-delay)');
        expect(rule).toContain('backwards');
        expect(rule).not.toMatch(/\b(both|forwards)\b/);
    });
});
