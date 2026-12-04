// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./booklet.css', import.meta.url)), 'utf8');

const REDUCED_OFF = '@media (prefers-reduced-motion: no-preference)';

/** 減少動態效果時唔行嘅部分（media query 入面，到檔尾 keyframes 之前） */
const motionBlock = () => {
    const start = CSS.indexOf(REDUCED_OFF);
    return start < 0 ? '' : CSS.slice(start, CSS.indexOf('@keyframes', start));
};

/* T-072：過場（設計稿 book-in／book-out）；Functional Spec FR-038：減少動態效果 = 即時 */
describe('booklet.css', () => {
    it('should only animate when the user has not asked for reduced motion', () => {
        const outside = CSS.replace(motionBlock(), '');
        expect(motionBlock()).toContain('animation:');
        expect(outside).not.toMatch(/animation:/);
    });

    // 時長全部用 token（tokens.css），唔寫死毫秒
    it('should take every duration from the motion tokens', () => {
        expect(motionBlock()).not.toMatch(/\d+m?s\b/);
        expect(motionBlock()).toContain('var(--motion-scene-booklet-veil-in)');
        expect(motionBlock()).toContain('var(--motion-scene-booklet-veil-out)');
    });

    // 設計稿第 23 版補四（用戶 2026-12-03）：歌書冇 highlight 框，冇框線嘅樣同開收過場
    it('should have no highlight frame style or motion', () => {
        expect(CSS).not.toMatch(/booklet-frame/);
    });

    // T-082：歌詞嘅開收喺 media query 入面（減少動態效果 = 直接切換）；T-135 起捲動由 JS 每格做，冇 CSS transition
    it('should fan the lyric lines out only with motion', () => {
        expect(motionBlock()).toContain('var(--motion-scene-booklet-line-fan)');
        expect(CSS.replace(motionBlock(), '')).not.toMatch(/transition:/);
    });

    /*
     * S-293（T-118 跟進）：冇時間標記嘅歌詞用混排字體（第一個係只有 Latin 字嘅 'RB Slab Light'）。
     * WebKit 將半透明嘅 <text> 剪到第一個字體嘅字框，中文字頂會冇咗：淡色用 fill-opacity（設計稿 0.9）
     */
    it('should tint the plain lyrics with fill-opacity, never opacity', () => {
        const rules = [...CSS.matchAll(/\.booklet-plain-text\s*\{([^}]*)\}/g)].map(
            ([, body]) => body ?? '',
        );
        expect(rules.join('')).toContain('fill-opacity: 0.9');
        rules.forEach((body) => expect(body).not.toMatch(/(^|[\s;])opacity\s*:/));
    });

    // B-112（T-133 跟進）：行嘅淡色（fill-opacity）喺組度設、傳落 <text>；.lyric-text 自己唔可以有 fill-opacity，否則蓋過
    it('should leave fill-opacity of the lyric text to its line', () => {
        const rules = [...CSS.matchAll(/([^{}]*\.lyric-text[^{}]*)\{([^}]*)\}/g)];
        expect(rules.length).toBeGreaterThan(0);
        rules.forEach(([, , body]) => expect(body).not.toContain('fill-opacity'));
    });

    // 暗層攞到鍵盤 focus（=「關閉歌書」）：畫虛線（SVG outline 喺 Safari 唔可靠）
    it('should draw a dashed line around the focused veil', () => {
        expect(CSS).toMatch(/\.booklet-veil:focus-visible\s*\{[^}]*stroke-dasharray/);
    });

    // T-141（設計稿第 24 版補一 B ⑤）：暫停 ↔ 再播：弧線同直排交叉淡入淡出（chromeFadeMs）；淨係改 fill-opacity（T-133）
    it('should cross-fade the roll and the paused column with fill-opacity only', () => {
        expect(CSS).toMatch(
            /\.lyrics-roll--hidden \[data-roll-part\][^{]*\{[^}]*fill-opacity:\s*0/,
        );
        expect(motionBlock()).toMatch(/fill-opacity var\(--motion-scene-chrome-fade\)/);
        expect(CSS).not.toMatch(/\.booklet-paused[^{]*\{[^}]*[^-]opacity:/);
    });
});
