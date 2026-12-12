import { fireEvent, render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitPaneStage } from '../stage/fitStage';
import { DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { OpenPortraitScene } from './OpenPortraitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';

/*
 * T-167c（Duo 設計稿 打開・直 nowCard()、infoParts()、setWheel()、閂歌書 cardFresh）：播緊、暫停時機蓋用歌資訊卡
 *（左邊正方專輯圖；右邊音量條 + 歌名 + 心形、「播放中／已暫停：第 NN 首 · 已播 / 全長」、進度線；碟名同年份照用大字）。
 * 揀碟、拎住另一隻碟、歌書、歌單用返原本左上排法。過場：開字母盤舊卡淡出落；閂歌書、收字母盤卡入場、碟名淡入
 */
const handlers = {
    onSpindle: vi.fn(),
    onBooklet: vi.fn(),
    onMv: vi.fn(),
    onMode: vi.fn(),
    onCloseList: vi.fn(),
    onTurnStart: vi.fn(),
    onTurn: vi.fn(),
    onTurnEnd: vi.fn(),
    onTurnCancel: vi.fn(),
    onFavourites: vi.fn(),
    onReturnToLoaded: vi.fn(),
    onFavourite: vi.fn(),
    onOpenList: vi.fn(),
    onFocusListTrack: vi.fn(),
    onPlayListTrack: vi.fn(),
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
    positionSec: 43,
    durationSec: 215,
};
const PAUSED: PlaybackState = { ...PLAYING, status: 'paused', pauseReason: 'user' };
const LOADED: Partial<StageState> = { selectedTrackId: 'apollo-18-01' };
const DIAL: Partial<StageState> = { ...LOADED, scene: 'discChange' };
const BOOKLET: Partial<StageState> = { ...LOADED, overlay: 'booklet' };

const FIT = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);

const viewOf = (stage: Partial<StageState>, playback: PlaybackState) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const scene = (stage: Partial<StageState>, playback: PlaybackState) => (
    <StageContext.Provider value={FIT}>
        <OpenPortraitScene
            view={viewOf(stage, playback)}
            handlers={handlers}
            measure={estimateTextWidth}
        />
    </StageContext.Provider>
);

const renderScene = (stage: Partial<StageState> = LOADED, playback: PlaybackState = PLAYING) => {
    const result = render(scene(stage, playback));
    const part = (name: string, within: ParentNode = result.container) =>
        within.querySelector<SVGElement>(`[data-part="${name}"]`);
    const card = () => part('now-card');
    const go = (next: Partial<StageState>, nextPlayback = playback) =>
        result.rerender(scene(next, nextPlayback));
    return { ...result, part, card, go };
};

describe('OpenPortraitScene now-playing card', () => {
    it('should show the card in the lid while a song plays', () => {
        const { card, part } = renderScene();
        expect(card()).not.toBeNull();
        expect(part('now-card-title')).toHaveTextContent('apollo-18 1');
        expect(part('now-card-title')).toHaveAttribute('aria-label', 'apollo-18 1');
        // 原本左上嗰份歌名唔再出
        expect(part('song-title')).toBeNull();
        expect(part('track-line')).toBeNull();
    });

    it('should keep the big album title and year above the card', () => {
        const { part } = renderScene();
        expect(part('album-title')).toHaveTextContent('APOLLO-18');
        expect(part('album-rule')).not.toBeNull();
    });

    it('should draw the square cover on the left at (74, 340), 280 across', () => {
        const cover = renderScene().part('now-card-cover-frame');
        expect(cover).toHaveAttribute('x', '74');
        expect(cover).toHaveAttribute('y', '340');
        expect(cover).toHaveAttribute('width', '280');
        expect(cover).toHaveAttribute('height', '280');
    });

    it('should write the playing status with the track number and the time', () => {
        expect(renderScene().part('now-card-status')).toHaveTextContent(
            '播放中：第 01 首 · 0:43 / 3:35',
        );
    });

    it('should write the paused status while paused', () => {
        expect(renderScene(LOADED, PAUSED).part('now-card-status')).toHaveTextContent(
            '已暫停：第 01 首 · 0:43 / 3:35',
        );
    });

    it('should fill the progress line by the played share of the song', () => {
        const { part } = renderScene();
        expect(part('now-card-progress-track')).toHaveAttribute('width', '608');
        expect(Number(part('now-card-progress-fill')?.getAttribute('width'))).toBeCloseTo(
            (608 * 43) / 215,
            0,
        );
    });

    it('should bounce the bars only while playing', () => {
        const bars = (container: HTMLElement) =>
            container.querySelector('[data-part="now-card"] [data-part="song-bars"]');
        expect(bars(renderScene().container)).toHaveClass('eq-on');
        expect(bars(renderScene(LOADED, PAUSED).container)).not.toHaveClass('eq-on');
    });

    // 心形：照用左上嗰粒（名、aria-pressed、㩒 = 收藏）
    it('should keep the heart button after the title', () => {
        const { container } = renderScene();
        const heart = container.querySelector(
            '[data-part="now-card"] [data-part="song-heart"]',
        ) as SVGElement;
        expect(heart).toHaveAttribute('role', 'button');
        expect(heart).toHaveAttribute('aria-label', '收藏這首歌');
        expect(heart).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(heart);
        expect(handlers.onFavourite).toHaveBeenCalled();
    });

    // 唔係新嘅 focus trap：卡入面淨係心形一粒掣
    it('should leave the heart as the only focusable part of the card', () => {
        const card = renderScene().card() as SVGElement;
        expect(card.querySelectorAll('[tabindex]')).toHaveLength(1);
        expect(card.querySelector('[tabindex]')).toHaveAttribute('data-part', 'song-heart');
        expect(card).not.toHaveAttribute('role');
    });

    it('should not show a card on the phone', () => {
        const { container } = render(
            <HomeScene
                view={viewOf(LOADED, PLAYING)}
                handlers={handlers}
                measure={estimateTextWidth}
            />,
        );
        expect(container.querySelector('[data-part="now-card"]')).toBeNull();
        expect(container.querySelector('[data-part="song-title"]')).not.toBeNull();
    });
});

describe('OpenPortraitScene now-playing card: original layout', () => {
    it('should not show a card before a song is chosen', () => {
        expect(renderScene({}, IDLE_PLAYBACK).card()).toBeNull();
    });

    it('should use the original top-left song lines while the booklet is open', () => {
        const { card, part } = renderScene(BOOKLET);
        expect(card()).toBeNull();
        expect(part('song-title')).not.toBeNull();
    });

    it('should not show a card while holding another disc', () => {
        expect(renderScene({ viewAlbumId: 'room' }).card()).toBeNull();
    });

    it('should not show a card while the arc list is open', () => {
        expect(renderScene({ ...LOADED, scene: 'list' }).card()).toBeNull();
    });

    it('should not draw a leaving card when the dial is already open', () => {
        expect(renderScene(DIAL).card()).toBeNull();
    });
});

describe('OpenPortraitScene now-playing card motion', () => {
    it('should not animate the card on the first render', () => {
        const card = renderScene().card();
        expect(card).not.toHaveClass('now-card--in');
        expect(card).not.toHaveClass('now-card--out');
    });

    // 開字母盤：舊卡淡出落，唔接觸控、讀屏唔讀，心形離開 Tab 次序
    it('should let the old card fade out downwards when the dial opens', () => {
        const { card, go, container } = renderScene();
        go(DIAL);
        expect(card()).toHaveClass('now-card--out');
        expect(card()).toHaveAttribute('aria-hidden', 'true');
        expect(card()).toHaveAttribute('pointer-events', 'none');
        const heart = container.querySelector('[data-part="now-card"] [data-part="song-heart"]');
        expect(heart).not.toHaveAttribute('tabindex', '0');
    });

    it('should bring the card and the album title in when the dial closes', () => {
        const { card, go, part } = renderScene();
        go(DIAL);
        go(LOADED);
        expect(card()).toHaveClass('now-card--in');
        expect(card()).not.toHaveAttribute('aria-hidden');
        expect(part('now-card-album')).toHaveClass('now-card-album--in');
    });

    it('should bring the card in when the booklet closes', () => {
        const { card, go, part } = renderScene(BOOKLET);
        go(LOADED);
        expect(card()).toHaveClass('now-card--in');
        expect(part('now-card-album')).toHaveClass('now-card-album--in');
    });

    it('should show the card without an entrance when coming back from another disc', () => {
        const { card, go } = renderScene({ viewAlbumId: 'room' });
        go(LOADED);
        expect(card()).not.toBeNull();
        expect(card()).not.toHaveClass('now-card--in');
    });
});
