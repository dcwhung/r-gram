import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { COVER_VARIANT } from '../catalog/coverVariants';
import { DISC_STYLE } from '../components/disc/discStyle';
import { sampleDocument, withSecondCover } from '../catalog/testing/catalogFixtures';
import { FAVOURITES_ACCENT, withFavourites } from '../favourites/favouritesAlbum';
import { t } from '../i18n/t';
import { dialView, type DialView, HEART_KEY } from './dialView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const stage = (overrides: Partial<StageState> = {}): StageState => ({
    ...INITIAL_STAGE,
    scene: 'home',
    viewAlbumId: 'apollo-18',
    ...overrides,
});

/** 加咗 Favourites 碟嘅 document（主頁用嗰份）；預設收藏咗一首 */
const favouritesDocument = (trackIds: readonly string[] = ['room-01']) =>
    withFavourites(
        sampleDocument(),
        trackIds.map((trackId, index) => ({ trackId, addedAt: index + 1 })),
    );

/* Functional Spec US-003、D28、D47；Technical Spec「刻度同字母盤」：格數 = 專輯數（+ 1 ♥），次序跟 catalog */
describe('dialView', () => {
    it('should give one position per album in catalog order, then ♥ when there are favourites', () => {
        const dial = dialView(favouritesDocument(), stage());
        expect(dial.entries.map((entry) => [entry.albumId, entry.key])).toEqual([
            ['apollo-18', 'A'],
            ['room', 'R'],
            [FAVOURITES_ALBUM_ID, HEART_KEY],
        ]);
        expect(dial.hasHeart).toBe(true);
    });

    it.each([
        ['apollo-18', 0],
        ['room', 1],
        [FAVOURITES_ALBUM_ID, 2],
    ])('should point at %s (position %d)', (albumId, position) => {
        expect(dialView(favouritesDocument(), stage({ viewAlbumId: albumId })).current).toBe(
            position,
        );
    });

    it('should point at the first disc when no disc is on screen', () => {
        expect(dialView(sampleDocument(), stage({ viewAlbumId: null })).current).toBe(0);
    });

    it('should open while choosing a disc only', () => {
        expect(dialView(sampleDocument(), stage()).open).toBe(false);
        expect(dialView(sampleDocument(), stage({ scene: 'discChange' })).open).toBe(true);
    });

    // CR-005 D56：轉盤嘅碟用今次開 app 揀中嗰張嘅縮圖
    it('should use the picked cover and its own thumbnail for every disc', () => {
        const document = favouritesDocument();
        document.albums = document.albums.map((album) =>
            album.id === FAVOURITES_ALBUM_ID ? album : withSecondCover(album),
        );
        const covers = new Map([['room', COVER_VARIANT.SECOND]]);
        const [apollo, room, heart] = dialView(document, stage(), covers).entries;
        expect(apollo?.thumbUrl).toBe('https://api.example/catalog/v1/img/apollo-18-thumb.webp');
        expect(room?.coverUrl).toBe('https://api.example/catalog/v1/img/room-cover2.webp');
        expect(room?.thumbUrl).toBe('https://api.example/catalog/v1/img/room-thumb2.webp');
        expect(heart).toMatchObject({ coverUrl: null, thumbUrl: null });
    });

    it('should leave the images empty and keep the album colour when an album has no cover', () => {
        const [apollo] = dialView(sampleDocument(), stage()).entries;
        expect(apollo).toMatchObject({ coverUrl: null, thumbUrl: null, accent: '#c8442b' });
    });

    // T-070：Favourites 碟有自己嘅碟面（黑色碟 + logo）同紅色；其他碟用封面
    it('should give the heart position the Favourites disc face, title and red accent', () => {
        const entries = dialView(favouritesDocument(), stage()).entries;
        expect(entries.at(-1)).toMatchObject({
            albumId: FAVOURITES_ALBUM_ID,
            title: t('favourites.title'),
            accent: FAVOURITES_ACCENT,
            face: 'favourites',
        });
        expect(entries.slice(0, -1).every((entry) => entry.face === 'cover')).toBe(true);
    });

    // T-119（D123）：碟款按類別：錄音室專輯黑膠 + 圓標、其他類別圖案黑膠、♥ 紅色圓標黑膠
    it('should press each disc in the style of its category', () => {
        const document = favouritesDocument();
        const room = document.albums.find((album) => album.id === 'room');
        if (room) room.category = 'ep';
        const styles = dialView(document, stage()).entries.map((entry) => entry.discStyle);
        expect(styles).toEqual([
            DISC_STYLE.VINYL_LABEL,
            DISC_STYLE.PICTURE_DISC,
            DISC_STYLE.VINYL_LABEL,
        ]);
    });

    // T-158（D196–D199、D202）：揀冇封面／失敗碟面要嘅嘢：類別、碟名、有冇封面；♥ 碟冇（唔受影響）
    it('should tell each real disc its category, title and whether it has a cover', () => {
        const document = favouritesDocument();
        const room = document.albums.find((album) => album.id === 'room');
        if (room) {
            room.category = 'single';
            room.cover = 'room.webp';
            room.thumb = null;
        }
        const identities = dialView(document, stage()).entries.map((entry) => entry.identity);
        expect(identities).toEqual([
            { category: 'album', title: 'APOLLO-18', hasCover: false },
            { category: 'single', title: 'ROOM', hasCover: true },
            null,
        ]);
    });

    it('should keep a single heart position when the document carries the Favourites disc', () => {
        const keys = dialView(favouritesDocument(), stage()).entries.map((entry) => entry.key);
        expect(keys).toEqual(['A', 'R', HEART_KEY]);
    });
});

/** 刻度上面嘅碟（唔包收埋嘅 ♥ 碟） */
const onScale = (dial: DialView) =>
    dial.entries.slice(0, dial.positions).map((entry) => entry.albumId);

/* CR-013 D141（設計稿第 22 版補一 hasFavourites、wheelRow）：冇收藏 = 冇 ♥ 碟，真碟鋪滿成條刻度弧 */
describe('dialView without favourites', () => {
    it.each([
        ['a document without the Favourites disc', sampleDocument()],
        ['an empty Favourites disc', favouritesDocument([])],
    ])('should put the real discs only on the scale for %s', (_, document) => {
        const dial = dialView(document, stage());
        expect(onScale(dial)).toEqual(['apollo-18', 'room']);
        expect(dial.positions).toBe(2);
        expect(dial.hasHeart).toBe(false);
    });

    it('should point at the last real disc at the end of the scale', () => {
        const dial = dialView(favouritesDocument([]), stage({ viewAlbumId: 'room' }));
        expect(dial.current).toBe(dial.positions - 1);
    });

    // W-078（設計稿 discs() 嘅 absent）：♥ 碟照排喺碟疊最尾，標住唔喺度（碟疊淡出佢）
    it('should keep the heart disc last in the row, marked absent', () => {
        const dial = dialView(favouritesDocument([]), stage());
        expect(dial.entries.map((entry) => [entry.albumId, entry.absent ?? false])).toEqual([
            ['apollo-18', false],
            ['room', false],
            [FAVOURITES_ALBUM_ID, true],
        ]);
    });

    it('should mark nothing absent with the heart', () => {
        const dial = dialView(favouritesDocument(), stage());
        expect(dial.entries.some((entry) => entry.absent)).toBe(false);
        expect(dial.positions).toBe(3);
    });

    // 取消最後一首時人喺 ♥ 碟上：♥ 碟留住（顯示「尚未收藏歌曲」），轉走先收
    it('should keep the Favourites disc while it is on screen', () => {
        const dial = dialView(favouritesDocument([]), stage({ viewAlbumId: FAVOURITES_ALBUM_ID }));
        expect(onScale(dial)).toEqual(['apollo-18', 'room', FAVOURITES_ALBUM_ID]);
        expect(dial.current).toBe(2);
        expect(dial.hasHeart).toBe(true);
    });

    // ♥ 碟喺細唱片機（播完而拎住另一隻碟）：細唱片機要搵到佢嗰格
    it('should keep the Favourites disc while it is in the machine', () => {
        const dial = dialView(favouritesDocument([]), stage(), undefined, FAVOURITES_ALBUM_ID);
        expect(onScale(dial).at(-1)).toBe(FAVOURITES_ALBUM_ID);
        expect(dial.hasHeart).toBe(true);
    });
});
