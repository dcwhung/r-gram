import { renderHook } from '@testing-library/react';
import { backdropFor, useStageBackdrop } from './useStageBackdrop';

const backdrop = () => document.documentElement.style.getPropertyValue('--stage-backdrop');

/** index.html 一開始嘅 theme-color（Preload 黑色） */
const LAUNCH_THEME_COLOR = '#0a0a0a';

const addThemeColorMeta = (): HTMLMetaElement => {
    const meta = document.createElement('meta');
    meta.name = 'theme-color';
    meta.content = LAUNCH_THEME_COLOR;
    document.head.append(meta);
    return meta;
};

/* B-014：安全區外面（狀態列、底部指示條後面）由 `--stage-backdrop` 填，每個場景設返自己嘅底色 */
describe('useStageBackdrop', () => {
    it('should set the backdrop while mounted and clear it afterwards', () => {
        const { rerender, unmount } = renderHook(({ token }) => useStageBackdrop(token), {
            initialProps: { token: backdropFor('home') },
        });
        expect(backdrop()).toBe('var(--color-stage)');
        rerender({ token: backdropFor('preload') });
        expect(backdrop()).toBe('var(--color-flag-bg)');
        unmount();
        expect(backdrop()).toBe('');
    });

    // B-094 ④（U-26 ⑤，用戶 2026-12-09 揀 B）：工具列色（舊 iOS、Android Chrome）跟場景底色；meta 唔食 CSS 變數，要實色
    describe('theme-color meta', () => {
        let meta: HTMLMetaElement;
        beforeEach(() => {
            meta = addThemeColorMeta();
        });
        afterEach(() => {
            meta.remove();
        });

        it('should follow the backdrop with the resolved colour', () => {
            const { rerender } = renderHook(({ token }) => useStageBackdrop(token), {
                initialProps: { token: backdropFor('preload') },
            });
            expect(meta.content).toBe('#0a0a0a');
            rerender({ token: backdropFor('home') });
            expect(meta.content).toBe('#f7f3ea');
            rerender({ token: backdropFor('list') });
            expect(meta.content).toBe('#31312f');
            rerender({ token: backdropFor('home', 'booklet') });
            expect(meta.content).toBe('#31312f');
        });

        it('should restore the launch colour when unmounted', () => {
            const { unmount } = renderHook(() => useStageBackdrop(backdropFor('home')));
            unmount();
            expect(meta.content).toBe(LAUNCH_THEME_COLOR);
        });
    });

    it('should not fail when the page has no theme-color meta', () => {
        expect(() => renderHook(() => useStageBackdrop(backdropFor('home')))).not.toThrow();
    });
});

describe('backdropFor', () => {
    it('should use black for the preload flag and the stage colour at home', () => {
        expect(backdropFor('preload')).toBe('--color-flag-bg');
        expect(backdropFor('home')).toBe('--color-stage');
        expect(backdropFor('discChange')).toBe('--color-stage');
    });

    it('should use the dimmed stage colour behind the track list', () => {
        expect(backdropFor('list')).toBe('--color-stage-dimmed');
    });

    // T-072：歌書嘅暗層同歌單一樣（黑色 80%）
    it('should use the dimmed stage colour behind the booklet', () => {
        expect(backdropFor('home', 'booklet')).toBe('--color-stage-dimmed');
        expect(backdropFor('home', null)).toBe('--color-stage');
    });
});
