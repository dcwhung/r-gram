import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { rotateView } from '../components/rotate-notice/rotateView';
import { t } from '../i18n/t';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { homeView } from './homeView';
import { mvCardView, mvDeckClass } from './mvDeckView';
import { INITIAL_STAGE } from './stageReducer';
import type { TvView } from './tvView';

/** 開住 MV：唱片停咗（0:43 / 3:35），MV 播到 0:07 / 3:20 */
const PAUSED_RECORD: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'paused',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
    positionSec: 43,
    durationSec: 215,
};

const song = () => {
    const view = homeView(
        sampleDocument(),
        {
            ...INITIAL_STAGE,
            scene: 'home',
            viewAlbumId: 'apollo-18',
            selectedTrackId: 'apollo-18-01',
            overlay: 'mv',
        },
        PAUSED_RECORD,
    );
    const shown = rotateView(view);
    if (!shown) throw new Error('no loaded song');
    return shown;
};

const tv = (overrides: Partial<TvView> = {}): TvView => ({
    phase: 'open',
    title: 'apollo-18 1',
    accent: '#c8442b',
    glow: '#ff8a6a',
    active: 'play',
    progress: 0.035,
    timeText: '0:07',
    failed: false,
    video: document.createElement('video'),
    volume: 1,
    muted: false,
    volumeSupported: true,
    positionSec: 7,
    durationSec: 200,
    ...overrides,
});

/*
 * T-167f（Duo 設計稿 打開・直 mvDeck()：`{ ...st, paused: mvPaused, elapsedText: MV.time, progress: MV.progress }`）：
 * 唱盤嗰半嘅歌資訊卡同機蓋一樣，但狀態、時間、進度用 MV 嘅（唱片開 MV 時停咗）
 */
describe('mvCardView', () => {
    it('should show the MV playing with its own time and progress', () => {
        const card = mvCardView(song(), tv());
        expect(card).toMatchObject({
            state: 'playing',
            statusKey: 'miniTurntable.playing',
            elapsedText: t('track.elapsedTotal', { elapsed: '0:07', total: '3:20' }),
            progress: 0.035,
        });
        // 首歌嘅資料照跟載入嘅歌
        expect(card.title).toBe(song().title);
        expect(card.trackNo).toBe(1);
    });

    it('should show the MV paused', () => {
        expect(mvCardView(song(), tv({ active: 'pause' }))).toMatchObject({
            state: 'paused',
            statusKey: 'miniTurntable.paused',
        });
    });

    it('should show only the elapsed time while the MV length is unknown', () => {
        expect(mvCardView(song(), tv({ durationSec: null })).elapsedText).toBe('0:07');
    });

    it('should show the failure like the lid card when the MV cannot load', () => {
        expect(mvCardView(song(), tv({ failed: true, active: null }))).toMatchObject({
            state: 'failed',
            statusKey: 'track.failed',
            elapsedText: null,
        });
    });
});

/*
 * 設計稿 openPortraitInner()：開 MV（mvFresh）淡入上移、熄機（mvClosing）淡出落；已經升起咗（轉機返嚟，S-866）唔再入場
 */
describe('mvDeckClass', () => {
    it('should fade the deck info in when the TV comes up', () => {
        expect(mvDeckClass('open', false)).toBe('mv-deck mv-deck--in');
    });

    it('should not replay the entrance for a TV that is already up', () => {
        expect(mvDeckClass('open', true)).toBe('mv-deck');
    });

    it('should fade the deck info out while the TV powers off', () => {
        expect(mvDeckClass('closing', false)).toBe('mv-deck mv-deck--out');
        expect(mvDeckClass('closing', true)).toBe('mv-deck mv-deck--out');
    });
});
