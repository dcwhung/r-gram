// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { DESK } from './layouts/desk';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** 拎走所有空白：唔理 Prettier 點斷行 */
const squash = (text: string) => text.replace(/\s+/g, '');

/** 淨係呢個 selector（成行）嘅規則嘅宣告（冇空白） */
const ruleOf = (css: string, selector: string): string => {
    const start = css.search(new RegExp(`^${escape(selector)} \\{`, 'm'));
    if (start < 0) return '';
    return squash(css.slice(css.indexOf('{', start) + 1, css.indexOf('}', start)));
};

/** 規則有冇呢句宣告（比較時唔理空白） */
const expectDeclaration = (rule: string, declaration: string) =>
    expect(rule).toContain(squash(declaration));

const STAGE = read('./stage.css');
const TV = read('../components/tv/tv.css');
const PRELOAD = read('../components/flag/preload.css');

/*
 * T-117（B-094）：底色同貼底嘅唱片機畫到螢幕最頂最底。外框由螢幕頂去到底、闊度同舞台一樣，
 * 喺螢幕邊剪；舞台本身唔再剪，入面蓋成個舞台嘅層向上下伸到外框邊。
 */
describe('stage.css bleed', () => {
    it('should clip at the frame: the whole screen height, the stage width', () => {
        const frame = ruleOf(STAGE, '.stage-frame');
        expectDeclaration(frame, 'top: 0;');
        expectDeclaration(frame, 'bottom: 0;');
        expectDeclaration(frame, 'left: var(--stage-offset-x, 0);');
        expectDeclaration(frame, 'width: calc(var(--u) * var(--stage-width-units));');
        expectDeclaration(frame, 'overflow: clip;');
    });

    // S-272：唔識 clip 嘅舊瀏覽器（Safari < 16）用 hidden：要寫喺 clip 前面，識 clip 嘅就用後面嗰句
    it('should fall back to overflow: hidden before overflow: clip', () => {
        const frame = ruleOf(STAGE, '.stage-frame');
        expect(frame.indexOf('overflow:hidden;')).toBeGreaterThanOrEqual(0);
        expect(frame.indexOf('overflow:hidden;')).toBeLessThan(frame.indexOf('overflow:clip;'));
    });

    it('should let the stage draw outside its own box (the frame clips)', () => {
        const stage = ruleOf(STAGE, '.stage');
        expect(stage).not.toMatch(/overflow\s*:/);
        expectDeclaration(stage, 'top: var(--stage-offset-y, 0);');
    });

    it('should share the bleed as an inset for layers that cover the whole screen', () => {
        expectDeclaration(
            ruleOf(STAGE, '.stage-frame'),
            '--stage-bleed-inset: calc(var(--u) * var(--stage-bleed-top) * -1) 0 calc(var(--u) * var(--stage-bleed-bottom) * -1);',
        );
    });

    it('should stretch the stage SVG over the bleed above and below', () => {
        const svg = ruleOf(STAGE, '.stage-svg');
        expectDeclaration(svg, 'top: calc(var(--u) * var(--stage-bleed-top, 0) * -1);');
        expectDeclaration(
            svg,
            'height: calc( 100% + var(--u) * (var(--stage-bleed-top, 0) + var(--stage-bleed-bottom, 0)) );',
        );
    });

    it('should guard the bleed bands above and below the stage', () => {
        expectDeclaration(ruleOf(STAGE, '.stage-guard--top'), 'height: var(--stage-offset-y, 0);');
        const bottom = ruleOf(STAGE, '.stage-guard--bottom');
        expectDeclaration(
            bottom,
            'top: calc(var(--stage-offset-y, 0px) + var(--u) * var(--stage-height-units));',
        );
        expectDeclaration(bottom, 'bottom: 0;');
    });

    /*
     * Review W-073（mutant T10）：擋板要接住㩒落去嘅手指，延伸部分先會「㩒唔到」：
     * stage.css 唔可以有 pointer-events（擋板、外框、舞台都唔得：外框設咗會傳落擋板）
     */
    it('should let the guards take pointer events', () => {
        // CR-033：例外只有電腦機身嘅高光線（::after，蓋喺最上面，要畀㩒落去穿過佢）
        const withoutComments = STAGE.replace(/\/\*[\s\S]*?\*\//g, '').replace(
            /^\.stage-frame--desk::after \{[^}]*\}/m,
            '',
        );
        expect(withoutComments).not.toMatch(/pointer-events/);
    });
});

/* 蓋成個舞台嘅 HTML 層：MV 電視嘅模糊淡白層（S-262）、Preload 嘅黑底 */
describe('covering layers follow the bleed', () => {
    // B-096 ①：MV 模糊層蓋成個視窗（上下延伸之外，闊畫面兩邊都蓋；外框左右剪齊舞台，所以用 fixed）
    it('should spread the MV veil (blur and white wash) over the whole viewport, bleed included', () => {
        const veil = ruleOf(TV, '.tv-veil');
        expectDeclaration(veil, 'position: fixed;');
        expectDeclaration(veil, 'inset: 0;');
    });

    it('should paint the Preload black over the bleed behind the flag', () => {
        const bleed = ruleOf(PRELOAD, '.preload::before');
        expectDeclaration(bleed, "content: '';");
        expectDeclaration(bleed, 'position: absolute;');
        expectDeclaration(bleed, 'inset: var(--stage-bleed-inset, 0);');
        expectDeclaration(bleed, 'background: inherit;');
    });
});

/*
 * CR-033（T-172）：電腦機身。外框 = 機身矩形（唔再由螢幕頂去到底），圓角剪住 SVG 同 HTML 層（MV 電視、
 * 模糊層、歌書；唔用 SVG clipPath，R-58）；落影、高光線；數值由 Stage 經 CSS 變數（版面表 DESK）
 */
describe('stage.css desktop body', () => {
    it('should make the frame the rounded machine body', () => {
        const body = ruleOf(STAGE, '.stage-frame--desk');
        expectDeclaration(body, 'top: var(--stage-offset-y, 0);');
        expectDeclaration(body, 'bottom: auto;');
        expectDeclaration(body, 'height: calc(var(--u) * var(--stage-height-units));');
        expectDeclaration(body, 'border-radius: calc(var(--u) * var(--desk-corner-units));');
    });

    it('should keep clipping at the frame so the rounded corners clip every layer', () => {
        const frame = ruleOf(STAGE, '.stage-frame');
        expectDeclaration(frame, 'overflow: clip;');
        expect(ruleOf(STAGE, '.stage-frame--desk')).not.toMatch(/overflow:(visible|auto|scroll)/);
    });

    /*
     * S-998：唔識 color-mix() 嘅瀏覽器（Safari < 16.2、Chrome < 111）成句 box-shadow 無效；
     * 前面先寫一句 rgba() 後備（token 同 DESK.shadow.opacity 對數），識嘅瀏覽器由後面嗰句蓋過
     */
    it('should cast an rgba() fallback shadow before the color-mix() one', () => {
        const body = ruleOf(STAGE, '.stage-frame--desk');
        const fallback = squash(
            'box-shadow: 0 var(--desk-shadow-dy) var(--desk-shadow-blur) var(--color-desk-shadow-fallback);',
        );
        expect(body).toContain(fallback);
        expect(body.indexOf(fallback)).toBeLessThan(body.indexOf('color-mix('));
        expect(read('../styles/tokens.css')).toContain(
            `--color-desk-shadow-fallback: rgba(0, 0, 0, ${DESK.shadow.opacity});`,
        );
    });

    it('should cast the body shadow on the table', () => {
        expectDeclaration(
            ruleOf(STAGE, '.stage-frame--desk'),
            'box-shadow: 0 var(--desk-shadow-dy) var(--desk-shadow-blur) color-mix(in srgb, var(--color-desk-shadow) calc(var(--desk-shadow-opacity) * 100%), transparent);',
        );
    });

    it('should draw the highlight edge on top without taking taps', () => {
        const edge = ruleOf(STAGE, '.stage-frame--desk::after');
        expectDeclaration(edge, "content: '';");
        expectDeclaration(edge, 'position: absolute;');
        expectDeclaration(edge, 'inset: 0;');
        expectDeclaration(edge, 'border: var(--desk-edge-width) solid var(--color-desk-edge);');
        expectDeclaration(edge, 'border-radius: inherit;');
        expectDeclaration(edge, 'pointer-events: none;');
    });

    it('should put the stage at the top of the body and keep its layers under the edge', () => {
        const stage = ruleOf(STAGE, '.stage-frame--desk > .stage');
        expectDeclaration(stage, 'top: 0;');
        expectDeclaration(stage, 'isolation: isolate;');
    });

    it('should drop the bleed guards (the body does not bleed)', () => {
        expectDeclaration(ruleOf(STAGE, '.stage-frame--desk > .stage-guard'), 'display: none;');
    });

    // D242：模糊層淨係蓋機身（圓角外面係枱面）：唔再用 fixed 跳出外框
    it('should keep the MV veil inside the body', () => {
        const veil = ruleOf(TV, '.stage-frame--desk .tv-veil');
        expectDeclaration(veil, 'position: absolute;');
    });

    /*
     * W-180（D181、D242）：模糊層淨係蓋機身，但㩒枱面（機身以外）照算「電視以外」= ■：
     * 一塊透明感應層用 fixed 跳出機身框（外框冇 transform，唔係 containing block），蓋成個視窗
     */
    it('should keep the table outside the body tappable while the MV is up', () => {
        const hit = ruleOf(TV, '.stage-frame--desk .tv-hit');
        expectDeclaration(hit, 'position: fixed;');
        expectDeclaration(hit, 'inset: 0;');
        expect(hit).not.toMatch(/background|filter|pointer-events/);
    });

    it('should not give the body frame anything that would trap the fixed hit layer', () => {
        expect(ruleOf(STAGE, '.stage-frame--desk')).not.toMatch(
            /transform|filter|contain:|will-change/,
        );
        expect(ruleOf(STAGE, '.stage-frame--desk > .stage')).not.toMatch(
            /transform|filter|contain:|will-change/,
        );
    });
});

/* CR-033 D239、D240：機身同枱面嘅顏色（數值跟設計稿 DESK） */
describe('desktop colours', () => {
    const TOKENS = read('../styles/tokens.css');

    it.each([
        '--color-desk-table: #2b2825;',
        '--color-desk-edge: rgba(255, 255, 255, 0.55);',
        '--color-desk-shadow: #000;',
    ])('should define %s', (declaration) => {
        expect(TOKENS).toContain(declaration);
    });
});
