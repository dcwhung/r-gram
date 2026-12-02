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
 * D127（設計稿第 21 版 list-open）：弧線歌單打開同歌書一樣：暗層淡入、框線由壓碟伸出、歌名由框入面沿弧線展開。
 * 只喺冇要求減少動態效果時先有；LIST_FLOAT（由歌單欄飄落）拎走
 */
describe('arcList.css opening', () => {
    it.each([
        ['.arc-list--in .arc-veil', '--motion-scene-list-veil'],
        ['.arc-list--in .arc-frame-motion', '--motion-scene-list-frame'],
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
});
