import { render } from '@testing-library/react';
import { SPLIT_DECK } from '../../stage/layouts/duoSplit';
import { PHONE_LAYOUT } from '../../stage/layouts/phone';
import { hubClearRadius } from '../arc-list/ArcParts';
import { px } from '../svgNumber';
import { BookletVeil, type VeilShape } from './BookletParts';

const TOP = -20;
const HEIGHT = 1600;

const veilPath = (shape: VeilShape) => {
    const { container } = render(
        <svg>
            <BookletVeil
                layout={PHONE_LAYOUT}
                top={TOP}
                height={HEIGHT}
                onClose={vi.fn()}
                shape={shape}
            />
        </svg>,
    );
    return container.querySelector('[data-part="booklet-veil"]')?.getAttribute('d') ?? '';
};

/* S-892（T-095）：Duo 打開・橫左屏歌書嘅暗層蓋成個舞台（右邊伸過摺位同右屏），個窿喺右屏唱片夾 */
describe('BookletVeil shape', () => {
    it('should reach the given right edge', () => {
        expect(veilPath({ hole: false, right: 2220 })).toBe(`M0 ${TOP}H2220V${TOP + HEIGHT}H0z`);
    });

    it('should cut the spindle hole of another layout, moved across', () => {
        const dx = 1140;
        const clear = hubClearRadius(SPLIT_DECK);
        const d = veilPath({ hole: false, right: 2220, holeFrom: { layout: SPLIT_DECK, dx } });
        expect(d).toContain(`zM${px(SPLIT_DECK.disc.x + dx - clear)} ${SPLIT_DECK.disc.y}a`);
    });

    it('should keep the phone veil as it was', () => {
        const d = veilPath({});
        expect(d.startsWith(`M0 ${TOP}H1080V${TOP + HEIGHT}H0z`)).toBe(true);
        expect(d).toContain(`M${px(PHONE_LAYOUT.disc.x - hubClearRadius(PHONE_LAYOUT))} `);
    });
});
