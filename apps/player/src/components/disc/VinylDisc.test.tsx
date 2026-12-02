import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Disc } from './Disc';
import { DISC_ART_RADIUS as ART } from './discArt';
import { DISC_STYLE, type DiscStyle } from './discStyle';

type DiscProps = Parameters<typeof Disc>[0];

const renderDisc = (discStyle: DiscStyle, props: Partial<DiscProps> = {}) =>
    render(
        <svg>
            <Disc
                r={700}
                layout={PHONE_LAYOUT}
                discStyle={discStyle}
                coverUrl="https://api.example/img/abc.webp"
                accent="#2f8f57"
                spinning={false}
                {...props}
            />
        </svg>,
    ).container;

const { vinylLabel, pictureDisc } = PHONE_LAYOUT.discStyles;
const inside = (outer: Element | null | undefined, inner: Element | null | undefined) =>
    Boolean(outer && inner && outer.contains(inner));

/* T-119（Functional Spec D123；設計稿第 21 版補一、補二 vinylLabelArt()、pictureDiscArt()） */
describe('Disc pressed as a vinyl record with a centre label', () => {
    const disc = (props: Partial<DiscProps> = {}) => renderDisc(DISC_STYLE.VINYL_LABEL, props);

    it('should mark the art with its style', () => {
        expect(disc().querySelector('[data-part="disc-art"]')).toHaveAttribute(
            'data-style',
            DISC_STYLE.VINYL_LABEL,
        );
    });

    it('should punch only a small hole that fits the spindle pin', () => {
        const clip = disc().querySelector('[data-part="disc-clip"] path');
        expect(clip).toHaveAttribute('clip-rule', 'evenodd');
        expect(clip?.getAttribute('d')).toContain('M-500 0');
        expect(clip?.getAttribute('d')).toContain(`M-${ART * vinylLabel.hole} 0`);
    });

    it('should shrink the cover into a label a third of the disc radius', () => {
        const container = disc();
        const label = container.querySelector('[data-part="label"]');
        expect(label).toHaveAttribute('transform', 'scale(0.3333)');
        expect(inside(label, container.querySelector('[data-part="cover"]'))).toBe(true);
        expect(inside(label, container.querySelector('image'))).toBe(true);
    });

    it('should draw black grooves and keep the sheen still while the label turns', () => {
        const container = disc({ spinning: true });
        const cover = container.querySelector('[data-part="cover"]');
        const sheen = container.querySelector('[data-part="sheen"]');
        expect(container.querySelector('[data-part="vinyl-base"]')).toHaveAttribute(
            'fill',
            'url(#rg-vinyl)',
        );
        expect(container.querySelectorAll('[data-part="grooves"] circle').length).toBeGreaterThan(
            50,
        );
        expect(sheen).toHaveAttribute('filter', 'url(#rg-sheen-blur)');
        expect(inside(cover, sheen)).toBe(false);
        expect(cover).toHaveAttribute('data-spinning', 'true');
    });

    it('should drop its shadow as a ring with the small hole', () => {
        const shadow = disc().querySelector('[data-part="shadow"]');
        expect(shadow?.getAttribute('d')).toContain(`M-${ART * vinylLabel.hole} 0`);
    });

    // 設計稿第 21 版補一：Favourites 碟用紅色圓標，圓標上係 logo（FAV_LABEL）
    it('should put the logo on a red label for the Favourites disc', () => {
        const container = disc({ favourites: true, coverUrl: null });
        const face = container.querySelector('[data-part="favourites-face"]');
        const logo = PHONE_LAYOUT.favouritesLabel;
        const width = ART * logo.width;
        expect(face?.querySelector('circle')).toHaveAttribute('fill', '#b3192f');
        expect(Number(face?.querySelector('image')?.getAttribute('width'))).toBeCloseTo(width, 0);
        expect(Number(face?.querySelector('image')?.getAttribute('y'))).toBeCloseTo(
            ART * logo.centreY - (width * logo.aspect) / 2,
            0,
        );
        expect(inside(container.querySelector('[data-part="label"]'), face)).toBe(true);
    });
});

describe('Disc pressed as a picture disc', () => {
    const disc = (props: Partial<DiscProps> = {}) => renderDisc(DISC_STYLE.PICTURE_DISC, props);
    const cover = ART * pictureDisc.cover;

    it('should lay the cover over the whole disc up to the dark rim, with a small hole', () => {
        const clip = disc().querySelector('[data-part="disc-clip"] path');
        expect(clip?.getAttribute('d')).toContain(`M-${cover} 0`);
        expect(clip?.getAttribute('d')).toContain(`M-${ART * pictureDisc.hole} 0`);
    });

    // 補二：圖案黑膠加一圈深色碟邊，淺色封面喺白色底都見到碟嘅輪廓
    it('should ring the cover with a dark vinyl rim', () => {
        const rim = disc().querySelector('[data-part="picture-rim"]');
        expect(rim).toHaveAttribute('stroke', pictureDisc.rim.fill);
        expect(rim).toHaveAttribute('r', String((ART + cover) / 2));
        expect(rim).toHaveAttribute('stroke-width', String(ART - cover));
    });

    it('should turn the cover but keep the faint grooves and sheen still', () => {
        const container = disc({ spinning: true });
        const turning = container.querySelector('[data-part="cover"]');
        expect(turning).toHaveAttribute('data-spinning', 'true');
        expect(inside(turning, container.querySelector('image'))).toBe(true);
        expect(inside(turning, container.querySelector('[data-part="sheen"]'))).toBe(false);
        expect(inside(turning, container.querySelector('[data-part="grooves"]'))).toBe(false);
    });
});
