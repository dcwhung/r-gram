// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./arcList.css', import.meta.url)), 'utf8');
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** 包含呢個 selector 嘅規則嘅宣告（selector 可以同其他 selector 一齊寫） */
const declarationsOf = (selector: string): string => {
    const at = CSS.indexOf(selector);
    if (at < 0) return '';
    return CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at)).trim();
};

/*
 * D127（設計稿第 21 版 list-open）：弧線歌單打開同歌書一樣：暗層淡入、歌名由中心位置沿弧線展開。
 * 只喺冇要求減少動態效果時先有；LIST_FLOAT（由歌單欄飄落）拎走；第 23 版補四冇框（冇框線伸出）
 */
describe('arcList.css opening', () => {
    it.each([
        ['.arc-list--in .arc-veil', '--motion-scene-list-veil'],
        ['.arc-list--in .arc-line', '--motion-scene-list-line-fan'],
    ])('should animate %s with %s when motion is welcome', (selector, token) => {
        expect(CSS.indexOf(selector)).toBeGreaterThan(CSS.indexOf(MOTION_QUERY));
        expect(declarationsOf(selector)).toContain(`var(${token})`);
    });

    // S-311：鎖住歌名展開嗰條規則：selector、keyframes 名、時長、delay 同 backwards
    it('should fan the rows with arc-line-fan while the list opens', () => {
        expect(declarationsOf('.arc-list--in .arc-line {')).toMatch(
            /animation:\s*arc-line-fan\s+var\(--motion-scene-list-line-fan\)[^;]*var\(--motion-scene-list-line-fan-delay\)\s+backwards/,
        );
    });

    it('should start the rows after the fan delay and turn them about the disc centre', () => {
        expect(declarationsOf('.arc-list--in .arc-line')).toContain(
            'var(--motion-scene-list-line-fan-delay)',
        );
        expect(CSS).toMatch(/@keyframes arc-line-fan[^}]*rotate\(var\(--spread\)\)/);
    });

    it.each([
        'arc-row-float',
        'arc-ghosts',
        'arc-row-appear',
        'list-row-float',
        'list-frame-delay',
    ])('should no longer carry the column float (%s)', (name) => {
        expect(CSS).not.toContain(name);
    });

    // 設計稿第 23 版補四（owner 2026-12-03）：「同時所有地方都唔再用 highlight 框」
    it.each(['arc-frame', 'arc-frame-motion', 'arc-frame-out', '--motion-scene-list-frame'])(
        'should no longer carry the frame (%s)',
        (name) => {
            expect(CSS).not.toContain(name);
        },
    );
});

/*
 * T-163（CR-028 D216；設計稿第 28 版 list-closing、list-info-out）：收弧線歌單係打開嘅倒轉：暗層同左上白字淡出、
 * 歌名沿弧線收返去中心位置兼淡出；停喺最後一格（forwards）等場景轉走。只喺冇要求減少動態效果時先有
 */
describe('arcList.css closing', () => {
    it.each([
        ['.arc-list--out .arc-veil', '--motion-scene-list-veil-out'],
        ['.list-info-out', '--motion-scene-list-veil-out'],
        ['.arc-list--out .arc-line', '--motion-scene-list-line-fold'],
    ])('should animate %s with %s when motion is welcome', (selector, token) => {
        expect(CSS.indexOf(selector)).toBeGreaterThan(CSS.indexOf(MOTION_QUERY));
        expect(declarationsOf(selector)).toContain(`var(${token})`);
    });

    it('should fade the veil out and hold the last frame', () => {
        expect(declarationsOf('.arc-list--out .arc-veil')).toMatch(
            /animation:\s*arc-fade-out\s+var\(--motion-scene-list-veil-out\)[^;]*forwards/,
        );
        expect(CSS).toMatch(/@keyframes arc-fade-out[^}]*to\s*{[^}]*opacity:\s*0/);
    });

    it('should fold the rows back to the centre and hold the last frame', () => {
        expect(declarationsOf('.arc-list--out .arc-line {')).toMatch(
            /animation:\s*arc-line-fold\s+var\(--motion-scene-list-line-fold\)\s+ease-in\s+forwards/,
        );
        expect(CSS).toMatch(
            /@keyframes arc-line-fold[^}]*to\s*{[^}]*rotate\(var\(--spread\)\)[^}]*opacity:\s*0/,
        );
    });
});

/*
 * 鍵盤 focus（WCAG 2.4.7；Functional Spec D161 🅰️、Plan T-139 A5）：以前歌單攞到 focus 時框線加粗；冇框之後，
 * 揀中嗰首字下面一條專輯色短線，只喺歌單（listbox）`:focus-visible` 先出（㩒、拖唔出）；淡入淡出用 token，
 * 減少動態效果即時
 */
describe('arcList.css keyboard focus', () => {
    const SHOWN = '.arc-list:has(.arc-listbox:focus-visible) .arc-focus-line';

    // U-31（owner 揀白色）：同歌名（.arc-title）一樣用 --color-paper，唔用專輯色
    it('should draw the focus line in the same white as the titles', () => {
        expect(declarationsOf('.arc-title {')).toContain('fill: var(--color-paper);');
        expect(declarationsOf('.arc-focus-line {')).toContain('stroke: var(--color-paper);');
    });

    it('should hide the focus line unless the list has keyboard focus', () => {
        expect(declarationsOf('.arc-focus-line {')).toMatch(/opacity:\s*0;/);
        expect(declarationsOf(SHOWN)).toMatch(/opacity:\s*1;/);
    });

    it('should fade the focus line with the fade token only when motion is welcome', () => {
        const fade = CSS.indexOf('transition: opacity var(--motion-feedback-fade)');
        expect(fade).toBeGreaterThan(CSS.indexOf(MOTION_QUERY));
        expect(CSS.slice(0, CSS.indexOf(MOTION_QUERY))).not.toContain('transition');
    });

    it('should not outline the rows or the touch areas', () => {
        expect(CSS).not.toContain("[data-part='arc-hit']");
        expect(CSS).not.toContain('.arc-row:focus');
    });
});
