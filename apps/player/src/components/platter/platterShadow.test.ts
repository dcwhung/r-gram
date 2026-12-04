import { PHONE_LAYOUT } from '../../stage/layouts';
import { PLATTER_SHADOW, platterShadowExtent, platterShadowRequest } from './platterShadow';

const parse = (markup: string) => {
    const host = document.createElement('div');
    host.innerHTML = markup;
    return host.firstElementChild as Element;
};

/*
 * T-144（設計稿第 25 版 platterReal()）：唱盤兩層落影向左下（光源喺右上）：暖色好散一層、黑色細一層。
 * 唱盤唔郁，所以砌一次做圖（同 T-131 碟嘅落影圖一樣），唔喺舞台即場模糊
 */
describe('platterShadowRequest', () => {
    const k = PHONE_LAYOUT.platter.r / 260.7;
    const request = platterShadowRequest(PHONE_LAYOUT, 1536);
    const svg = parse(request.markup);
    const circles = svg.querySelectorAll('circle');
    const extent = platterShadowExtent(PHONE_LAYOUT);

    it('should centre the image on the platter and reach past the farthest blur', () => {
        expect(svg.getAttribute('viewBox')).toBe(
            `${-extent} ${-extent} ${extent * 2} ${extent * 2}`,
        );
        // 暖色嗰層：位移 18k、stdDeviation 17k，尾巴 3σ
        expect(extent).toBeGreaterThanOrEqual(PHONE_LAYOUT.platter.r + 18 * k + 3 * 17 * k - 1);
    });

    it('should drop a wide warm shadow and a tight black one to the bottom left', () => {
        expect(circles).toHaveLength(2);
        expect(Number(circles[0]?.getAttribute('cx'))).toBeCloseTo(-12 * k, 1);
        expect(Number(circles[0]?.getAttribute('cy'))).toBeCloseTo(18 * k, 1);
        expect(circles[0]).toHaveAttribute('fill', '#3c301c');
        expect(circles[0]).toHaveAttribute('opacity', '0.3');
        expect(Number(circles[1]?.getAttribute('cx'))).toBeCloseTo(-3 * k, 1);
        expect(Number(circles[1]?.getAttribute('cy'))).toBeCloseTo(6 * k, 1);
        expect(circles[1]).toHaveAttribute('fill', '#000');
        expect(circles[1]).toHaveAttribute('opacity', '0.24');
        circles.forEach((circle) => expect(circle).toHaveAttribute('r', '716'));
    });

    it('should blur each layer by half its CSS blur', () => {
        const blurs = [...svg.querySelectorAll('feGaussianBlur')].map((blur) =>
            blur.getAttribute('stdDeviation'),
        );
        expect(blurs).toEqual(['46.7', '12.4']);
    });

    it('should rasterise at a quarter of the disc raster density, as the shadow is soft', () => {
        const disc = PHONE_LAYOUT.disc.r;
        expect(request.size).toBe(Math.ceil(((1536 * extent) / disc) * PLATTER_SHADOW.rasterScale));
        expect(svg.getAttribute('width')).toBe(String(request.size));
    });
});
