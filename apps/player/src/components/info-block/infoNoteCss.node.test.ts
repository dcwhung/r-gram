// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const CSS = readFileSync(fileURLToPath(new URL('./infoBlock.css', import.meta.url)), 'utf8');

/* T-159（設計稿第 26 版補一 infoParts()）：簡介用 soft 色（暗層上面 #b5b2aa），MIXED 字體 */
describe('infoBlock.css note', () => {
    it('should paint the note in the soft ink of the top-left block', () => {
        expect(CSS).toMatch(/\.info-note \{[^}]*fill: var\(--color-info-soft\);[^}]*\}/);
        expect(CSS).toMatch(/\.info-note \{[^}]*font-family: var\(--font-mixed\);[^}]*\}/);
    });

    it('should lighten the note on the dark list and booklet layers', () => {
        expect(CSS).toMatch(/\.info--dark \.info-note \{[^}]*fill: var\(--color-info-soft-dark\);/);
    });
});
