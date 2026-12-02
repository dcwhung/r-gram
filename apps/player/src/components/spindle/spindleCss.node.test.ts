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
    it('should hide the look of a concealed clamp but keep its hit circle', () => {
        const rule = declarationsOf(".spindle[data-concealed='true'] > :not([data-part='hit'])");
        expect(rule).toContain('visibility: hidden');
        expect(rule).not.toMatch(/opacity|display/);
    });
});
