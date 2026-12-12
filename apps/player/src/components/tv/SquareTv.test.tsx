import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HomeScene } from '../../app/HomeScene';
import { homeView } from '../../app/homeView';
import { INITIAL_STAGE } from '../../app/stageReducer';
import type { TvView } from '../../app/tvView';
import { sampleDocument } from '../../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK } from '../../playback/playbackState';
import { DESIGN_WIDTH, fitPaneStage } from '../../stage/fitStage';
import { hitSizeUnits } from '../../stage/geometry';
import { SQUARE, SQUARE_DESIGN_HEIGHT, SQUARE_WIDTH_PX } from '../../stage/layouts/square';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { SquareTv } from './SquareTv';

/** 設計稿 tvK()：1080 ÷ 366.2 */
const K = DESIGN_WIDTH / 366.2;
const FIT = fitPaneStage(SQUARE_WIDTH_PX, SQUARE_WIDTH_PX, SQUARE_DESIGN_HEIGHT);

/** `translate(x y) …` 嘅 x */
const glyphX = (element: Element | null) =>
    Number(/^translate\(([\d.]+)/.exec(element?.getAttribute('transform') ?? '')?.[1]);

const view = (overrides: Partial<TvView> = {}): TvView => ({
    phase: 'open',
    title: 'Room 1',
    accent: '#c8442b',
    glow: '#ff8a6a',
    active: 'play',
    progress: 0.25,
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

const handlers = () => ({
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onStop: vi.fn(),
    onVolume: vi.fn(),
    onToggleMute: vi.fn(),
    onSeekBy: vi.fn(),
    onSeekTo: vi.fn(),
});

const renderTv = (tv: TvView = view()) => {
    const on = handlers();
    const { container } = render(
        <StageContext.Provider value={FIT}>
            <SquareTv
                layout={SQUARE}
                tv={tv}
                handlers={on}
                measure={estimateTextWidth}
                risen={false}
            />
        </StageContext.Provider>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const parts = (name: string) => [...container.querySelectorAll(`[data-part="${name}"]`)];
    return { container, part, parts, on };
};

/*
 * T-093f（CR-031 D229、D232）：HomeView 正面控制板款電視（設計稿 tvSetReal()、tvControlPlate()；
 * 格「MV 電視」）：行為同手機電視一樣（同一個 Tv），零件換成正面控制板款
 */
describe('SquareTv', () => {
    it('should draw a bare 1080 × 1080 TV across the whole square stage', () => {
        const { container, part } = renderTv();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(container.querySelector('.tv-svg')).toHaveAttribute('viewBox', '0 0 1080 1080');
        expect(part('tv-set')).toHaveAttribute('transform', 'translate(0 0)');
        expect(part('tv-shell-skin')).not.toBeNull();
        expect(part('tv-front')).not.toBeNull();
        expect(part('tv-square-plate')).not.toBeNull();
        expect(part('tv-veil')).not.toBeNull();
        // bare：冇天線、腳；冇右邊旋鈕板；冇虛線
        ['tv-antenna', 'tv-leg', 'tv-panel', 'tv-side-panel', 'tv-dashes'].forEach((name) =>
            expect(part(name)).toBeNull(),
        );
    });

    // 正方形：四角貼實（corner 0）
    it('should draw the casing with square corners', () => {
        const { part } = renderTv();
        expect(part('tv-shell')).toHaveAttribute('rx', '0');
        expect(part('tv-shell')).toHaveAttribute('height', '366.2');
    });

    it('should keep the strip: progress in the album colour, MV, title and time', () => {
        const { part } = renderTv();
        expect(part('tv-strip')).toHaveTextContent('MV');
        expect(part('tv-title')).toHaveTextContent('Room 1');
        expect(part('tv-time')).toHaveTextContent('0:07');
        expect(part('tv-progress')).toHaveAttribute('fill', '#c8442b');
    });

    // 44 CSS px（544 px 闊舞台）
    it('should give play, pause and stop a 44 px hit area and keep their behaviour', async () => {
        const { container, on } = renderTv();
        const ring = container.querySelector('[data-part="tv-play"] [data-focus-ring]');
        expect(Number(ring?.getAttribute('width'))).toBeCloseTo(hitSizeUnits(SQUARE), 3);
        await userEvent.click(screen.getByRole('button', { name: '暫停 MV' }));
        expect(on.onPause).toHaveBeenCalled();
        fireEvent.keyDown(screen.getByRole('group', { name: 'MV 電視' }), { key: 'Escape' });
        expect(on.onStop).toHaveBeenCalled();
    });

    // HV_TV_LAYOUT.knobs：兩粒旋鈕喺凹板左邊並排（x 46、124），刻度盤 × 0.8
    it('should put the two knobs side by side with hit areas at least 44 px', () => {
        const { part } = renderTv();
        expect(screen.getAllByRole('slider')).toHaveLength(2);
        const volume = part('tv-volume-hit');
        const seek = part('tv-seek-hit');
        expect(Number(volume?.getAttribute('cx'))).toBeCloseTo(46 * K, 3);
        expect(Number(seek?.getAttribute('cx'))).toBeCloseTo(124 * K, 3);
        expect(Number(seek?.getAttribute('cy'))).toBeCloseTo(327 * K, 3);
        expect(Number(volume?.getAttribute('r')) * 2).toBeGreaterThanOrEqual(hitSizeUnits(SQUARE));
    });

    // HV_TV_LAYOUT.iconDx：icon 喺旋鈕右邊 27（唔縮）
    it('should put the knob icons to the right of each knob', () => {
        const { part } = renderTv();
        expect(glyphX(part('tv-volume-glyph'))).toBeCloseTo((46 + 27) * K, 3);
        expect(glyphX(part('tv-seek-glyph'))).toBeCloseTo((124 + 27) * K, 3);
    });

    // D232：靜音 icon 跟手機 S-875（喇叭 + ×）
    it('should show a speaker with a cross when muted', () => {
        const { part } = renderTv(view({ muted: true }));
        const glyph = part('tv-volume-glyph');
        expect(glyph).toHaveAttribute('data-muted', 'true');
        expect(glyph?.querySelectorAll('path')).toHaveLength(2);
    });

    // HV_TV_LAYOUT.grille：六條直坑
    it('should draw a six-slat speaker grille on the plate', () => {
        const { parts } = renderTv();
        expect(parts('tv-grille-slat')).toHaveLength(6);
    });

    it('should make the machine behind inert while the TV is open', () => {
        const machine = homeView(
            sampleDocument(),
            { ...INITIAL_STAGE, scene: 'home' },
            IDLE_PLAYBACK,
        );
        const { container } = render(
            <StageContext.Provider value={FIT}>
                <HomeScene
                    view={machine}
                    handlers={new Proxy({}, { get: () => vi.fn() }) as never}
                    measure={estimateTextWidth}
                    layout={SQUARE}
                    tv={view()}
                    tvHandlers={handlers()}
                    TvLayer={SquareTv}
                />
            </StageContext.Provider>,
        );
        expect(container.querySelector('[data-part="home-layer"]')).toHaveAttribute('inert');
        expect(container.querySelector('[data-part="tv-square-plate"]')).not.toBeNull();
    });
});
