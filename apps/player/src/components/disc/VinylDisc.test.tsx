import { render } from '@testing-library/react';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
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

    /*
     * S-305：坑紋同反光係一張共用嘅圖（一個 <image>），喺圓標上面、唔跟圓標轉；
     * 碟面冇逐條坑紋嘅圈、冇模糊濾鏡
     */
    it('should lay one still groove-and-sheen image over the turning label', () => {
        const container = disc({ spinning: true });
        const cover = container.querySelector('[data-part="cover"]');
        const layers = container.querySelectorAll('[data-part="vinyl-layer"]');
        const label = container.querySelector('[data-part="label"]');
        expect(container.querySelector('[data-part="vinyl-base"]')).toHaveAttribute(
            'fill',
            'url(#rg-vinyl)',
        );
        expect(layers).toHaveLength(1);
        expect(layers[0]).toHaveAttribute('x', String(-ART));
        expect(layers[0]).toHaveAttribute('width', String(ART * 2));
        expect(layers[0]?.getAttribute('href')).toMatch(/^data:image[/]svg[+]xml/);
        expect(inside(cover, layers[0])).toBe(false);
        expect(label?.compareDocumentPosition(layers[0] as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(cover).toHaveAttribute('data-spinning', 'true');
    });

    it('should draw no live groove circles and no blur on the disc', () => {
        const container = disc();
        expect(container.querySelector('[data-part="grooves"]')).toBeNull();
        expect(container.querySelector('[data-part="sheen"]')).toBeNull();
        expect(container.querySelector('[filter*="sheen"]')).toBeNull();
    });

    it('should share the same groove image between discs of the same style', () => {
        const hrefOf = () =>
            disc().querySelector('[data-part="vinyl-layer"]')?.getAttribute('href');
        expect(hrefOf()).toBe(hrefOf());
    });

    // S-307：圖嘅大細跟呢部機（393 pt 闊、2x → 1024 px），同開 app 預先砌嗰張（VinylLayerWarmup）一樣
    it('should ask for the groove image at the raster size of this screen', () => {
        vi.stubGlobal('devicePixelRatio', 2);
        const container = render(
            <StageContext.Provider value={fitStage(393, 852)}>
                <svg>
                    <Disc
                        r={700}
                        layout={PHONE_LAYOUT}
                        discStyle={DISC_STYLE.VINYL_LABEL}
                        coverUrl={null}
                        accent="#2f8f57"
                        spinning={false}
                    />
                </svg>
            </StageContext.Provider>,
        ).container;
        vi.unstubAllGlobals();
        const href = container.querySelector('[data-part="vinyl-layer"]')?.getAttribute('href');
        expect(decodeURIComponent(href ?? '')).toContain('width="1024" height="1024"');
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

    it('should turn the cover but keep the faint groove-and-sheen image still', () => {
        const container = disc({ spinning: true });
        const turning = container.querySelector('[data-part="cover"]');
        const layer = container.querySelector('[data-part="vinyl-layer"]');
        expect(turning).toHaveAttribute('data-spinning', 'true');
        expect(inside(turning, container.querySelector('image'))).toBe(true);
        expect(layer).not.toBeNull();
        expect(inside(turning, layer)).toBe(false);
        expect(container.querySelector('[data-part="grooves"]')).toBeNull();
        expect(layer?.getAttribute('href')).not.toBe(
            renderDisc(DISC_STYLE.VINYL_LABEL)
                .querySelector('[data-part="vinyl-layer"]')
                ?.getAttribute('href'),
        );
    });
});
