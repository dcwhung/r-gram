import { act, render } from '@testing-library/react';
import type { DialEntry } from '../../app/dialView';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { markCoverFailed, resetCoverFailures } from '../disc/coverFailures';
import { DISC_STYLE } from '../disc/discStyle';
import { ringPath } from '../disc/ringPath';
import { StackDisc } from './StackDisc';

const COVER = 'https://img.example/komorebi.webp';

/** 有大封面、冇縮圖嘅錄音室專輯（schema 容許） */
const coverOnly: DialEntry = {
    albumId: 'komorebi',
    key: 'K',
    title: 'KOMOREBI',
    accent: '#2f8f57',
    coverUrl: COVER,
    thumbUrl: null,
    face: 'cover',
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: { category: 'album', title: 'KOMOREBI', hasCover: true },
};

const faceOf = (current: boolean) => {
    const { container } = render(
        <svg>
            <StackDisc
                layout={LAYOUT}
                entry={coverOnly}
                offset={current ? 0 : 1}
                current={current}
                live={false}
                open
                spinning={false}
            />
        </svg>,
    );
    return container.querySelector('[data-part="disc-art"]')?.getAttribute('data-face');
};

/* W-095（D202）：一處失敗，全部同時換；冇縮圖嘅碟喺碟疊（唔係正中）都要跟大封面嘅失敗記錄 */
describe('StackDisc failed cover without a thumbnail', () => {
    afterEach(resetCoverFailures);

    it('should keep the failed face when the disc leaves the centre', () => {
        act(() => markCoverFailed(COVER));
        expect(faceOf(true)).toBe('failed');
        expect(faceOf(false)).toBe('failed');
    });

    it('should not draw the large cover on a disc away from the centre', () => {
        const { container } = render(
            <svg>
                <StackDisc
                    layout={LAYOUT}
                    entry={coverOnly}
                    offset={1}
                    current={false}
                    live={false}
                    open
                    spinning={false}
                />
            </svg>,
        );
        expect(container.querySelector(`image[href="${COVER}"]`)).toBeNull();
    });
});

/*
 * B-128（S-689；R-41）：白紗嘅碟孔跟碟面而家嘅碟款：單曲縮圖失敗由圖案黑膠變黑膠，白紗碟孔 = 黑膠孔。
 * 真版面兩款孔一樣大，測試將圖案黑膠嘅孔放大先分得出
 */
describe('StackDisc veil hole of a failed single', () => {
    afterEach(resetCoverFailures);

    const THUMB = 'https://img.example/single-thumb.webp';
    const PICTURE_HOLE = 0.05;
    const layout = {
        ...LAYOUT,
        discStyles: {
            ...LAYOUT.discStyles,
            pictureDisc: { ...LAYOUT.discStyles.pictureDisc, hole: PICTURE_HOLE },
        },
    };
    const single: DialEntry = {
        ...coverOnly,
        albumId: 'single-01',
        thumbUrl: THUMB,
        discStyle: DISC_STYLE.PICTURE_DISC,
        identity: { category: 'single', title: 'Single', hasCover: true },
    };
    const veilOf = () =>
        render(
            <svg>
                <StackDisc
                    layout={layout}
                    entry={single}
                    offset={1}
                    current={false}
                    live={false}
                    open
                    spinning={false}
                />
            </svg>,
        )
            .container.querySelector('.stack-veil')
            ?.getAttribute('d');
    const { r } = LAYOUT.disc;

    it('should cut the picture-disc hole while the thumbnail is fine', () => {
        expect(veilOf()).toBe(ringPath(r, r * PICTURE_HOLE));
    });

    it('should cut the vinyl hole once the thumbnail of the single fails', () => {
        act(() => markCoverFailed(THUMB));
        expect(veilOf()).toBe(ringPath(r, r * LAYOUT.discStyles.vinylLabel.hole));
    });
});
