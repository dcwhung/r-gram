import { fireEvent, render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../stage/layouts';
import { DiscFace, type DiscFaceSkip } from './DiscFace';

/** pressable 嘅 pointercancel（清「停用時㩒落」記錄，B-088 ⑤）有冇被叫（B-136） */
const pressCancel = vi.hoisted(() => vi.fn());

vi.mock('../components/pressable', async (importOriginal) => {
    const actual = await importOriginal<typeof import('../components/pressable')>();
    return {
        pressable: (...args: Parameters<typeof actual.pressable>) => {
            const press = actual.pressable(...args);
            return {
                ...press,
                onPointerCancel: (event: Parameters<typeof press.onPointerCancel>[0]) => {
                    pressCancel();
                    press.onPointerCancel(event);
                },
            };
        },
    };
});

const skipOf = (): DiscFaceSkip => ({
    canSkip: true,
    onPointerDown: vi.fn(),
    onPointerMove: vi.fn(),
    onPointerUp: vi.fn(),
    onPointerCancel: vi.fn(),
    takeClick: () => false,
    onKeyDown: () => false,
});

const renderFace = (skip?: DiscFaceSkip) => {
    const { container } = render(
        <svg>
            <DiscFace layout={PHONE_LAYOUT} onPress={vi.fn()} skip={skip} />
        </svg>,
    );
    const face = container.querySelector('[data-part="disc-face"]');
    if (!face) throw new Error('disc-face not rendered');
    return face;
};

describe('DiscFace', () => {
    beforeEach(() => pressCancel.mockClear());

    it('should call both the skip and the pressable pointercancel when skip is given', () => {
        const skip = skipOf();
        fireEvent.pointerCancel(renderFace(skip));
        expect(skip.onPointerCancel).toHaveBeenCalledTimes(1);
        expect(pressCancel).toHaveBeenCalledTimes(1);
    });

    it('should call the pressable pointercancel when there is no skip', () => {
        fireEvent.pointerCancel(renderFace());
        expect(pressCancel).toHaveBeenCalledTimes(1);
    });
});
