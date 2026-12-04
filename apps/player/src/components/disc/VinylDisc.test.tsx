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
     * T-144（CR-019 D167；設計稿第 25 版 vinylLabelArtReal()；C7）：坑紋、分軌、扇形反光、內圈光面係 T-141 嘅
     * `vinyl` 紋理（共用 defs 嘅一張點陣，用 <use> 引用），喺圓標下面、唔跟圓標轉；圓標跟碟轉。
     * 碟面冇逐條坑紋嘅圈、冇模糊濾鏡、冇 data URL（碟轉唔使逐格重畫坑紋）
     */
    it('should lay the still vinyl texture under the turning label', () => {
        const container = disc({ spinning: true });
        const cover = container.querySelector('[data-part="cover"]');
        const texture = container.querySelector('[data-part="vinyl-texture"] use');
        expect(texture).toHaveAttribute('href', '#rt-vinyl');
        expect(texture).toHaveAttribute('transform', `translate(0 0) scale(${ART})`);
        expect(inside(cover, texture)).toBe(false);
        expect(texture?.compareDocumentPosition(cover as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
        expect(cover).toHaveAttribute('data-spinning', 'true');
    });

    it('should draw no live groove circles, no old layer and no blur on the disc', () => {
        const container = disc();
        expect(container.querySelector('[data-part="grooves"]')).toBeNull();
        expect(container.querySelector('[data-part="sheen"]')).toBeNull();
        expect(container.querySelector('[data-part="vinyl-layer"]')).toBeNull();
        expect(container.querySelector('[data-part="vinyl-base"]')).toBeNull();
        const filtered = [...container.querySelectorAll('[filter]')];
        expect(filtered.map((node) => node.getAttribute('data-part'))).toEqual(['shadow']);
        expect(container.innerHTML).not.toContain('data:');
    });

    /*
     * 設計稿：圓標邊外 1.2 預覽 px 一條粗 2、0.6 嘅黑圈，模糊 1.5（× ART／254.7）。app 用放射漸變畫同一個橫切面
     *（碟疊入面嘅碟唔可以有模糊濾鏡，T-131）
     */
    it('should cast the label shadow with a radial gradient instead of a blur', () => {
        const container = disc();
        const k = ART / 254.7;
        const shadow = container.querySelector('[data-part="label-shadow"]');
        const id = shadow?.getAttribute('fill')?.match(/^url\(#(.+)\)$/)?.[1] ?? '';
        const gradient = container.querySelector(`radialGradient[id="${id}"]`);
        const stops = [...(gradient?.querySelectorAll('stop') ?? [])].map((stop) => [
            Number(stop.getAttribute('offset')),
            Number(stop.getAttribute('stop-opacity')),
        ]);
        const reach = ART * vinylLabel.label + (1.2 + 1 + 4.5) * k;
        expect(gradient).toHaveAttribute('gradientUnits', 'userSpaceOnUse');
        expect(Number(shadow?.getAttribute('r'))).toBeCloseTo(reach, 0);
        expect(stops.at(0)?.[1]).toBeLessThan(0.01);
        expect(stops.at(-1)?.[1]).toBeLessThan(0.01);
        const peak = stops.reduce((best, stop) => ((stop[1] ?? 0) > (best[1] ?? 0) ? stop : best));
        expect(peak[1]).toBeCloseTo(0.297, 2);
        expect((peak[0] ?? 0) * reach).toBeCloseTo(ART * vinylLabel.label + 1.2 * k, 0);
    });

    it('should edge the label with a sunken ring and a dark line', () => {
        const rings = disc().querySelectorAll('[data-part="label-rim"] circle');
        const labelR = ART * vinylLabel.label;
        expect(rings[0]).toHaveAttribute('stroke', 'url(#rs-sunk)');
        expect(rings[0]).toHaveAttribute('stroke-opacity', '0.5');
        expect(Number(rings[0]?.getAttribute('r'))).toBeCloseTo(labelR - 0.3 * (ART / 254.7), 1);
        expect(rings[1]).toHaveAttribute('stroke', '#000');
        expect(rings[1]).toHaveAttribute('stroke-opacity', '0.85');
        expect(Number(rings[1]?.getAttribute('r'))).toBeCloseTo(labelR, 1);
    });

    it('should catch the light on the rim and close it with a black line', () => {
        const rings = disc().querySelectorAll('[data-part="vinyl-rim"] circle');
        expect(rings[0]).toHaveAttribute('stroke', '#fff');
        expect(rings[0]).toHaveAttribute('stroke-opacity', '0.16');
        expect(Number(rings[0]?.getAttribute('r'))).toBeCloseTo(ART - 0.8 * (ART / 254.7), 1);
        expect(rings[1]).toHaveAttribute('stroke', '#000');
        expect(rings[1]).toHaveAttribute('r', String(ART));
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

    // S-307：圖嘅大細跟呢部機（393 pt 闊、2x → 1024 px），同開 app 預先砌嗰張（VinylLayerWarmup）一樣
    it('should ask for the groove image at the raster size of this screen', () => {
        vi.stubGlobal('devicePixelRatio', 2);
        const container = render(
            <StageContext.Provider value={fitStage(393, 852)}>
                <svg>
                    <Disc
                        r={700}
                        layout={PHONE_LAYOUT}
                        discStyle={DISC_STYLE.PICTURE_DISC}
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

    it('should share the same groove image between picture discs', () => {
        const hrefOf = () =>
            disc().querySelector('[data-part="vinyl-layer"]')?.getAttribute('href');
        expect(hrefOf()).toBe(hrefOf());
    });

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
        expect(layer?.getAttribute('href')).toMatch(/^data:image[/]svg[+]xml/);
    });
});
