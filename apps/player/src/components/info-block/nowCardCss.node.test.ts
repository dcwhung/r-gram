// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./nowCard.css', import.meta.url)), 'utf8');
/** S-941：歌資訊卡同機蓋白字共用嘅上移淡入、淡出落 keyframes */
const SHARED = readFileSync(
    fileURLToPath(new URL('../../styles/cardMotion.css', import.meta.url)),
    'utf8',
);
const MOTION_QUERY = '@media (prefers-reduced-motion: no-preference)';

/** `@media (prefers-reduced-motion: no-preference) { … }` 入面嘅內容（冇就空字串） */
const motionBlock = (): string => {
    const at = CSS.indexOf(MOTION_QUERY);
    if (at < 0) return '';
    const open = CSS.indexOf('{', at);
    let depth = 0;
    for (let index = open; index < CSS.length; index += 1) {
        if (CSS[index] === '{') depth += 1;
        if (CSS[index] === '}') depth -= 1;
        if (depth === 0) return CSS.slice(open + 1, index);
    }
    return '';
};

/** 一條 rule 嘅內容（selector 要完全一樣；空白合併做一個，唔理 Prettier 點斷行） */
const rule = (source: string, selector: string): string => {
    const at = source.indexOf(`${selector} {`);
    if (at < 0) return '';
    const body = source.slice(source.indexOf('{', at) + 1, source.indexOf('}', at));
    return body.replace(/\s+/g, ' ').trim();
};

/*
 * T-167c（Duo 設計稿 打開・直 CSS）：開字母盤舊卡 cardOut .3s ease；閂歌書／收字母盤卡 cardIn .4s
 * cubic-bezier(.2, .8, .3, 1) 延 .06s、碟名 veilIn .3s。時長用 token；減少動態效果即時（冇 animation）
 */
describe('nowCard.css', () => {
    it('should only animate the card when motion is welcome', () => {
        const block = motionBlock();
        expect(block).not.toBe('');
        expect(CSS.replace(block, '')).not.toMatch(/animation\s*:/);
    });

    it('should let the old card fade out downwards with the card-out token', () => {
        expect(rule(motionBlock(), '.now-card--out')).toBe(
            'animation: card-sink-out var(--motion-scene-card-out) ease both;',
        );
        expect(SHARED).toMatch(
            /@keyframes card-sink-out\s*{\s*from\s*{\s*opacity: 1;\s*transform: none;\s*}\s*to\s*{\s*opacity: 0;\s*transform: translateY\(24px\);\s*}\s*}/,
        );
    });

    it('should bring the card in upwards after a short delay with the card-in tokens', () => {
        expect(rule(motionBlock(), '.now-card--in')).toBe(
            'animation: card-rise-in var(--motion-scene-card-in) var(--ease-settle) var(--motion-scene-card-in-delay) both;',
        );
        expect(SHARED).toMatch(
            /@keyframes card-rise-in\s*{\s*from\s*{\s*opacity: 0;\s*transform: translateY\(24px\);\s*}\s*to\s*{\s*opacity: 1;\s*transform: none;\s*}\s*}/,
        );
    });

    it('should fade the album title in with the card veil token', () => {
        expect(rule(motionBlock(), '.now-card-album--in')).toBe(
            'animation: now-card-veil-in var(--motion-scene-card-veil-in) ease both;',
        );
    });

    // 減少動態效果：冇 animation，離開緊嘅卡即刻睇唔到
    it('should hide the leaving card at once without motion', () => {
        expect(rule(CSS.replace(motionBlock(), ''), '.now-card--out')).toBe('opacity: 0;');
    });
});
