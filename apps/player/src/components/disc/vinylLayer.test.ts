import { PHONE_LAYOUT } from '../../stage/layouts';
import { px } from '../svgNumber';
import { DISC_ART_RADIUS as ART } from './discArt';
import { DISC_STYLE } from './discStyle';
import { DESIGN_WIDTH, fitStage } from '../../stage/fitStage';
import { rasterPxFor, VINYL_LAYER, vinylLayerMarkup, vinylLayerRequest } from './vinylLayer';

const { discStyles } = PHONE_LAYOUT;
/** 放入呢份 document（jest-dom 嘅 matcher 只認同一個 window 嘅元素） */
const parse = (markup: string) => {
    const host = document.createElement('div');
    host.innerHTML = markup;
    return host.firstElementChild as Element;
};
const layerOf = (style: typeof DISC_STYLE.VINYL_LABEL | typeof DISC_STYLE.PICTURE_DISC) =>
    parse(vinylLayerMarkup(discStyles, style));

/*
 * S-305（Chromium 換碟 58 → 49／57 → 36 fps；用戶實機「轉碟有少少頓」）：坑紋同反光係靜止嘅，
 * 每款碟只砌一次做一張圖（一個 <image>），唔再喺每隻碟畫 61 個圈同模糊濾鏡。
 * S-306：鎖住坑紋條數（設計稿第 21 版補一 VINYL.rings 56 → 57 條幼圈 + 4 條闊圈）同反光
 */
describe('vinylLayerMarkup', () => {
    it('should draw the groove layer once at the art radius, ready to rasterise', () => {
        const svg = layerOf(DISC_STYLE.VINYL_LABEL);
        expect(svg.getAttribute('viewBox')).toBe(`${-ART} ${-ART} ${ART * 2} ${ART * 2}`);
        expect(svg.getAttribute('width')).toBe(String(VINYL_LAYER.maxRasterPx));
        expect(svg.getAttribute('height')).toBe(String(VINYL_LAYER.maxRasterPx));
    });

    it('should size the layer to the raster it is drawn into', () => {
        const svg = parse(vinylLayerMarkup(discStyles, DISC_STYLE.PICTURE_DISC, 1024));
        expect(svg.getAttribute('width')).toBe('1024');
        expect(svg.getAttribute('height')).toBe('1024');
    });

    // S-306：56 → 57 條一明一暗嘅幼圈，加 4 條「歌與歌之間」嘅闊圈
    it.each([DISC_STYLE.VINYL_LABEL, DISC_STYLE.PICTURE_DISC] as const)(
        'should keep 57 fine grooves and 4 wide gaps on the %s',
        (style) => {
            const grooves = layerOf(style).querySelectorAll('[data-part="grooves"] circle');
            const fine = [...grooves].filter((ring) => ring.getAttribute('stroke-width') === '2.3');
            const wide = [...grooves].filter((ring) => ring.getAttribute('stroke-width') === '5.5');
            expect(grooves).toHaveLength(61);
            expect(fine).toHaveLength(57);
            expect(wide).toHaveLength(4);
        },
    );

    it('should run the label grooves from 0.37 to 0.955 at full strength', () => {
        const rings = layerOf(DISC_STYLE.VINYL_LABEL).querySelectorAll(
            '[data-part="grooves"] circle',
        );
        expect(rings[0]).toHaveAttribute('r', String(px(ART * 0.37)));
        expect(rings[56]).toHaveAttribute('r', String(px(ART * 0.955)));
        expect(rings[0]).toHaveAttribute('stroke-opacity', '0.06');
        expect(rings[1]).toHaveAttribute('stroke-opacity', '0.24');
    });

    it('should run fainter picture-disc grooves from 0.2 to 0.945', () => {
        const rings = layerOf(DISC_STYLE.PICTURE_DISC).querySelectorAll(
            '[data-part="grooves"] circle',
        );
        expect(rings[0]).toHaveAttribute('r', String(px(ART * 0.2)));
        expect(rings[56]).toHaveAttribute('r', String(px(ART * 0.945)));
        expect(rings[0]).toHaveAttribute('stroke-opacity', '0.033');
        expect(rings[1]).toHaveAttribute('stroke-opacity', '0.132');
    });

    it('should blur four still sheen bands from the first groove to the edge', () => {
        const svg = layerOf(DISC_STYLE.VINYL_LABEL);
        const sheen = svg.querySelector('[data-part="sheen"]');
        const blur = svg.querySelector(`filter#${VINYL_LAYER.blurId} feGaussianBlur`);
        expect(sheen).toHaveAttribute('filter', `url(#${VINYL_LAYER.blurId})`);
        expect(sheen?.querySelectorAll('path')).toHaveLength(4);
        expect(blur).toHaveAttribute('stdDeviation', '16');
        expect(
            [...(sheen?.querySelectorAll('path') ?? [])].map((band) =>
                band.getAttribute('opacity'),
            ),
        ).toEqual(['0.14', '0.14', '0.224', '0.224']);
    });

    it('should draw the plain edge ring of the label record only', () => {
        const edge = (style: typeof DISC_STYLE.VINYL_LABEL | typeof DISC_STYLE.PICTURE_DISC) =>
            layerOf(style).querySelector('[data-part="vinyl-edge"]');
        expect(edge(DISC_STYLE.VINYL_LABEL)).toHaveAttribute('stroke', '#2a2a2a');
        expect(edge(DISC_STYLE.PICTURE_DISC)).toBeNull();
    });

    it.each([
        [DISC_STYLE.VINYL_LABEL, ART, ART * discStyles.vinylLabel.hole],
        [
            DISC_STYLE.PICTURE_DISC,
            ART * discStyles.pictureDisc.cover,
            ART * discStyles.pictureDisc.hole,
        ],
    ] as const)('should clip the %s layer to its ring', (style, outer, hole) => {
        const svg = layerOf(style);
        const clip = svg.querySelector(`clipPath#${VINYL_LAYER.clipId} path`);
        expect(clip?.getAttribute('d')).toContain(`M-${outer} 0`);
        expect(clip?.getAttribute('d')).toContain(`M-${hole} 0`);
        expect(svg.querySelector('g[clip-path]')).toHaveAttribute(
            'clip-path',
            `url(#${VINYL_LAYER.clipId})`,
        );
    });
});

/*
 * S-307：光柵大細跟裝置：主頁碟直徑（設計單位 × 舞台縮放 × dpr），向上取到 rasterStepPx 嘅倍數，最多 maxRasterPx。
 * S-308：iPhone 3x（393 pt 闊）主頁碟直徑 ≈ 1528 px，唔可以大過光柵，否則坑紋會模糊
 */
describe('rasterPxFor', () => {
    const IPHONE_PT = 393;
    const homeDiameter = PHONE_LAYOUT.disc.r * 2;
    const phoneUnit = fitStage(IPHONE_PT, 852).unit;

    it('should cover the home disc of an iPhone at 3x without going over the cap', () => {
        const needed = homeDiameter * (IPHONE_PT / DESIGN_WIDTH) * 3;
        expect(needed).toBeLessThanOrEqual(VINYL_LAYER.maxRasterPx);
        expect(rasterPxFor(homeDiameter, phoneUnit, 3)).toBeGreaterThanOrEqual(needed);
        expect(rasterPxFor(homeDiameter, phoneUnit, 3)).toBe(VINYL_LAYER.maxRasterPx);
    });

    it('should save memory on a 2x phone with a smaller raster that still covers the disc', () => {
        const size = rasterPxFor(homeDiameter, phoneUnit, 2);
        expect(size).toBe(1024);
        expect(size).toBeGreaterThanOrEqual(homeDiameter * phoneUnit * 2);
    });

    it('should round up to whole steps and never pass the cap', () => {
        const desktop = fitStage(1280, 800).unit;
        expect(rasterPxFor(homeDiameter, desktop, 2)).toBe(1280);
        expect(rasterPxFor(homeDiameter, desktop, 4)).toBe(VINYL_LAYER.maxRasterPx);
        expect(rasterPxFor(homeDiameter, 0.1, 1) % VINYL_LAYER.rasterStepPx).toBe(0);
        expect(rasterPxFor(homeDiameter, 0.1, 1)).toBeGreaterThan(0);
    });
});

describe('vinylLayerRequest', () => {
    it('should pair the markup with the raster size for this screen', () => {
        const unit = fitStage(393, 852).unit;
        const request = vinylLayerRequest(PHONE_LAYOUT, DISC_STYLE.VINYL_LABEL, unit, 2);
        expect(request).toEqual({
            markup: vinylLayerMarkup(discStyles, DISC_STYLE.VINYL_LABEL, 1024),
            size: 1024,
        });
    });
});
