import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { HubCap } from './HubCap';
import { HUB_KIND } from './hubKind';

const renderCap = (hubKind?: (typeof HUB_KIND)[keyof typeof HUB_KIND]) =>
    render(
        <svg>
            <HubCap layout={PHONE_LAYOUT} hubKind={hubKind} />
        </svg>,
    ).container;

/* T-119（D124；設計稿第 21 版補一 hubCap()）：細唱片機中間嗰粒掣嘅身，冇 icon */
describe('HubCap', () => {
    it('should draw the record weight at the disc centre for the vinyl records', () => {
        const cap = renderCap().querySelector('[data-part="weight"]');
        expect(cap).toHaveAttribute('transform', 'translate(940 1196)');
        expect(cap?.querySelector('[data-part="weight-inlay"]')).not.toBeNull();
        expect(cap?.querySelector('[data-part="play"]')).toBeNull();
    });

    it('should draw the version 20 clamp behind the CD switch', () => {
        const container = renderCap(HUB_KIND.CLAMP);
        expect(container.querySelector('[data-part="clamp"]')).toHaveAttribute(
            'transform',
            'translate(940 1196)',
        );
        expect(container.querySelector('[data-part="weight"]')).toBeNull();
    });
});
