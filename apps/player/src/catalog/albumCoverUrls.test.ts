import { albumCoverUrls } from './albumCoverUrls';
import { COVER_VARIANT, NO_COVER_PICKS } from './coverVariants';
import { makeAlbum, makeDocument, withSecondCover } from './testing/catalogFixtures';

const IMAGE_BASE = 'https://api.example/catalog/v1/img/';

/* A-017：揀中嗰張封面嘅網址（轉碟同主頁共用） */
describe('albumCoverUrls', () => {
    const album = withSecondCover(makeAlbum('komorebi', []));
    const document = makeDocument([album]);

    it('should give the first cover and its thumbnail when nothing was picked', () => {
        expect(albumCoverUrls(document, album, NO_COVER_PICKS)).toEqual({
            coverUrl: `${IMAGE_BASE}komorebi-cover.webp`,
            thumbUrl: `${IMAGE_BASE}komorebi-thumb.webp`,
            hasCover: true,
        });
    });

    it('should give the picked second cover and its thumbnail together', () => {
        const picks = new Map([['komorebi', COVER_VARIANT.SECOND]]);
        expect(albumCoverUrls(document, album, picks)).toMatchObject({
            coverUrl: `${IMAGE_BASE}komorebi-cover2.webp`,
            thumbUrl: `${IMAGE_BASE}komorebi-thumb2.webp`,
        });
    });

    it('should give no urls for an album without a cover', () => {
        const bare = makeAlbum('room', []);
        expect(albumCoverUrls(makeDocument([bare]), bare, NO_COVER_PICKS)).toEqual({
            coverUrl: null,
            thumbUrl: null,
            hasCover: false,
        });
    });
});
