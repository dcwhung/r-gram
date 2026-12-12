import { render, screen } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { t } from '../i18n/t';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitPaneStage, type StageFit } from '../stage/fitStage';
import { DUO_OPEN_PORTRAIT, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { foldLineY } from '../stage/foldLine';
import { homeView } from './homeView';
import { OpenPortraitScene } from './OpenPortraitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';
import type { UpdateAction } from './TopGroup';
import type { TvView } from './tvView';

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

const tvHandlers = {
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onStop: vi.fn(),
    onVolume: vi.fn(),
    onToggleMute: vi.fn(),
    onSeekBy: vi.fn(),
    onSeekTo: vi.fn(),
};

/** 開住 MV：唱片停咗（App 開 MV 時暫停唱片），MV 播到 0:07 / 3:20 */
const RECORD: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'paused',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
    positionSec: 43,
    durationSec: 215,
};
const MV: Partial<StageState> = { selectedTrackId: 'apollo-18-01', overlay: 'mv' };

const tvView = (overrides: Partial<TvView> = {}): TvView => ({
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

const DESIGN_FIT = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);
const TALL_FIT = fitPaneStage(612, 976, DUO_OPEN_PORTRAIT_HEIGHT);

interface SceneOptions {
    tv?: TvView | null;
    risen?: boolean;
    fit?: StageFit;
    update?: UpdateAction | null;
    stage?: Partial<StageState>;
}

const renderScene = (options: SceneOptions = {}) => {
    const { tv = tvView(), risen = false, fit = DESIGN_FIT, update = null, stage = MV } = options;
    const view = homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        RECORD,
    );
    const { container } = render(
        <StageContext.Provider value={fit}>
            <OpenPortraitScene
                view={view}
                handlers={handlers}
                measure={estimateTextWidth}
                update={update}
                tv={tv}
                tvHandlers={tvHandlers}
                tvRisen={risen}
            />
        </StageContext.Provider>,
    );
    const home = container.querySelector<HTMLElement>('[data-part="home-layer"]');
    const part = (name: string, within: ParentNode = container) =>
        within.querySelector<SVGElement | HTMLElement>(`[data-part="${name}"]`);
    const deck = () => part('mv-deck');
    return { container, home, part, deck };
};

/*
 * T-167f（Duo 設計稿 打開・直 MV、用戶 2026-12-10）：電視喺機蓋（LidTv）；唱盤嗰半唔要控件，跟足播緊時機蓋嘅樣：
 * 大字碟名 + 年份、版本號、歌資訊卡（狀態同時間用 MV 嘅；mvDeck()：stageBg + 螺絲 + info 向下移到摺位）。
 * 開 MV 時淡入上移、熄機時淡出；電視開住背後 inert；摺位畫喺電視上面（S-928）
 */
describe('OpenPortraitScene MV', () => {
    it('should put the TV in the lid and make everything behind it inert', () => {
        const { home, part } = renderScene();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(home).toHaveAttribute('inert');
        expect(part('lid-tv')).not.toBeNull();
        expect(part('tv-veil')).toBeNull();
    });

    it('should show the MV info on the turntable half below the fold', () => {
        const { deck, home, part } = renderScene();
        const shown = deck();
        expect(home?.contains(shown ?? null)).toBe(true);
        const info = part('mv-deck-info', shown ?? undefined);
        expect(info).toHaveAttribute('transform', `translate(0 ${DUO_OPEN_PORTRAIT.fold.y})`);
        expect(part('album-title', info ?? undefined)).toHaveTextContent('APOLLO-18');
        expect(part('now-card', info ?? undefined)).not.toBeNull();
        expect(part('version', info ?? undefined)).not.toBeNull();
        expect(shown?.querySelectorAll('[data-part="screw"]').length ?? 0).toBeGreaterThan(0);
    });

    it('should move the MV info down with the fold on a tall screen', () => {
        const { deck, part } = renderScene({ fit: TALL_FIT });
        const info = part('mv-deck-info', deck() ?? undefined);
        const y = foldLineY(TALL_FIT, DUO_OPEN_PORTRAIT.fold.y);
        expect(info?.getAttribute('transform')).toBe(`translate(0 ${y})`);
    });

    // mvDeck()：paused = mvPaused、elapsedText = MV 時間、progress = MV 進度（唱片嘅 0:43 唔出）
    it('should show the MV state and time on the card', () => {
        const { deck, part } = renderScene();
        const status = part('now-card-status', deck() ?? undefined);
        expect(status).toHaveTextContent(t('miniTurntable.playing'));
        expect(status).toHaveTextContent(
            t('track.elapsedTotal', { elapsed: '0:07', total: '3:20' }),
        );
        expect(part('song-bars', deck() ?? undefined)).toHaveClass('eq-on');
    });

    it('should show the MV paused with still bars', () => {
        const { deck, part } = renderScene({ tv: tvView({ active: 'pause' }) });
        expect(part('now-card-status', deck() ?? undefined)).toHaveTextContent(
            t('miniTurntable.paused'),
        );
        expect(part('song-bars', deck() ?? undefined)).not.toHaveClass('eq-on');
    });

    it('should fade the MV info in when the TV comes up', () => {
        expect(renderScene().deck()).toHaveClass('mv-deck--in');
    });

    it('should fade the MV info out when the TV powers off', () => {
        const { deck } = renderScene({ tv: tvView({ phase: 'closing', active: 'stop' }) });
        expect(deck()).toHaveClass('mv-deck--out');
        expect(deck()).not.toHaveClass('mv-deck--in');
    });

    // S-866：轉機返嚟電視已經開住，資訊一出就喺度
    it('should not replay the entrance after a rotation', () => {
        const { deck } = renderScene({ risen: true });
        expect(deck()).toHaveClass('mv-deck');
        expect(deck()).not.toHaveClass('mv-deck--in');
    });

    // 有新版本：版本掣喺機蓋（電視後面），唱盤嗰半唔寫版本號
    it('should leave the version out while an update is waiting', () => {
        const { deck, part } = renderScene({ update: { onApply: vi.fn() } });
        expect(part('version', deck() ?? undefined)).toBeNull();
    });

    // S-928：電視開住時摺位畫喺電視上面（LidTv），唔喺唱片機嗰層再畫多一次
    it('should draw the fold once, over the TV', () => {
        const { home, part, container } = renderScene();
        expect(container.querySelectorAll('[data-part="fold"]')).toHaveLength(1);
        expect(part('fold', part('lid-tv') ?? undefined)).not.toBeNull();
        expect(part('fold', home ?? undefined)).toBeNull();
    });

    it('should keep the machine as before without the TV', () => {
        const { home, part, deck } = renderScene({
            tv: null,
            stage: { selectedTrackId: 'apollo-18-01' },
        });
        expect(deck()).toBeNull();
        expect(part('lid-tv')).toBeNull();
        expect(home).not.toHaveAttribute('inert');
        expect(part('fold', home ?? undefined)).not.toBeNull();
    });
});
