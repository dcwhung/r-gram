import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Platter } from './Platter';
import { platterShadowExtent } from './platterShadow';

const renderPlatter = () =>
    render(
        <svg>
            <Platter layout={PHONE_LAYOUT} />
        </svg>,
    ).container;

/*
 * T-119（Functional Spec D124；設計稿第 21 版補一 platter()、spindlePin()）：轉盤正中一支鋼中軸，
 * 剛好穿過黑膠嘅細孔；壓碟淡出（字母盤開住）就見到
 */
/*
 * T-144（CR-019 D167；設計稿第 25 版 platterReal()）：唱盤邊係 T-141 嘅 `platter` 紋理（拉絲錐形漸變、幼紋、
 * 邊唇；共用 defs 一張點陣），下面兩層落影向左下（光源喺右上）：暖色好散一層、黑色細一層
 */
describe('Platter (realistic)', () => {
    it('should lay the shared platter texture over the whole platter', () => {
        const container = renderPlatter();
        const texture = container.querySelector('use[href="#rt-platter"]');
        expect(texture).toHaveAttribute('transform', 'translate(940 1196) scale(716)');
        expect(container.querySelector('use[href="#rg-lathe"]')).toBeNull();
        expect(texture?.getAttribute('href')).not.toContain('data:');
    });

    /*
     * 兩層落影（設計稿 realDrop()）係一張預先砌好嘅圖，唔係即場模糊濾鏡：碟面範圍重畫時（WebKit 逐格畫轉緊嘅圓標）
     * 唔使每格再模糊一個 stdDeviation 約 47 嘅大圓
     */
    it('should drop the shadows as one still image under the texture, with no blur', () => {
        const container = renderPlatter();
        const shadow = container.querySelector('[data-part="platter-shadow"]');
        const extent = platterShadowExtent(PHONE_LAYOUT);
        expect(shadow?.tagName.toLowerCase()).toBe('image');
        expect(shadow).toHaveAttribute('x', String(940 - extent));
        expect(shadow).toHaveAttribute('y', String(1196 - extent));
        expect(shadow).toHaveAttribute('width', String(extent * 2));
        const filtered = [...container.querySelectorAll('[filter]')];
        const pin = container.querySelector('[data-part="spindle-pin"]');
        expect(filtered.every((node) => pin?.contains(node))).toBe(true);
        const texture = container.querySelector('use[href="#rt-platter"]');
        expect(shadow?.compareDocumentPosition(texture as Node)).toBe(
            Node.DOCUMENT_POSITION_FOLLOWING,
        );
    });
});

describe('Platter', () => {
    it('should stand a steel spindle pin at the centre of the platter', () => {
        const pin = renderPlatter().querySelector('[data-part="spindle-pin"]');
        const steel = pin?.querySelector('[data-part="pin-steel"]');
        expect(steel).toHaveAttribute('cx', '940');
        expect(steel).toHaveAttribute('cy', '1196');
        expect(steel).toHaveAttribute('r', String(PHONE_LAYOUT.spindlePin * 0.85));
        expect(steel).toHaveAttribute('fill', 'url(#rg-ball)');
        expect(steel).toHaveAttribute('stroke', '#4d4f55');
    });

    it('should light the pin from the top left', () => {
        const glint = renderPlatter().querySelector('[data-part="pin-glint"]');
        expect(Number(glint?.getAttribute('cx'))).toBeLessThan(940);
        expect(Number(glint?.getAttribute('cy'))).toBeLessThan(1196);
        expect(glint).toHaveAttribute('fill', '#fff');
    });
});
