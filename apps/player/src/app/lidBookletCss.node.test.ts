// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./lidBooklet.css', import.meta.url)), 'utf8');

/** 一條 rule 嘅內容（空白合併做一個，唔理 Prettier 點斷行） */
const rule = (selector: string): string => {
    const at = CSS.indexOf(`${selector} {`);
    if (at < 0) return '';
    const body = CSS.slice(CSS.indexOf('{', at) + 1, CSS.indexOf('}', at));
    return body.replace(/\s+/g, ' ').trim();
};

/*
 * S-941（T-167e review）：機蓋白字淡入上移、淡出落同機蓋歌資訊卡同一對 keyframes（styles/cardMotion.css），
 * 曲線用 token（--ease-settle）；唔再自己寫一份
 */
describe('lidBooklet.css', () => {
    it('should bring the white lid info in with the shared card keyframes and the settle token', () => {
        expect(rule('.lid-info--in')).toBe(
            'animation: card-rise-in var(--motion-scene-card-in) var(--ease-settle) var(--motion-scene-card-in-delay) both;',
        );
    });

    it('should let the white lid info sink out with the shared keyframes', () => {
        expect(rule('.lid-info--out')).toBe(
            'animation: card-sink-out var(--motion-scene-booklet-veil-out) ease both;',
        );
        expect(CSS).not.toMatch(/@keyframes lid-info/);
    });
});
