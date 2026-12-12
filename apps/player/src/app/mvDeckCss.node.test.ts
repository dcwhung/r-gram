// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./mvDeck.css', import.meta.url)), 'utf8');

/** `@media (prefers-reduced-motion: no-preference)` 入面嘅內容（冇空白） */
const motionBlock = () => {
    const start = CSS.indexOf('@media (prefers-reduced-motion: no-preference)');
    const end = CSS.indexOf('@keyframes', start);
    return start < 0 ? '' : CSS.slice(start, end).replace(/\s+/g, '');
};

/** `@keyframes name { … }` 入面嘅內容（冇空白） */
const keyframes = (name: string) => {
    const start = CSS.indexOf(`@keyframes ${name}`);
    const end = CSS.indexOf('@keyframes', start + 1);
    return start < 0 ? '' : CSS.slice(start, end < 0 ? undefined : end).replace(/\s+/g, '');
};

/*
 * T-167f（Duo 設計稿 mvDeckIn .5s cubic-bezier(.2, .8, .3, 1) .3s、mvDeckOut .45s ease .17s；落差 60）：
 * 時長用 token；減少動態效果冇動畫（即時）
 */
describe('mvDeck.css', () => {
    it('should fade the deck info in moving up with the mockup timings', () => {
        expect(motionBlock()).toContain(
            '.mv-deck--in{animation:mv-deck-invar(--motion-scene-mv-deck-in)cubic-bezier(0.2,0.8,0.3,1)var(--motion-scene-mv-deck-in-delay)both;}',
        );
        expect(keyframes('mv-deck-in')).toBe(
            '@keyframesmv-deck-in{from{opacity:0;transform:translateY(60px);}to{opacity:1;transform:none;}}',
        );
    });

    it('should fade the deck info out moving down with the mockup timings', () => {
        expect(motionBlock()).toContain(
            '.mv-deck--out{animation:mv-deck-outvar(--motion-scene-mv-deck-out)easevar(--motion-scene-mv-deck-out-delay)both;}',
        );
        expect(keyframes('mv-deck-out')).toBe(
            '@keyframesmv-deck-out{from{opacity:1;transform:none;}to{opacity:0;transform:translateY(60px);}}',
        );
    });

    it('should only animate when reduced motion is not requested', () => {
        const outside = CSS.slice(0, CSS.indexOf('@media'));
        expect(outside).not.toMatch(/animation\s*:/);
    });
});
