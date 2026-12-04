// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./discFace.css', import.meta.url)), 'utf8');

/** `.disc-face { … }` 嘅宣告 */
const faceRule = () => {
    const at = CSS.indexOf('.disc-face {');
    return at < 0 ? '' : CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at));
};

/* review S-350（F3）、T-140：碟面自己處理上下撥，瀏覽器唔好當係捲頁或者縮放（實現注意事項 13） */
describe('discFace.css', () => {
    it('should keep the browser from scrolling or zooming on the disc face', () => {
        expect(faceRule()).toMatch(/touch-action:\s*none;/);
    });
});
