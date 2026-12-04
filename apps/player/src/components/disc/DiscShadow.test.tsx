import { render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { Disc } from './Disc';
import { DISC_ART_RADIUS as ART } from './discArt';
import { DISC_STYLE, type DiscStyle } from './discStyle';
import { SHADOW_LAYER } from './shadowLayer';

const renderDisc = (discStyle: DiscStyle, stillShadow?: boolean) =>
    render(
        <svg>
            <Disc
                r={700}
                layout={PHONE_LAYOUT}
                discStyle={discStyle}
                coverUrl={null}
                accent="#2f8f57"
                spinning={false}
                stillShadow={stillShadow}
            />
        </svg>,
    ).container;

/*
 * T-131（用戶 2026-12-03：iPhone 15 轉碟仲有少少頓）：碟疊入面每隻碟嘅落影（模糊嘅環）係每款一樣嘅一張共用圖，
 * 唔再每隻碟一個模糊濾鏡（碟郁嗰陣 WebKit 每格都要重新模糊）。其他地方（細唱片機等）照舊
 */
describe('Disc shadow', () => {
    it.each([DISC_STYLE.VINYL_LABEL, DISC_STYLE.PICTURE_DISC])(
        'should draw a stack %s shadow from the shared still image, with no blur',
        (style) => {
            const container = renderDisc(style, true);
            const shadow = container.querySelector('[data-part="shadow"]');
            const extent = ART + SHADOW_LAYER.margin;
            expect(shadow?.tagName.toLowerCase()).toBe('image');
            expect(shadow?.getAttribute('href')).toMatch(/^data:image[/]svg[+]xml/);
            expect(shadow).toHaveAttribute('x', String(-extent));
            expect(shadow).toHaveAttribute('width', String(extent * 2));
            expect(container.querySelector('[filter]')).toBeNull();
        },
    );

    // T-146（設計稿第 25 版 discShadeReal）：碟貼住唱盤，影細而實（模糊約 2.9、0.65）
    it('should keep the blurred vector shadow elsewhere, tight and dark', () => {
        const shadow = renderDisc(DISC_STYLE.VINYL_LABEL).querySelector('[data-part="shadow"]');
        expect(shadow?.tagName.toLowerCase()).toBe('path');
        expect(shadow).toHaveAttribute('transform', 'translate(-2.4 4.3)');
        expect(shadow).toHaveAttribute('filter', 'url(#rsb-2_9)');
        expect(shadow).toHaveAttribute('opacity', '0.65');
    });

    it('should keep the CD switch drawn as today', () => {
        const shadow = renderDisc(DISC_STYLE.CD, true).querySelector('[data-part="shadow"]');
        expect(shadow?.tagName.toLowerCase()).toBe('path');
    });
});
