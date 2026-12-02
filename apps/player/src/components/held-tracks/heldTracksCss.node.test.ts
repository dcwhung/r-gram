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

    /* B-086 ①：行唔係掣，冇自己嘅 focus 樣式 */
    it('should have no focus style for rows', () => {
        expect(CSS).not.toContain('held-button');
    });
});
