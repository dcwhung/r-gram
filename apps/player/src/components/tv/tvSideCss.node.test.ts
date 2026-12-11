// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TV_CSS = readFileSync(fileURLToPath(new URL('./tv.css', import.meta.url)), 'utf8');

/** `@media (prefers-reduced-motion: no-preference)` 入面嘅內容（冇空白） */
const motionBlock = () => {
    const start = TV_CSS.indexOf('@media (prefers-reduced-motion: no-preference)');
    const end = TV_CSS.indexOf('@keyframes', start);
    return TV_CSS.slice(start, end).replace(/\s+/g, '');
};

/*
 * T-091f（W-150 用戶揀 B）：側板電視嘅 MV 資訊喺片下面嘅黑邊（設計稿 tvScreenInfo）：同片一齊開機、熄機、
 * 等升起時暫停；減少動態效果冇動畫。縮放以片中心做原點（外面 translate，入面 transform-origin 0 0）
 */
describe('tv.css side TV screen info', () => {
    it('should switch the MV info on and off with the picture', () => {
        const block = motionBlock();
        expect(block).toMatch(
            /\.tv--waiting\.tv-screen-info,\.tv--open\.tv-screen-info\{animation:tv-crt-on/,
        );
        expect(block).toMatch(/\.tv--closing\.tv-screen-info\{animation:tv-crt-off/);
        expect(block).toMatch(/\.tv--waiting\.tv-screen-info[,{][^}]*animation-play-state:paused/);
    });

    it('should scale the MV info about its own origin', () => {
        const rule = /^\.tv-screen-info\s*\{([^}]*)\}/m.exec(TV_CSS)?.[1] ?? '';
        expect(rule.replace(/\s+/g, '')).toContain('transform-origin:00;');
    });

    // S-866：轉機後重新 mount 嘅電視（tv--resumed）唔再行升起、天線、開機、閃白、模糊層淡入
    it('should not replay the opening when the TV comes back after a rotation', () => {
        const block = motionBlock();
        ['tv-veil', 'tv-motion', 'tv-antenna', 'tv-crt', 'tv-screen-info', 'tv-crt-flash'].forEach(
            (part) =>
                expect(block).toMatch(
                    new RegExp(`\\.tv--resumed\\.${part}[,{][^}]*animation:none`),
                ),
        );
        expect(block).toMatch(/\.tv--resumed\.tv-crt-flash\{[^}]*opacity:0/);
    });
});
