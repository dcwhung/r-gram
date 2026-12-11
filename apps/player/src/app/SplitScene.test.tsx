import { render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitSplitStage } from '../stage/fitSplitStage';
import { DESIGN_WIDTH } from '../stage/fitStage';
import { SPLIT_DECK } from '../stage/layouts/duoSplit';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { SplitScene } from './SplitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';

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
};

const renderSplit = (playback: PlaybackState = IDLE_PLAYBACK, stage: Partial<StageState> = {}) => {
    const view = homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );
    const { container } = render(
        <StageContext.Provider value={fitSplitStage(876, 612)}>
            <SplitScene view={view} handlers={handlers} measure={estimateTextWidth} />
        </StageContext.Provider>,
    );
    const panes = [...container.querySelectorAll<SVGSVGElement>('[data-part="pane"]')];
    const deck = panes.find((pane) => pane.dataset.pane === 'right') as SVGSVGElement;
    const part = (name: string, within: ParentNode = deck) =>
        within.querySelector<SVGElement>(`[data-part="${name}"]`);
    return { container, panes, deck, part };
};

/*
 * T-091c（CR-030 D220）：打開・橫兩屏（設計稿 splitMarkup）。次序：左屏底色 → 右屏唱機（可以跨摺位）→ 左屏內容，
 * 咁伸過摺位嘅轉盤喺左屏底色上面、左屏控件下面
 */
describe('SplitScene panes', () => {
    it('should paint the left background, then the turntable, then the left controls', () => {
        const { panes } = renderSplit();
        expect(panes.map((pane) => pane.dataset.pane)).toEqual(['left', 'right', 'left']);
    });

    it('should let the turntable pane spill over the hinge and clip the left panes', () => {
        const { panes } = renderSplit();
        expect(panes.map((pane) => pane.getAttribute('overflow'))).toEqual([
            'hidden',
            'visible',
            'hidden',
        ]);
    });

    it('should give each pane its own stage background', () => {
        const { panes, part } = renderSplit();
        expect(part('pane-backdrop', panes[0])).not.toBeNull();
        expect(part('pane-backdrop', panes[1])).not.toBeNull();
        expect(part('pane-backdrop', panes[2])).toBeNull();
    });

    // B-166 ①（用戶 2026-12-11）：摺位用同兩屏一樣嘅底色同幼紋（由右屏底色向左延伸一個摺位闊），電腦、平板睇落係一整塊機面
    it('should fill the hinge with the background of the turntable pane', () => {
        const { panes, part } = renderSplit();
        const hinge = SPLIT_DECK.dim.hinge;
        const fills = part('pane-backdrop', panes[1])?.querySelectorAll('rect') ?? [];
        expect(fills).toHaveLength(2);
        fills.forEach((fill) => {
            expect(Number(fill.getAttribute('x'))).toBeCloseTo(-hinge, 6);
            expect(Number(fill.getAttribute('width'))).toBeCloseTo(DESIGN_WIDTH + hinge, 6);
        });
        const left = part('pane-backdrop', panes[0])?.querySelectorAll('rect') ?? [];
        left.forEach((fill) => {
            expect(Number(fill.getAttribute('x') ?? 0)).toBe(0);
            expect(Number(fill.getAttribute('width'))).toBe(DESIGN_WIDTH);
        });
    });

    // T-091d：左屏控件（資訊、細掣、旋鈕同字母盤、分欄歌單欄）淨係喺上面嗰個左屏
    it('should put the controls in the top left pane only', () => {
        const { panes, part } = renderSplit();
        expect(part('knob-hit', panes[2])).not.toBeNull();
        expect(part('track-grid', panes[2])).not.toBeNull();
        expect(part('knob-hit', panes[0])).toBeNull();
        expect(part('knob-hit', panes[1])).toBeNull();
        expect(part('track-grid', panes[1])).toBeNull();
    });
});

/* 右屏 = 成部唱片機（設計稿 SPLIT_DECK）：轉盤、碟、唱臂；冇字母盤同旋鈕（喺左屏） */
describe('SplitScene turntable pane', () => {
    it('should centre the platter and the disc at (305, 805) in pane units', () => {
        const pin = renderSplit().part('pin-steel');
        expect(pin).toHaveAttribute('cx', String(SPLIT_DECK.disc.x));
        expect(pin).toHaveAttribute('cy', String(SPLIT_DECK.disc.y));
        expect(SPLIT_DECK.disc).toEqual({ x: 305, y: 805, r: 600 });
    });

    // 設計稿 bigArm()：translate(934 362) rotate(39.2) scale(−1 1)；唱臂形狀 × ARM_SCALE 0.857
    it('should mirror the tonearm around its pivot, turn it 39.2° and scale it by 0.857', () => {
        const { part } = renderSplit();
        expect(part('arm-side')).toHaveAttribute('data-side', 'left');
        expect(part('arm-side')).toHaveAttribute(
            'transform',
            'translate(934 362) rotate(39.2) scale(-0.857 0.857)',
        );
    });

    it('should park the arm at 139.2° and lower it at 99.2° when playing', () => {
        expect(renderSplit().part('arm')?.style.transform).toBe(
            'translate(0px, 0px) rotate(139.2deg)',
        );
        const playing = renderSplit(PLAYING, { selectedTrackId: 'apollo-18-01' });
        expect(playing.part('arm')?.style.transform).toBe('translate(0px, 0px) rotate(99.2deg)');
    });

    it('should screw only the two right corners of the turntable pane', () => {
        const { deck } = renderSplit();
        const screws = [...deck.querySelectorAll('[data-part="screw"] > circle:first-child')];
        expect(
            screws.map((circle) => [circle.getAttribute('cx'), circle.getAttribute('cy')]),
        ).toEqual([
            ['1018', '62'],
            ['1018', '1490'],
        ]);
    });

    it('should leave the dial, the knob and the track column scrim out of the turntable pane', () => {
        const { part } = renderSplit();
        expect(part('knob-hit')).toBeNull();
        expect(part('dial-plate')).toBeNull();
        expect(part('held-scrim')).toBeNull();
    });
});
