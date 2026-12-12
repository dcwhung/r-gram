import { act, render, renderHook } from '@testing-library/react';
import type { StageMode } from '../stage/deviceClass';
import { useFocusedStageMode, useModeFocus } from './useModeFocus';

interface Control {
    label?: string;
    icon?: string;
    part?: string;
    /** 讀屏睇唔到（例如暗層下面、淡出中） */
    hidden?: boolean;
}

/**
 * 一個舞台，同 App 一樣：每粒掣係 SVG `<g role="button" tabindex="0">`（同 pressable 一樣）；只有轉去／離開 split
 * 先重建場景，直度同「請打直」共用一個場景（「請打直」只係 inert，同 Stage）
 */
const Scene = ({ mode, controls }: { mode: StageMode; controls: Control[] }) => {
    useModeFocus(mode);
    return (
        <div key={mode === 'split' ? 'split' : 'phone'} inert={mode === 'rotate'}>
            <svg>
                {controls.map((control, index) => (
                    <g
                        key={`${control.label ?? ''}${index}`}
                        role="button"
                        tabIndex={0}
                        aria-label={control.label}
                        data-icon={control.icon}
                        data-part={control.part}
                        aria-hidden={control.hidden}
                    />
                ))}
            </svg>
        </div>
    );
};

const PORTRAIT: Control[] = [
    { label: '開啟歌單', part: 'spindle' },
    { label: '觀看 MV', icon: 'mv' },
    { label: '收藏', part: 'heart' },
];

const focusLabel = () => document.activeElement?.getAttribute('aria-label') ?? null;

const renderScene = (controls: Control[] = PORTRAIT) => {
    const view = render(<Scene mode="portrait" controls={controls} />);
    const focus = (label: string) =>
        view.container.querySelector<SVGElement>(`[aria-label="${label}"]`)?.focus();
    const change = (mode: StageMode, next: Control[]) =>
        view.rerender(<Scene mode={mode} controls={next} />);
    /** Chromium：有 focus 嘅掣嘅祖先變 inert，即刻 blur 去 body（jsdom 唔做，手動模擬）；再等 focusout 排嘅 microtask */
    const cover = async (next: Control[] = PORTRAIT) => {
        change('rotate', next);
        act(() => (document.activeElement as HTMLElement | SVGElement | null)?.blur());
        await act(() => Promise.resolve());
    };
    /** 用戶自己㩒空白位：focus 去 body，掣仲喺度、用得 */
    const blurByUser = async () => {
        act(() => (document.activeElement as HTMLElement | SVGElement | null)?.blur());
        await act(() => Promise.resolve());
    };
    return { ...view, focus, change, cover, blurByUser };
};

/* B-167 / S-869（T-095）：轉舞台（portrait ⇄ split 重建場景；「請打直」蓋住再拎走），focus 唔好跌去 body */
describe('useModeFocus', () => {
    it('should move the focus to the control with the same name in the new stage', () => {
        const { focus, change } = renderScene();
        focus('觀看 MV');
        change('split', [...PORTRAIT].reverse());
        expect(focusLabel()).toBe('觀看 MV');
    });

    it('should match the icon or the part when the name changed', () => {
        const { focus, change } = renderScene();
        focus('觀看 MV');
        change('split', [
            { label: '開啟歌單', part: 'spindle' },
            { label: '暫停 MV', icon: 'mv' },
        ]);
        expect(focusLabel()).toBe('暫停 MV');
        focus('開啟歌單');
        change('portrait', [{ label: '收藏' }, { label: '開啟', part: 'spindle' }]);
        expect(focusLabel()).toBe('開啟');
    });

    it('should fall back to the first control the keyboard reaches', () => {
        const { focus, change } = renderScene();
        focus('收藏');
        change('split', [{ label: '播放' }, { label: '暫停' }]);
        expect(focusLabel()).toBe('播放');
    });

    it('should not focus a control under the rotate cover, and carry the focus past it', async () => {
        const { focus, change, cover } = renderScene();
        focus('收藏');
        await cover();
        expect(document.activeElement).toBe(document.body);
        change('split', PORTRAIT);
        expect(focusLabel()).toBe('收藏');
    });

    // W-160：直度 →「請打直」→ 直度：場景冇重建，舊掣仲喺度，用返佢本身
    it('should focus the same control again when the rotate cover goes away', async () => {
        const { focus, change, cover, container } = renderScene();
        focus('收藏');
        const heart = container.querySelector('[aria-label="收藏"]');
        await cover();
        expect(document.activeElement).toBe(document.body);
        change('portrait', PORTRAIT);
        expect(document.activeElement).toBe(heart);
    });

    // S-893：用戶自己㩒空白位放走 focus，轉舞台唔好搶返
    it('should leave the focus on body when the user let it go before the change', async () => {
        const { focus, change, blurByUser } = renderScene();
        focus('收藏');
        await blurByUser();
        change('split', PORTRAIT);
        expect(document.activeElement).toBe(document.body);
    });

    it('should skip controls hidden from screen readers', () => {
        const { focus, change } = renderScene();
        focus('收藏');
        change('split', [{ label: '收藏', hidden: true }, { label: '播放' }]);
        expect(focusLabel()).toBe('播放');
    });

    it('should leave the focus alone when nothing focused was taken away', () => {
        const { change } = renderScene();
        change('split', PORTRAIT);
        expect(document.activeElement).toBe(document.body);
    });

    it('should leave the focus alone when the stage did not change', () => {
        const { focus, rerender } = renderScene();
        focus('收藏');
        rerender(<Scene mode="portrait" controls={[{ label: '播放' }]} />);
        expect(document.activeElement).toBe(document.body);
    });
});

/*
 * T-166a、T-166c、T-167g：Duo 闔上・直、打開・直都接入 App（各自嘅舞台）：轉入／出打開・直都算轉舞台
 *（B-174 ②：唔再摺疊做直度）
 */
describe('useFocusedStageMode', () => {
    const setViewport = (width: number, height: number) => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
    };

    /** 主要輸入係手指（瀏覽器分頁，唔係主畫面 app） */
    const stubTouch = () =>
        vi.stubGlobal(
            'matchMedia',
            vi.fn((query: string) => ({ matches: query.includes('coarse') })),
        );

    afterEach(() => vi.unstubAllGlobals());

    const resizeTo = (width: number, height: number) =>
        act(() => {
            setViewport(width, height);
            window.dispatchEvent(new Event('resize'));
        });

    /** 同 App：用 useFocusedStageMode 揀舞台；「請打直」只係 inert */
    const FocusedScene = () => {
        const mode = useFocusedStageMode();
        return (
            <div inert={mode === 'rotate'}>
                <svg>
                    <g role="button" tabIndex={0} aria-label="收藏" />
                </svg>
            </div>
        );
    };

    it('should give the portrait stage for a phone', () => {
        stubTouch();
        setViewport(393, 852);
        const { result } = renderHook(() => useFocusedStageMode());
        expect(result.current).toBe('portrait');
    });

    it.each([
        [612, 876],
        [620, 880],
    ])('should give the open portrait stage for an open Duo held upright at %i × %i', (w, h) => {
        stubTouch();
        setViewport(w, h);
        const { result } = renderHook(() => useFocusedStageMode());
        expect(result.current).toBe('openPortrait');
    });

    it.each([
        [426, 612],
        [466, 678],
    ])('should give the closed stage for a closed Duo at %i × %i', (width, height) => {
        stubTouch();
        setViewport(width, height);
        const { result } = renderHook(() => useFocusedStageMode());
        expect(result.current).toBe('closed');
    });

    /*
     * T-093a：HomeView `square` 未接入 App（T-093g），照舊畫：出「請打直」嗰陣（544 × 530 之類）= `rotate`，
     * 其他 = 直度（W-174：同未有 `square` 之前一樣）
     */
    it.each([
        [544, 544, 'portrait'],
        [544, 530, 'rotate'],
    ])('should give the old stage for a square screen at %i × %i', (width, height, expected) => {
        stubTouch();
        setViewport(width, height);
        const { result } = renderHook(() => useFocusedStageMode());
        expect(result.current).toBe(expected);
    });

    // W-174（W-160）：544 × 544 →「請打直」（544 × 530）→ 544 × 544：focus 交返同一粒掣
    it('should focus the same control again after the rotate cover on a square screen', async () => {
        stubTouch();
        setViewport(544, 544);
        const view = render(<FocusedScene />);
        const heart = view.container.querySelector<SVGElement>('[aria-label="收藏"]');
        heart?.focus();
        resizeTo(544, 530);
        // Chromium：祖先變 inert 即刻 blur 去 body（jsdom 唔做，手動模擬）；再等 focusout 排嘅 microtask
        act(() => heart?.blur());
        await act(() => Promise.resolve());
        resizeTo(544, 544);
        expect(document.activeElement).toBe(heart);
    });

    it('should still give the split stage for an open Duo in landscape', () => {
        stubTouch();
        setViewport(876, 612);
        const { result } = renderHook(() => useFocusedStageMode());
        expect(result.current).toBe('split');
    });
});
