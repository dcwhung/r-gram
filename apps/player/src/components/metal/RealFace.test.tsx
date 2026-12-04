import { render } from '@testing-library/react';
import { SHARED_FILTERS } from '../textures/realFilters';
import { RealDrop, RealFace } from './RealFace';
import { RealGradients } from './RealGradients';
import { REAL_DEF } from './realDefIds';

const K = 2;
const DROP = { dx: 2.5, dy: 4.5, blur: 7, color: 'rgba(60,50,30,.3)' };

/* CR-019 T-143（設計稿第 25 版 realDrop()、realFace()、REAL_DEFS） */
describe('RealDrop', () => {
    const drop = () =>
        render(
            <svg>
                <RealDrop cx={100} cy={200} r={30} drop={DROP} k={K} />
            </svg>,
        ).container.querySelector('circle');

    it('should fall to the bottom left: light at the top right', () => {
        const circle = drop();
        expect(circle).toHaveAttribute('cx', '95');
        expect(circle).toHaveAttribute('cy', '209');
        expect(circle).toHaveAttribute('r', '30');
        expect(circle).toHaveAttribute('fill', DROP.color);
    });

    it('should blur by half the CSS blur, scaled to design units, through a shared filter', () => {
        expect(drop()).toHaveAttribute('filter', 'url(#rsb-7)');
    });

    it('should add its blur filter to the shared defs only once', () => {
        render(
            <svg>
                <RealDrop cx={0} cy={0} r={10} drop={DROP} k={K} />
                <RealDrop cx={50} cy={0} r={10} drop={DROP} k={K} />
            </svg>,
        );
        expect(SHARED_FILTERS.list().filter(({ id }) => id === 'rsb-7')).toHaveLength(1);
    });
});

describe('RealFace', () => {
    const face = (sunk?: boolean) =>
        render(
            <svg>
                <RealFace cx={10} cy={20} r={38} k={K} sunk={sunk} />
            </svg>,
        ).container;

    it('should draw brushed aluminium from the shared texture, never an inline image', () => {
        const container = face();
        expect(container.querySelector('use')).toHaveAttribute('href', '#rt-alu');
        expect(container.innerHTML).not.toContain('data:');
    });

    it('should add the top-right sheen and a raised rim', () => {
        const fills = [...face().querySelectorAll('circle')].map((c) => c.getAttribute('fill'));
        expect(fills).toContain(`url(#${REAL_DEF.hi})`);
        const strokes = [...face().querySelectorAll('circle')].map((c) => c.getAttribute('stroke'));
        expect(strokes).toContain(`url(#${REAL_DEF.rim})`);
    });

    it('should turn the rim round when sunk', () => {
        const strokes = [...face(true).querySelectorAll('circle')].map((c) =>
            c.getAttribute('stroke'),
        );
        expect(strokes).toContain(`url(#${REAL_DEF.sunk})`);
        expect(strokes).not.toContain(`url(#${REAL_DEF.rim})`);
    });
});

describe('RealGradients', () => {
    it('should define every gradient the metal parts use', () => {
        const { container } = render(
            <svg>
                <defs>
                    <RealGradients />
                </defs>
            </svg>,
        );
        Object.values(REAL_DEF).forEach((id) => {
            expect(container.querySelector(`[id="${id}"]`)).not.toBeNull();
        });
    });
});
