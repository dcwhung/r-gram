import { render } from '@testing-library/react';
import type { StageMode } from '../stage/deviceClass';
import { useModeFocus } from './useModeFocus';

interface Control {
    label?: string;
    icon?: string;
    part?: string;
    /** 讀屏睇唔到（例如暗層下面、淡出中） */
    hidden?: boolean;
}

/** 一個舞台：每粒掣係 SVG `<g role="button" tabindex="0">`（同 pressable 一樣）；「請打直」蓋住時 inert（同 Stage） */
const Scene = ({ mode, controls }: { mode: StageMode; controls: Control[] }) => {
    useModeFocus(mode);
    return (
        <div key={mode} inert={mode === 'rotate'}>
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
    return { ...view, focus, change };
};

/* B-167 / S-869（T-095）：轉舞台（portrait ⇄ split）成個場景重建，focus 唔好跌去 body */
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

    it('should not focus a control under the rotate cover, and carry the focus past it', () => {
        const { focus, change } = renderScene();
        focus('收藏');
        change('rotate', PORTRAIT);
        expect(document.activeElement).toBe(document.body);
        change('split', PORTRAIT);
        expect(focusLabel()).toBe('收藏');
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
