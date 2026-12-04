import { PHONE_LAYOUT } from '../../stage/layouts';
import { DISC_ART, DISC_ART_RADIUS as ART } from './discArt';
import { DISC_STYLE } from './discStyle';
import { SHADOW_LAYER, shadowLayerRequest } from './shadowLayer';

const parse = (markup: string) => {
    const host = document.createElement('div');
    host.innerHTML = markup;
    return host.firstElementChild as Element;
};

/*
 * T-131：碟嘅落影（模糊嘅環，向下少少）每款碟都一樣，砌一次做圖；碟疊入面嘅碟唔再每隻畫模糊濾鏡。
 * 落影向外散，所以圖嘅範圍比碟大 margin；模糊嘅圖解像度低啲都睇唔出（rasterScale）
 */
describe('shadowLayerRequest', () => {
    const request = shadowLayerRequest(PHONE_LAYOUT, DISC_STYLE.VINYL_LABEL, 1536);
    const svg = parse(request.markup);

    it('should cover the disc plus the spread of the blur', () => {
        const extent = ART + SHADOW_LAYER.margin;
        expect(svg.getAttribute('viewBox')).toBe(
            `${-extent} ${-extent} ${extent * 2} ${extent * 2}`,
        );
        const { x, y } = DISC_ART.shadowOffset;
        expect(SHADOW_LAYER.margin).toBeGreaterThanOrEqual(
            3 * SHADOW_LAYER.blur + Math.max(Math.abs(x), Math.abs(y)),
        );
    });

    /*
     * T-142（CR-019 R8；設計稿第 25 版 discShadeReal）：光源喺右上，落影向左下。
     * T-144：碟貼住唱盤，影細而實：預覽 blur 3px（stdDeviation 1.5 × ART／254.7 ≈ 2.9）、不透明度 0.65
     */
    it('should draw the tight ring of the vinyl hole, dropped to the bottom left', () => {
        const ring = svg.querySelector('path');
        expect(ring).toHaveAttribute('fill-rule', 'evenodd');
        expect(ring).toHaveAttribute('opacity', '0.65');
        expect(ring).toHaveAttribute('transform', 'translate(-2.4 4.3)');
        expect(DISC_ART.shadowOffset.x).toBeLessThan(0);
        expect(DISC_ART.shadowOffset.y).toBeGreaterThan(0);
        expect(ring?.getAttribute('d')).toContain(`M-${ART} 0`);
        expect(ring?.getAttribute('d')).toContain(
            `M-${ART * PHONE_LAYOUT.discStyles.vinylLabel.hole} 0`,
        );
        expect(svg.querySelector('feGaussianBlur')).toHaveAttribute('stdDeviation', '2.9');
    });

    // T-144：影邊硬咗，¼ 解像度會再糊約 3 單位；用 ½
    it('should rasterise at half the disc raster, fine enough for the tight edge', () => {
        expect(SHADOW_LAYER.rasterScale).toBe(0.5);
        expect(request.size).toBe(Math.ceil(1536 * SHADOW_LAYER.rasterScale));
        expect(svg.getAttribute('width')).toBe(String(request.size));
    });

    it('should key each style on its own hole', () => {
        const picture = shadowLayerRequest(PHONE_LAYOUT, DISC_STYLE.PICTURE_DISC, 1536);
        expect(picture.markup).toContain(`M-${ART * PHONE_LAYOUT.discStyles.pictureDisc.hole} 0`);
    });
});
