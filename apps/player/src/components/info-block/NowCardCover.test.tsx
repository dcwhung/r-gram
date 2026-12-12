import { fireEvent, render } from '@testing-library/react';
import { DUO_OPEN_PORTRAIT } from '../../stage/layouts/duoOpenPortrait';
import { resetCoverFailures } from '../disc/coverFailures';
import { DISC_STYLE } from '../disc/discStyle';
import { DEF, ref } from '../metal/defIds';
import type { RotateCoverView } from '../rotate-notice/RotateCover';
import { NowCardCover } from './NowCardCover';

/*
 * T-167c：機蓋歌資訊卡嘅正方專輯圖（Duo 設計稿 nowCard()：圓角 6、落影 translate(−8 18) 0.28 fShadowL、斜光澤）。
 * 圖跟橫向提示頁（RotateCover，CR-025）：有封面顯示封面；冇封面或者載入失敗 = 碟嘅圓標樣式；Favourites 冇圓標 = 專輯色塊
 */
const ACCENT = '#c8243a';
const COVER = 'https://img.example/cover.webp';
const card = DUO_OPEN_PORTRAIT.nowCard;
const BOX = { x: 74, y: 340, size: 280 };

const look = (overrides: Partial<RotateCoverView> = {}): RotateCoverView => ({
    coverUrl: null,
    thumbUrl: null,
    accent: ACCENT,
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: { category: 'album', title: 'Apollo 18', hasCover: false },
    ...overrides,
});

const draw = (view: RotateCoverView) =>
    render(
        <svg>
            <NowCardCover look={view} cover={card.cover} box={BOX} />
        </svg>,
    ).container;

const part = (container: Element, name: string) =>
    container.querySelector<SVGElement>(`[data-part="${name}"]`);

afterEach(resetCoverFailures);

describe('NowCardCover', () => {
    it('should round the square by 6 on the accent colour', () => {
        const container = draw(look({ identity: null }));
        const frame = part(container, 'now-card-cover-frame');
        expect(frame).toHaveAttribute('rx', '6');
        expect(frame).toHaveAttribute('fill', ACCENT);
    });

    it('should drop a soft shadow to the lower left', () => {
        const shadow = part(draw(look()), 'now-card-cover-shadow');
        expect(shadow).toHaveAttribute('transform', 'translate(-8 18)');
        expect(shadow).toHaveAttribute('opacity', '0.28');
        expect(shadow).toHaveAttribute('filter', ref(DEF.shadowLarge));
    });

    it('should lay the sheen over the art', () => {
        expect(part(draw(look()), 'now-card-cover-sheen')).toHaveAttribute('fill', ref(DEF.sheen));
    });

    it('should show the cover image filling the square', () => {
        const container = draw(
            look({ coverUrl: COVER, identity: { category: 'album', title: 'A', hasCover: true } }),
        );
        const image = container.querySelector('image');
        expect(image).toHaveAttribute('href', COVER);
        expect(image).toHaveAttribute('width', '280');
        expect(image).toHaveAttribute('preserveAspectRatio', 'xMidYMid slice');
        expect(part(container, 'brand-label')).toBeNull();
    });

    it('should draw the disc label when there is no cover', () => {
        const container = draw(look());
        expect(part(container, 'brand-label')).not.toBeNull();
        expect(part(container, 'brand-word')).toHaveTextContent('Apollo 18');
    });

    it('should switch to the disc label when the cover fails to load', () => {
        const container = draw(
            look({ coverUrl: COVER, identity: { category: 'album', title: 'A', hasCover: true } }),
        );
        fireEvent.error(container.querySelector('image') as SVGImageElement);
        expect(part(container, 'brand-label')).not.toBeNull();
    });

    it('should hide the drawing from assistive technology', () => {
        expect(part(draw(look()), 'now-card-cover')).toHaveAttribute('aria-hidden', 'true');
    });
});
