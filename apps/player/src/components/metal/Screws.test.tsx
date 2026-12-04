import { render } from '@testing-library/react';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { REAL_DEF } from './realDefIds';
import { Screws } from './Screws';

const screws = () =>
    [
        ...render(
            <svg>
                <Screws points={LAYOUT.screws.points} />
            </svg>,
        ).container.querySelectorAll('[data-part="screw"]'),
    ] as SVGGElement[];

const SCREW_R = 11;

/* CR-019 T-143（D167；設計稿第 25 版 screwsReal()）：圓頂 + 一字坑；光喺右上，影落左下 */
describe('Screws', () => {
    it('should draw a domed screw at each point', () => {
        const all = screws();
        expect(all).toHaveLength(LAYOUT.screws.points.length);
        all.forEach((screw) => {
            const dome = [...screw.querySelectorAll('circle')].find(
                (circle) => circle.getAttribute('fill') === `url(#${REAL_DEF.screw})`,
            );
            expect(dome).toHaveAttribute('r', String(SCREW_R));
        });
    });

    it('should turn each slot its own way (35°, −28°, −40°)', () => {
        const turns = screws().map((screw) => screw.querySelector('g')?.getAttribute('transform'));
        const [first, second, third] = LAYOUT.screws.points;
        expect(turns).toEqual([
            `translate(${first?.x} ${first?.y}) rotate(35)`,
            `translate(${second?.x} ${second?.y}) rotate(-28)`,
            `translate(${third?.x} ${third?.y}) rotate(-40)`,
        ]);
    });

    it('should cut the slot with a highlight on its lower edge', () => {
        const shine = screws()[0]?.querySelector('[data-part="screw-shine"]');
        expect(shine).toHaveAttribute('stroke', '#fff');
        expect(Number(shine?.getAttribute('d')?.split(' ')[1]?.split('H')[0])).toBeGreaterThan(0);
    });

    it('should drop its shadow to the bottom left', () => {
        const [screw] = screws();
        const [point] = LAYOUT.screws.points;
        const drop = screw?.querySelector('[data-part="real-drop"]');
        expect(Number(drop?.getAttribute('cx'))).toBeLessThan(point?.x ?? 0);
        expect(Number(drop?.getAttribute('cy'))).toBeGreaterThan(point?.y ?? 0);
    });
});
