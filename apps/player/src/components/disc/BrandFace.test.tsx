import { act, fireEvent, render } from '@testing-library/react';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { markCoverFailed, resetCoverFailures } from './coverFailures';
import { Disc } from './Disc';
import type { DiscIdentity } from './discFace';
import { DISC_STYLE, type DiscStyle, discStyleFor } from './discStyle';

type DiscProps = Parameters<typeof Disc>[0];

const COVER = 'https://api.example/img/komorebi.webp';
const THUMB = 'https://api.example/img/komorebi-thumb.webp';

const who = (over: Partial<DiscIdentity> = {}): DiscIdentity => ({
    category: 'album',
    title: 'KOMOREBI',
    hasCover: true,
    ...over,
});

const disc = (identity: DiscIdentity, props: Partial<DiscProps> = {}) => (
    <Disc
        r={700}
        layout={PHONE_LAYOUT}
        discStyle={discStyleFor(identity.category)}
        identity={identity}
        coverUrl={identity.hasCover ? COVER : null}
        accent="#1f3a8a"
        spinning={false}
        {...props}
    />
);

const renderDisc = (identity: DiscIdentity, props: Partial<DiscProps> = {}) => {
    const { container } = render(<svg>{disc(identity, props)}</svg>);
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const words = () =>
        [...container.querySelectorAll('[data-part="brand-word"] text')].map((t) => t.textContent);
    return { container, part, words };
};

const styleOf = (part: (name: string) => Element | null): DiscStyle | null =>
    part('disc-art')?.getAttribute('data-style') as DiscStyle | null;

/* T-158（Functional Spec D196–D200、D202；設計稿第 26 版 #noCoverGrid）：冇封面同封面載入失敗嘅碟面 */
describe('Disc brand faces', () => {
    afterEach(resetCoverFailures);

    it('should keep the cover face while the cover loads', () => {
        const { part } = renderDisc(who());
        expect(part('disc-art')).toHaveAttribute('data-face', 'cover');
        expect(part('brand-label')).toBeNull();
        expect(part('cover-fill')).toHaveAttribute('fill', '#1f3a8a');
    });

    // D196：單曲平時係圖案黑膠；冇封面 = 黑膠 + 米白圓標、黑 logo（預先做好嘅實心黑圖）、「Single」
    it('should press a coverless single as a vinyl record with an ivory Single label', () => {
        const { part, words } = renderDisc(who({ category: 'single', hasCover: false }));
        expect(styleOf(part)).toBe(DISC_STYLE.VINYL_LABEL);
        expect(part('brand-label')).toHaveAttribute('data-ink', 'black');
        expect(part('brand-label')?.querySelector('circle')).toHaveAttribute('fill', '#f4f1ea');
        expect(part('brand-label')?.querySelector('image')?.getAttribute('href')).toMatch(
            /logo-ink/,
        );
        expect(part('brand-label')?.querySelector('image')).not.toHaveAttribute('filter');
        expect(words()).toEqual(['Single']);
        expect(part('brand-word')).toHaveAttribute('fill', '#000000');
    });

    // D200：logo 闊 0.6 R、中心 y −0.63 R；字底線 0.66 R、最大 0.2 R（碟面單位：圓標款嘅封面層半徑 = 500）
    it('should place the logo above the weight and the word below it', () => {
        const { part } = renderDisc(who({ category: 'single', hasCover: false }));
        const image = part('brand-label')?.querySelector('image');
        expect(image).toHaveAttribute('width', '300');
        expect(Number(image?.getAttribute('y'))).toBeCloseTo(-315 - (300 * 0.8203) / 2, 1);
        const word = part('brand-word')?.querySelector('text');
        expect(word).toHaveAttribute('y', '330');
        expect(word).toHaveAttribute('font-size', '100');
        expect(word).toHaveAttribute('text-anchor', 'middle');
    });

    // D197
    it('should print the title on an ivory label for a coverless studio album', () => {
        const { part, words } = renderDisc(who({ hasCover: false }));
        expect(part('disc-art')).toHaveAttribute('data-face', 'coverless');
        expect(styleOf(part)).toBe(DISC_STYLE.VINYL_LABEL);
        expect(words()).toEqual(['KOMOREBI']);
        expect(part('brand-disc')).toBeNull();
    });

    // D198：米白碟 + 黑色圓標（碟半徑 1/3）、白 logo、白字
    it('should press a coverless EP on ivory with a black label and white ink', () => {
        const { part, words } = renderDisc(
            who({ category: 'ep', title: '¿Frank?', hasCover: false }),
        );
        expect(styleOf(part)).toBe(DISC_STYLE.PICTURE_DISC);
        expect(part('brand-disc')).toHaveAttribute('fill', '#f4f1ea');
        expect(part('brand-label')?.parentElement).toHaveAttribute('transform', 'scale(0.3333)');
        expect(part('brand-label')?.querySelector('circle')).toHaveAttribute('fill', '#141414');
        expect(part('brand-label')?.querySelector('image')?.getAttribute('href')).toMatch(
            /logo-full/,
        );
        expect(part('brand-word')).toHaveAttribute('fill', '#ffffff');
        expect(words()).toEqual(['¿Frank?']);
    });

    // D199、D202：載入中照舊專輯色；出錯先換。錄音室專輯 = 專輯色圓標 + 對比較高嘅墨色
    it('should switch an album to the album colour label once its cover fails', () => {
        const { part, container } = renderDisc(who());
        fireEvent.error(container.querySelector('image') as Element);
        expect(part('disc-art')).toHaveAttribute('data-face', 'failed');
        expect(part('brand-label')?.querySelector('circle')).toHaveAttribute('fill', '#1f3a8a');
        expect(part('brand-label')).toHaveAttribute('data-ink', 'white');
    });

    // D199：其他類別 = 專輯色碟 + 黑色圓標 + 白；長碟名分兩行
    it('should press a failed best-of in the album colour with a wrapped title', () => {
        const best = who({ category: 'best', title: 'We Are RubberBand' });
        markCoverFailed(COVER);
        const { part, words } = renderDisc(best, { accent: '#c98a5e' });
        expect(part('brand-disc')).toHaveAttribute('fill', '#c98a5e');
        expect(part('brand-label')?.querySelector('circle')).toHaveAttribute('fill', '#141414');
        expect(words()).toEqual(['We Are', 'RubberBand']);
    });

    // D196：單曲封面載入失敗 = 同冇封面一樣（圖案黑膠 → 黑膠）
    it('should turn a single into the ivory label vinyl when its cover fails', () => {
        const { part, container } = renderDisc(who({ category: 'single' }));
        expect(styleOf(part)).toBe(DISC_STYLE.PICTURE_DISC);
        fireEvent.error(container.querySelector('image') as Element);
        expect(styleOf(part)).toBe(DISC_STYLE.VINYL_LABEL);
        expect(part('disc-art')).toHaveAttribute('data-face', 'single-blank');
    });

    // D202：縮圖成功而大封面失敗 = 照用縮圖；兩張都失敗先換
    it('should keep the thumbnail when only the large cover fails', () => {
        const { part } = renderDisc(who(), { thumbUrl: THUMB });
        act(() => markCoverFailed(COVER));
        expect(part('disc-art')).toHaveAttribute('data-face', 'cover');
        act(() => markCoverFailed(THUMB));
        expect(part('disc-art')).toHaveAttribute('data-face', 'failed');
    });

    // D202、R-41：同一張封面喺幾處（主頁、碟疊、細唱片機）一處失敗，全部一齊換
    it('should switch every disc showing the same cover together', () => {
        const { container } = render(
            <svg>
                {disc(who())}
                {disc(who())}
            </svg>,
        );
        fireEvent.error(container.querySelector('image') as Element);
        const faces = [...container.querySelectorAll('[data-part="disc-art"]')].map((g) =>
            g.getAttribute('data-face'),
        );
        expect(faces).toEqual(['failed', 'failed']);
    });

    // D202：CD 開關（後備）同 Favourites 碟唔變
    it('should leave the CD look with the album colour', () => {
        const { part } = renderDisc(who({ hasCover: false }), { discStyle: DISC_STYLE.CD });
        expect(part('brand-label')).toBeNull();
        expect(part('cover-fill')).toHaveAttribute('fill', '#1f3a8a');
    });

    it('should leave the Favourites disc alone', () => {
        const { part } = renderDisc(who(), {
            identity: null,
            coverUrl: null,
            favourites: true,
            discStyle: DISC_STYLE.VINYL_LABEL,
        });
        expect(part('favourites-face')).not.toBeNull();
        expect(part('brand-label')).toBeNull();
    });

    // D202：logo 同字係裝飾，讀屏唔讀
    it('should hide the label art from screen readers', () => {
        const { part } = renderDisc(who({ hasCover: false }));
        expect(part('brand-label')).toHaveAttribute('aria-hidden', 'true');
    });
});
