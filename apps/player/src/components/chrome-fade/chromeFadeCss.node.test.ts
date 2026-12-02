// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./chromeFade.css', import.meta.url)), 'utf8');

const MOTION_QUERY = /@media \(prefers-reduced-motion: no-preference\) \{\n([\s\S]*?)\n\}/;
/** 只喺「冇要求減少動態」時先生效嘅規則 */
const MOTION_RULES = MOTION_QUERY.exec(CSS)?.[1] ?? '';
const OTHER_RULES = CSS.replace(MOTION_QUERY, '');

/** `selector { … }` 入面嘅宣告，空白摺成一格（冇呢條規則就係空字串） */
const declarations = (css: string, selector: string): string => {
    const start = css.indexOf(`${selector} {`);
    if (start < 0) return '';
    const body = css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start));
    return body.replace(/\s+/g, ' ').trim();
};

/*
 * Functional Spec D52：揀碟時淡出嘅一組嘢用 chromeFade token 淡出淡入，減少動態效果即時。
 * T-127（D142；review S-319）：由替身做過場嘅一組（轉盤、細唱片機，`data-instant`）冇 transition，即時出現／消失
 */
describe('chromeFade.css', () => {
    it('should hide a hidden group', () => {
        expect(declarations(OTHER_RULES, ".chrome-fade[data-hidden='true']")).toBe('opacity: 0;');
    });

    it('should fade with the chrome fade token only without reduced motion', () => {
        expect(declarations(MOTION_RULES, '.chrome-fade')).toBe(
            'transition: opacity var(--motion-scene-chrome-fade) ease;',
        );
        expect(OTHER_RULES).not.toMatch(/transition\s*:/);
    });

    it('should switch an instant group at once', () => {
        expect(declarations(MOTION_RULES, ".chrome-fade[data-instant='true']")).toBe(
            'transition: none;',
        );
    });
});
