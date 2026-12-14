// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./metalButton.css', import.meta.url)), 'utf8');

/** 呢個 selector（完全一樣）嘅規則嘅宣告；冇 = '' */
const declarationsOf = (selector: string): string => {
    const at = CSS.indexOf(`${selector} {`);
    if (at < 0) return '';
    return CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at)).trim();
};

describe('metalButton.css', () => {
    // B-026：focus 圈畫喺掣上面嗰個圈，2px（螢幕像素，配 non-scaling-stroke）；唔再畫喺感應圓（被掣遮一半）
    it('should draw a 2px focus ring on the ring above the button', () => {
        const rule = declarationsOf(".metal-button:focus-visible [data-part='focus-ring']");
        expect(rule).toContain('stroke: var(--color-ink);');
        expect(rule).toContain('stroke-width: 2px;');
        expect(CSS).not.toContain(":focus-visible [data-part='hit']");
    });
});
