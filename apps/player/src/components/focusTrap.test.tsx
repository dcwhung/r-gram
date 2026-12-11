import { fireEvent, render } from '@testing-library/react';
import { useRef } from 'react';
import { useModalKeys } from './focusTrap';

const Modal = ({ onClose }: { onClose: () => void }) => {
    const root = useRef<SVGGElement>(null);
    useModalKeys(root, onClose);
    return <g ref={root} data-part="modal" tabIndex={0} />;
};

/*
 * Duo 打開・橫（CR-030 T-091e）：每屏係舞台入面一個巢狀 <svg>（PaneFrame）。弧線歌單、歌書開住時 Tab 要喺成個舞台
 * 兜圈（例如左屏歌書 → 右屏唱片夾），唔係淨係自己嗰屏
 */
describe('useModalKeys', () => {
    it('should cycle Tab over the whole stage when the overlay sits in a nested pane', () => {
        const { container } = render(
            <svg data-part="stage">
                <svg data-part="left">
                    <Modal onClose={vi.fn()} />
                </svg>
                <svg data-part="right">
                    <g data-part="spindle" tabIndex={0} />
                </svg>
            </svg>,
        );
        const modal = container.querySelector<SVGElement>('[data-part="modal"]');
        const spindle = container.querySelector('[data-part="spindle"]');
        modal?.focus();
        fireEvent.keyDown(document, { key: 'Tab' });
        expect(document.activeElement).toBe(spindle);
        fireEvent.keyDown(document, { key: 'Tab' });
        expect(document.activeElement).toBe(modal);
    });

    it('should close on Escape', () => {
        const onClose = vi.fn();
        render(
            <svg>
                <Modal onClose={onClose} />
            </svg>,
        );
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });
});
