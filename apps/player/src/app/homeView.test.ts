import {
    FAVOURITES_ALBUM_ID,
    glowColor,
    NEUTRAL_ACCENT,
    type CatalogDocument,
} from '@r-gram/catalog';
import { COVER_VARIANT } from '../catalog/coverVariants';
import {
    makeAlbum,
    makeDocument,
    sampleDocument,
    withSecondCover,
} from '../catalog/testing/catalogFixtures';
import { FAVOURITES_ACCENT, FAVOURITES_GLOW, withFavourites } from '../favourites/favouritesAlbum';
import { DISC_STYLE } from '../components/disc/discStyle';
import { KNOB_SHAPE } from '../components/knob/knobShape';
import { armPose, homeView, listFocusTrackId, spindleMode } from './homeView';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const home = (overrides: Partial<StageState> = {}): StageState => ({
    ...INITIAL_STAGE,
    scene: 'home',
    viewAlbumId: 'apollo-18',
    ...overrides,
});
const playback = (overrides: Partial<PlaybackState> = {}): PlaybackState => ({
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
    ...overrides,
});
const userPaused = playback({ status: 'paused', pauseReason: 'user' });

/* Functional Spec FR-040、CR-003 決定 11、D36；Technical Spec「唱臂姿勢」 */
describe('armPose', () => {
    it('should park the arm when no song is loaded', () => {
        expect(armPose(home(), IDLE_PLAYBACK)).toBe('parked');
    });

    it('should lower the needle while playing the disc on screen', () => {
        expect(armPose(home(), playback())).toBe('playing');
    });

    it('should lift the needle over the disc when the user paused', () => {
        expect(armPose(home(), userPaused)).toBe('lifted');
    });

    it.each([
        ['the MV is showing', home({ overlay: 'mv' }), playback()],
        ['the MV was closed', home(), playback({ status: 'paused', pauseReason: 'mv' })],
        ['the song was restored', home(), playback({ status: 'paused', pauseReason: 'restore' })],
        ['another disc is on screen', home({ viewAlbumId: 'room' }), userPaused],
    ])('should park the arm when %s', (_case, stage, state) => {
        expect(armPose(stage, state)).toBe('parked');
    });
});

describe('spindleMode', () => {
    it('should open the list when no song of this disc is loaded', () => {
        expect(spindleMode(home(), IDLE_PLAYBACK)).toBe('idle');
        expect(spindleMode(home({ viewAlbumId: 'room' }), playback())).toBe('idle');
    });

    it('should show play in the list, pause while playing and play while paused', () => {
        expect(spindleMode(home({ scene: 'list' }), playback())).toBe('list');
        expect(spindleMode(home(), playback())).toBe('playing');
        expect(spindleMode(home(), userPaused)).toBe('paused');
        expect(spindleMode(home(), playback({ status: 'paused', pauseReason: 'mv' }))).toBe(
            'paused',
        );
    });
});

describe('listFocusTrackId', () => {
    const document = sampleDocument();

    // B-086 ②：未揀歌嘅碟開弧線歌單，框入面一律係第一首有音檔嘅歌（唔記上次捲到邊）
    it('should frame the first playable track even after an earlier list was scrolled', () => {
        expect(listFocusTrackId(document, home({ selectedTrackId: 'apollo-18-03' }))).toBe(
            'apollo-18-01',
        );
    });

    // US-004：歌單打開時預先揀中第一首（播得嘅）
    it('should focus the first playable track otherwise', () => {
        const skipsSilent = makeDocument([makeAlbum('room', [null, 'room/02.m4a'])]);
        expect(listFocusTrackId(document, home())).toBe('apollo-18-01');
        expect(listFocusTrackId(skipsSilent, home({ viewAlbumId: 'room' }))).toBe('room-02');
    });

    // T-037：載入嘅碟（㩒碟面）：框入面係播緊（或者暫停緊）嗰首（設計稿 SONG = TRACKS.komorebi.focus）
    it('should focus the loaded track when the list opens on the loaded disc', () => {
        const stage = home({ selectedTrackId: 'apollo-18-01' });
        expect(listFocusTrackId(document, stage, playback({ trackId: 'apollo-18-03' }))).toBe(
            'apollo-18-03',
        );
        expect(listFocusTrackId(document, stage, playback({ albumId: 'room' }))).toBe(
            'apollo-18-01',
        );
        expect(listFocusTrackId(document, home(), IDLE_PLAYBACK)).toBe('apollo-18-01');
    });

    it('should focus nothing when the disc has no playable track', () => {
        const silent = makeDocument([makeAlbum('room', [null])]);
        expect(listFocusTrackId(silent, home({ viewAlbumId: 'room' }))).toBeNull();
    });
});

/* B-088 ③（S-214）：唱片夾㩒落會播邊首，畀讀屏講（同 useHome pressSpindle 一致） */
describe('spindleTarget', () => {
    const document = sampleDocument();
    const target = (stage: StageState, state: PlaybackState) =>
        homeView(document, stage, state).spindleTarget;

    it('should name the first playable track when no song of this disc is loaded', () => {
        expect(target(home(), IDLE_PLAYBACK)).toEqual({
            album: 'APOLLO-18',
            no: 1,
            title: 'apollo-18 1',
        });
        expect(target(home({ viewAlbumId: 'room' }), playback())).toEqual({
            album: 'ROOM',
            no: 1,
            title: 'room 1',
        });
    });

    it('should name the framed track in the list', () => {
        const stage = home({ scene: 'list', selectedTrackId: 'apollo-18-03' });
        expect(target(stage, playback())).toEqual({
            album: 'APOLLO-18',
            no: 3,
            title: 'apollo-18 3',
        });
    });

    it('should name the loaded track while paused', () => {
        expect(target(home(), userPaused)).toEqual({
            album: 'APOLLO-18',
            no: 1,
            title: 'apollo-18 1',
        });
    });

    // W-097：播完之後再㩒 = 由隻碟第一首播得嘅重新播（controller resume → firstTrack），唔係啱啱播完嗰首
    it('should name the first playable track of the loaded disc after it has ended', () => {
        const ended = playback({ status: 'ended', trackId: 'apollo-18-03' });
        expect(target(home(), ended)).toEqual({
            album: 'APOLLO-18',
            no: 1,
            title: 'apollo-18 1',
        });
    });

    it('should name the first favourite after the Favourites disc has ended', () => {
        const document = withFavourites(sampleDocument(), [
            { trackId: 'room-01', addedAt: 1 },
            { trackId: 'apollo-18-03', addedAt: 2 },
        ]);
        const stage = home({ viewAlbumId: FAVOURITES_ALBUM_ID });
        const ended = playback({
            status: 'ended',
            albumId: FAVOURITES_ALBUM_ID,
            trackId: 'apollo-18-03',
        });
        expect(homeView(document, stage, ended).spindleTarget).toEqual({
            album: '我的收藏',
            no: 1,
            title: 'room 1',
        });
    });

    it('should name nothing while playing (the spindle pauses)', () => {
        expect(target(home(), playback())).toBeNull();
    });

    it('should name nothing when the press would not start a song', () => {
        const silent = makeDocument([makeAlbum('room', [null])]);
        expect(homeView(silent, home({ viewAlbumId: 'room' }), IDLE_PLAYBACK).spindleTarget).toBe(
            null,
        );
        const unplayable = home({ scene: 'list', selectedTrackId: 'apollo-18-02' });
        expect(target(unplayable, playback())).toBeNull();
    });
});

describe('homeView', () => {
    const withCover = (cover: string | null, mv: string | null = null): CatalogDocument => {
        const document = sampleDocument();
        const [album] = document.albums;
        if (!album?.tracks[0]) throw new Error('fixture changed');
        album.cover = cover;
        album.tracks[0].mv = mv;
        return document;
    };

    it('should show the disc on screen with its colours and cover', () => {
        const view = homeView(withCover('apollo 18.jpg'), home(), IDLE_PLAYBACK);
        expect(view.album?.id).toBe('apollo-18');
        expect(view.accent).toBe('#c8442b');
        expect(view.glow).toBe(glowColor('#c8442b'));
        expect(view.coverUrl).toBe('https://api.example/catalog/v1/img/apollo%2018.jpg');
        expect(view).toMatchObject({ track: null, hasSong: false, hasMv: false, playing: false });
    });

    // S-253：Favourites 碟嘅著燈色用設計稿 ALBUMS.favourites.glow（同旋鈕 ♥ 一樣），唔係由紅色計出嚟
    it('should light the Favourites disc with the glow of the mockup', () => {
        const document = withFavourites(sampleDocument(), []);
        const view = homeView(document, home({ viewAlbumId: 'favourites' }), IDLE_PLAYBACK);
        expect(view.accent).toBe(FAVOURITES_ACCENT);
        expect(view.glow).toBe(FAVOURITES_GLOW);
        expect(FAVOURITES_GLOW).toBe('hsl(352 96% 60%)');
        expect(KNOB_SHAPE.heart.lit).toBe(FAVOURITES_GLOW);
    });

    it('should show the loaded song of this disc with its number and time', () => {
        const view = homeView(
            withCover(null, 'apollo-18/01.mp4'),
            home(),
            playback({ positionSec: 41, durationSec: 205 }),
        );
        expect(view.track?.id).toBe('apollo-18-01');
        expect(view).toMatchObject({ hasSong: true, hasMv: true, playing: true, coverUrl: null });
        expect(view.timeText).toBe('0:41 / 3:25');
        expect(view.progress).toBeCloseTo(0.2);
        // W-086：歌書歌詞暫停時位置一變（鎖屏跳位）先行一格
        expect(view.positionSec).toBe(41);
    });

    // D129：音量條播緊先跳；暫停、未揀歌、字母盤開住、電視開住靜止（減少動態效果由 CSS 處理）
    it.each([
        ['playing the disc on screen', home(), playback(), true],
        ['paused', home(), userPaused, false],
        ['nothing is loaded', home(), IDLE_PLAYBACK, false],
        ['the letter dial is open', home({ scene: 'discChange' }), playback(), false],
        ['the MV is showing', home({ overlay: 'mv' }), playback(), false],
        ['the booklet is open', home({ overlay: 'booklet' }), playback(), true],
    ])('should move the equalizer bars when %s', (_case, stage, state, moving) => {
        expect(homeView(sampleDocument(), stage, state).barsMoving).toBe(moving);
    });

    // D128：ⓘ 跟 catalog 嘅 track.lyrics（null = 冇歌詞）
    it('should tell whether the loaded song has lyrics', () => {
        const document = sampleDocument();
        const first = document.albums[0]?.tracks[0];
        if (first) first.lyrics = '0123456789abcdef.json';
        expect(homeView(document, home(), playback()).hasLyrics).toBe(true);
        expect(homeView(sampleDocument(), home(), playback()).hasLyrics).toBe(false);
        expect(homeView(document, home(), IDLE_PLAYBACK).hasLyrics).toBe(false);
    });

    // D130（設計稿第 21 版「第 07 首 · 0:41 / 4:31」）：全長未知（metadata 未到）只顯示已播
    it('should show only the elapsed time while the length is unknown', () => {
        const view = homeView(sampleDocument(), home(), playback({ positionSec: 41 }));
        expect(view.timeText).toBe('0:41');
    });

    // S-310：長度唔係正數（0、NaN、Infinity）都當未知，只出已播（唔會出「0:41 / 0:00」或者「NaN」）
    it.each([0, Number.NaN, Number.POSITIVE_INFINITY])(
        'should show only the elapsed time when the length is %s',
        (durationSec) => {
            const view = homeView(
                sampleDocument(),
                home(),
                playback({ positionSec: 41, durationSec }),
            );
            expect(view.timeText).toBe('0:41');
            expect(view.progress).toBe(0);
        },
    );

    // D130 + D135（T-062）：重開 app 續播嘅歌記住長度，未播都顯示全長
    it('should show the remembered length of a restored song', () => {
        const restored = playback({
            status: 'paused',
            pauseReason: 'restore',
            positionSec: 41,
            durationSec: 271,
        });
        expect(homeView(sampleDocument(), home(), restored).timeText).toBe('0:41 / 4:31');
    });

    // D130：Favourites 碟一樣
    it('should show the elapsed and total time on the Favourites disc', () => {
        const document = withFavourites(sampleDocument(), [
            { trackId: 'apollo-18-01', addedAt: 1 },
        ]);
        const stage = home({ viewAlbumId: 'favourites' });
        const state = playback({ albumId: 'favourites', positionSec: 5, durationSec: 60 });
        expect(homeView(document, stage, state).timeText).toBe('0:05 / 1:00');
    });

    // CR-005 D56：開 app 時揀中嘅封面；專輯色永遠跟第一張
    it('should show the cover picked for this launch, keeping the accent of the first cover', () => {
        const document = makeDocument([withSecondCover(makeAlbum('apollo-18', []))]);
        const covers = new Map([['apollo-18', COVER_VARIANT.SECOND]]);
        const view = homeView(document, home(), IDLE_PLAYBACK, covers);
        expect(view.coverUrl).toBe('https://api.example/catalog/v1/img/apollo-18-cover2.webp');
        expect(view.accent).toBe('#c8442b');
    });

    it('should show the first cover when no pick was made for the disc', () => {
        const document = makeDocument([withSecondCover(makeAlbum('apollo-18', []))]);
        const view = homeView(document, home(), IDLE_PLAYBACK, new Map());
        expect(view.coverUrl).toBe('https://api.example/catalog/v1/img/apollo-18-cover.webp');
    });

    it('should use the neutral colours when no disc is on screen', () => {
        const view = homeView(sampleDocument(), home({ viewAlbumId: null }), IDLE_PLAYBACK);
        expect(view.album).toBeNull();
        expect(view.accent).toBe(NEUTRAL_ACCENT);
        expect(view.progress).toBe(0);
    });

    it('should report which overlay is open', () => {
        expect(homeView(sampleDocument(), home({ overlay: 'booklet' }), userPaused)).toMatchObject({
            bookletOpen: true,
            mvOpen: false,
            listOpen: false,
        });
        expect(homeView(sampleDocument(), home({ scene: 'list' }), IDLE_PLAYBACK).listOpen).toBe(
            true,
        );
    });
});

/*
 * T-036：揀碟（Functional Spec D52、CR-005 第 18 版確認；Technical Spec「播緊時揀碟」「補充：第 18 版」）。
 * 載入嘅碟 = 播放狀態嘅 albumId；顯示嘅碟 = viewAlbumId；兩個唔同就係拎住另一隻碟（holding）
 */
describe('homeView while choosing a disc', () => {
    const document = sampleDocument();
    const choosing = (overrides: Partial<StageState> = {}) =>
        home({ scene: 'discChange', ...overrides });

    /*
     * B-086 ⑤ 兩條顯示規則：(i) 字母盤開住 = 冇細掣，鬆手 = 有細掣（拎住另一隻碟都一樣）；
     * (ii) 有細唱片機 = 冇唱臂；冇細唱片機而字母盤開住 = 冇唱臂；鬆手 = 有唱臂
     */
    it.each([
        ['launch, nothing loaded', home(), IDLE_PLAYBACK, false, false],
        ['nothing loaded, dial open', choosing(), IDLE_PLAYBACK, true, true],
        [
            'nothing loaded, released on another disc',
            home({ viewAlbumId: 'room' }),
            IDLE_PLAYBACK,
            false,
            false,
        ],
        ['playing the disc on screen', home(), playback(), false, false],
        ['dial open on the loaded disc', choosing(), playback(), true, true],
        ['dial open on another disc', choosing({ viewAlbumId: 'room' }), playback(), true, true],
        [
            'released on another disc (holding)',
            home({ viewAlbumId: 'room' }),
            playback(),
            false,
            true,
        ],
    ])(
        'should show the buttons and the tonearm by the two rules when %s',
        (_c, stage, state, buttons, arm) => {
            const view = homeView(document, stage, state);
            expect(view).toMatchObject({ buttonsHidden: buttons, armHidden: arm });
        },
    );

    it('should fade out the song part of the info while a song is loaded and the dial is open', () => {
        const view = homeView(document, choosing(), playback());
        expect(view).toMatchObject({ buttonsHidden: true, songHidden: true });
        expect(homeView(document, home(), playback()).songHidden).toBe(false);
    });

    it('should stop the disc turning while the dial is open, even on the playing disc', () => {
        expect(homeView(document, home(), playback()).spinning).toBe(true);
        expect(homeView(document, choosing(), playback()).spinning).toBe(false);
        expect(homeView(document, home(), userPaused).spinning).toBe(false);
    });

    it('should know which disc is loaded in the turntable', () => {
        expect(homeView(document, home(), IDLE_PLAYBACK).loadedAlbumId).toBeNull();
        const view = homeView(document, choosing({ viewAlbumId: 'room' }), userPaused);
        expect(view.loadedAlbumId).toBe('apollo-18');
    });

    it.each([
        ['the dial points at another disc', choosing({ viewAlbumId: 'room' }), playback(), true],
        ['released on another disc', home({ viewAlbumId: 'room' }), userPaused, true],
        ['back on the loaded disc', choosing(), playback(), false],
        ['no song is loaded', choosing({ viewAlbumId: 'room' }), IDLE_PLAYBACK, false],
        [
            'the list of another disc is open',
            home({ scene: 'list', viewAlbumId: 'room' }),
            playback(),
            true,
        ],
    ])('should tell whether another disc is held when %s', (_case, stage, state, holding) => {
        expect(homeView(document, stage, state).holding).toBe(holding);
    });

    // 設計稿第 19 版 scene()：拎住嘅碟開弧線歌單：冇唱臂（有細唱片機，喺暗層下面）；左上照出框入面嗰首
    it('should keep the tonearm hidden but show the framed song in the arc list of a held disc', () => {
        const stage = home({ scene: 'list', viewAlbumId: 'room' });
        const view = homeView(document, stage, playback());
        expect(view).toMatchObject({ armHidden: true, songHidden: false });
        expect(view.mini?.shown).toBe(true);
    });

    it('should keep the song part and the tonearm hidden while holding another disc', () => {
        const view = homeView(document, home({ viewAlbumId: 'room' }), playback());
        expect(view).toMatchObject({ armHidden: true, songHidden: true, spinning: false });
    });

    it('should hand the dial to the scene', () => {
        const view = homeView(document, choosing({ viewAlbumId: 'room' }), IDLE_PLAYBACK);
        expect(view.dial).toMatchObject({ open: true, current: 1 });
    });
});

/*
 * T-048：拎住另一隻碟時右上角嘅細唱片機（Functional Spec FR-043、D58；Technical Spec「補充：第 18 版」）。
 * 細唱片機跟載入嘅碟：封面、歌名、唱臂姿勢（同大唱片機同一套規則，D58 ①）、轉唔轉
 */
describe('homeView mini turntable', () => {
    const document = makeDocument([
        withSecondCover(makeAlbum('apollo-18', ['apollo-18/01.m4a'])),
        makeAlbum('room', ['room/01.m4a']),
    ]);
    const holdingRoom = home({ viewAlbumId: 'room' });

    /*
     * 設計稿第 19 版 miniTurntable()（B-086 ⑥）：拎住另一隻碟時播緊嗰隻碟播完：細唱片機留低，寫「已播完」，
     * 唱針離開碟（泊位），碟唔轉；歌單欄唔收。「播完」嘅觸發係 T-038
     */
    it('should keep the mini turntable with the needle parked once the loaded song ended', () => {
        const ended = playback({ status: 'ended' });
        expect(mini(holdingRoom, ended)).toMatchObject({
            shown: true,
            ended: true,
            armPose: 'parked',
            spinning: false,
        });
        expect(homeView(document, holdingRoom, ended).trackColumn).not.toBeNull();
    });
    const mini = (stage: StageState, state: PlaybackState) =>
        homeView(document, stage, state, new Map([['apollo-18', COVER_VARIANT.SECOND]])).mini;

    it('should have no mini turntable when no song is loaded', () => {
        expect(mini(holdingRoom, IDLE_PLAYBACK)).toBeNull();
    });

    it('should show the loaded disc playing while another disc is held', () => {
        expect(mini(holdingRoom, playback())).toMatchObject({
            shown: true,
            title: 'apollo-18 1',
            paused: false,
            armPose: 'playing',
            spinning: true,
            accent: '#c8442b',
            glow: glowColor('#c8442b'),
            coverUrl: 'https://api.example/catalog/v1/img/apollo-18-cover2.webp',
            thumbUrl: 'https://api.example/catalog/v1/img/apollo-18-thumb2.webp',
        });
    });

    // T-119（D123）：細唱片機上面嘅碟同大唱片機一樣按類別（apollo-18 係錄音室專輯 = 黑膠 + 圓標）
    it('should press the loaded disc of the mini turntable in the style of its category', () => {
        expect(mini(holdingRoom, playback())?.discStyle).toBe(DISC_STYLE.VINYL_LABEL);
    });

    it('should show the paused label, a lifted needle and a still disc when the user paused', () => {
        expect(mini(holdingRoom, userPaused)).toMatchObject({
            shown: true,
            paused: true,
            armPose: 'lifted',
            spinning: false,
        });
    });

    // D58 ①：唔係播緊一律「已暫停」；泊位情況（熄咗 MV、重開 app）唱臂喺泊位
    it.each(['mv', 'restore'] as const)(
        'should park the arm of the mini turntable when paused for %s',
        (pauseReason) => {
            const paused = playback({ status: 'paused', pauseReason });
            expect(mini(holdingRoom, paused)).toMatchObject({ paused: true, armPose: 'parked' });
        },
    );

    it('should hide the mini turntable, and stop its disc, while the loaded disc is on screen', () => {
        expect(mini(home(), playback())).toMatchObject({ shown: false, spinning: false });
        expect(mini(home({ scene: 'discChange' }), playback())?.shown).toBe(false);
    });

    it('should show it while the dial points at another disc', () => {
        expect(mini(home({ scene: 'discChange', viewAlbumId: 'room' }), playback())?.shown).toBe(
            true,
        );
    });

    // 由 Favourites 碟播緊：碟面用 ♥ 格（T-070：黑色碟 + logo、紅色）；歌名照搵得到
    it('should show the favourites disc when the song was started from it', () => {
        const fromFavourites = playback({ albumId: 'favourites', trackId: 'room-01' });
        expect(mini(holdingRoom, fromFavourites)).toMatchObject({
            title: 'room 1',
            accent: FAVOURITES_ACCENT,
            glow: FAVOURITES_GLOW,
            face: 'favourites',
            coverUrl: null,
        });
    });

    it('should show the cover face of a real album', () => {
        expect(mini(holdingRoom, playback())?.face).toBe('cover');
    });

    it('should leave the title empty when the loaded track is not in the catalog', () => {
        expect(mini(holdingRoom, playback({ trackId: 'gone-01' }))?.title).toBe('');
    });

    it('should keep the big tonearm parked behind the fade while another disc is held', () => {
        expect(homeView(document, holdingRoom, playback()).armPose).toBe('parked');
    });
});

/*
 * T-037：弧線歌單（Functional Spec FR-005（第 18 版）、US-004、D52；設計稿第 18 版「歌單（㩒碟面）」）：
 * 主頁字母盤收埋時㩒碟面就開，拎住另一隻碟都一樣（B-086 ②）
 */
describe('homeView arc list', () => {
    const document = sampleDocument();

    it.each([
        ['nothing is loaded', home(), IDLE_PLAYBACK, true],
        ['the loaded disc is on screen', home(), playback(), true],
        ['another disc is held', home({ viewAlbumId: 'room' }), playback(), true],
        ['the dial is open', home({ scene: 'discChange' }), IDLE_PLAYBACK, false],
        ['the list is already open', home({ scene: 'list' }), IDLE_PLAYBACK, false],
        ['the MV is open', home({ overlay: 'mv' }), playback(), false],
        // T-072：碟面喺歌書嘅暗層下面（㩒暗位 = 收返歌書），鍵盤都唔應該由歌書跳去開歌單
        ['the booklet is open', home({ overlay: 'booklet' }), playback(), false],
    ])('should tell whether the disc face opens the list when %s', (_c, stage, state, can) => {
        expect(homeView(document, stage, state).canOpenList).toBe(can);
    });

    it('should carry the list and the focused track only while the list is open', () => {
        const closed = homeView(document, home(), IDLE_PLAYBACK);
        expect(closed).toMatchObject({ list: null, listTrack: null });
        const stage = home({ scene: 'list', selectedTrackId: 'apollo-18-03' });
        const open = homeView(document, stage, IDLE_PLAYBACK);
        expect(open.list?.focusIndex).toBe(2);
        expect(open.listTrack?.id).toBe('apollo-18-03');
    });
});

/* T-140（CR-018 D162、D166 ⑤）：碟面上下撥幾時有；有就帶埋載入嘅碟嘅行（預覽用，同弧線歌單一樣） */
describe('homeView disc swipe', () => {
    const document = sampleDocument();

    it.each([
        ['playing the disc on screen', home(), playback(), true],
        ['paused on the disc on screen', home(), userPaused, true],
        [
            'parked after a reopen',
            home(),
            playback({ status: 'paused', pauseReason: 'restore' }),
            true,
        ],
        ['nothing is loaded', home(), IDLE_PLAYBACK, false],
        ['the last track ended (D99 wait)', home(), playback({ status: 'ended' }), false],
        ['the track failed', home(), playback({ status: 'error' }), false],
        ['another disc is held', home({ viewAlbumId: 'room' }), playback(), false],
        ['the dial is open', home({ scene: 'discChange' }), playback(), false],
        ['the list is open', home({ scene: 'list' }), playback(), false],
        ['the MV is open', home({ overlay: 'mv' }), playback(), false],
        ['the booklet is open', home({ overlay: 'booklet' }), playback(), false],
    ])('should tell whether the disc face swipes when %s', (_c, stage, state, can) => {
        expect(homeView(document, stage, state).canSkip).toBe(can);
    });

    // T-141（補一 A ④）：隨機播放時預覽用真正嘅次序（controller 嘅歷史同隊列）
    it('should carry the shuffle order for the preview, and none in other modes', () => {
        const sequence = { history: ['apollo-18-03'], upcoming: ['apollo-18-03'] };
        const state = playback({ trackId: 'apollo-18-01' });
        const shuffled = homeView(
            document,
            home(),
            state,
            undefined,
            'shuffle',
            true,
            undefined,
            sequence,
        );
        expect(shuffled.skip?.sequence).toEqual(sequence);
        expect(homeView(document, home(), state).skip?.sequence).toBeUndefined();
    });

    // T-141（D168）：歌書直排淨係暫停緊（用戶暫停、重開 app 泊位）先有；開場（播緊）、播完嗰 3 秒唔係
    it.each([
        ['user paused', userPaused, true],
        ['parked after a reopen', playback({ status: 'paused', pauseReason: 'restore' }), true],
        ['playing', playback(), false],
        ['ended', playback({ status: 'ended' }), false],
    ])('should tell whether the loaded song is paused when %s', (_c, state, paused) => {
        expect(homeView(document, home(), state).paused).toBe(paused);
    });

    it('should carry the rows of the loaded disc and the loaded track only when it swipes', () => {
        const view = homeView(document, home(), playback({ trackId: 'apollo-18-03' }));
        expect(view.skip?.rows.map((row) => row.number)).toEqual(['01', '02', '03']);
        expect(view.skip?.index).toBe(2);
        expect(view.skip?.accent).toBe(view.accent);
        expect(homeView(document, home({ scene: 'list' }), playback()).skip).toBeNull();
    });
});

/* T-072：歌書（Functional Spec CR-002「歌書」、D24、CR-003 決定 5） */
describe('homeView booklet', () => {
    const document = sampleDocument();
    const credits = { composer: '甲', lyricist: null, arranger: '乙', producer: null };
    document.albums[0]!.tracks[0]!.credits = credits;

    it('should show the loaded track and its credits while the booklet is open', () => {
        const view = homeView(document, home({ overlay: 'booklet' }), playback());
        expect(view.booklet).toEqual({
            trackId: 'apollo-18-01',
            title: 'apollo-18 1',
            credits,
            lyricsUrl: null,
        });
    });

    // T-082：歌詞檔網址 = lyricsBase + 檔名（API-072）
    it('should point at the lyrics file of the track', () => {
        const withLyrics = sampleDocument();
        withLyrics.albums[0]!.tracks[0]!.lyrics = '0123456789abcdef.json';
        expect(
            homeView(withLyrics, home({ overlay: 'booklet' }), playback()).booklet?.lyricsUrl,
        ).toBe('https://api.example/catalog/v1/lyrics/0123456789abcdef.json');
    });

    // 歌書開住時暫停：歌書留住（決定 5）；播完未放低（D99 ②：等歌書收埋先計 3 秒）都照顯示
    it.each([
        ['paused', userPaused],
        ['ended', playback({ status: 'ended' })],
    ])('should keep the booklet when the track is %s', (_c, state) => {
        expect(homeView(document, home({ overlay: 'booklet' }), state).booklet?.trackId).toBe(
            'apollo-18-01',
        );
    });

    it('should follow the next track when it changes while open', () => {
        const next = playback({ trackId: 'apollo-18-03' });
        expect(homeView(document, home({ overlay: 'booklet' }), next).booklet?.trackId).toBe(
            'apollo-18-03',
        );
    });

    it.each([
        ['the booklet is closed', home(), playback()],
        ['nothing is loaded', home({ overlay: 'booklet' }), IDLE_PLAYBACK],
    ])('should have no booklet when %s', (_c, stage, state) => {
        expect(homeView(document, stage, state).booklet).toBeNull();
    });
});

/* S-316（CR-013 D141 + 主 session 接受嘅規則）：冇收藏，但 ♥ 碟喺唱片機入面（播完而拎住另一隻碟）：♥ 格留住，細唱片機搵到佢 */
describe('homeView heart disc in the machine', () => {
    it('should keep the heart position while the Favourites disc is the loaded one', () => {
        const document = withFavourites(sampleDocument(), []);
        const ended = playback({
            status: 'ended',
            albumId: FAVOURITES_ALBUM_ID,
            trackId: 'room-01',
        });
        const view = homeView(document, home({ viewAlbumId: 'room' }), ended);
        expect(view.dial.hasHeart).toBe(true);
        expect(view.mini?.face).toBe('favourites');
    });

    it('should have no heart position once nothing from it is loaded', () => {
        const document = withFavourites(sampleDocument(), []);
        expect(homeView(document, home({ viewAlbumId: 'room' }), IDLE_PLAYBACK).dial.hasHeart).toBe(
            false,
        );
    });
});
