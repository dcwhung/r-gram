import { fireEvent, render, screen } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { orbitTransform } from '../stage/geometry';
import { PHONE_LAYOUT as LAYOUT } from '../stage/layouts';
import { IDLE_PLAYBACK } from '../playback/playbackState';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene, type HomeHandlers } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

const handlersOf = (): HomeHandlers => ({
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
});

/** 旋鈕感應圈喺螢幕上：圓心 (200, 600)、半徑 50 px */
const CENTRE = { x: 200, y: 600 };
const RADIUS_PX = 50;
const at = (deg: number) => ({
    clientX: CENTRE.x + RADIUS_PX * 2 * Math.cos((deg * Math.PI) / 180),
    clientY: CENTRE.y + RADIUS_PX * 2 * Math.sin((deg * Math.PI) / 180),
    pointerId: 1,
});

/** 字母盤開住、指住第一隻碟（apollo-18；兩隻真碟 = 兩格） */
const renderOpen = () => {
    const stage: StageState = { ...INITIAL_STAGE, scene: 'discChange', viewAlbumId: 'apollo-18' };
    const view = homeView(sampleDocument(), stage, IDLE_PLAYBACK);
    const result = render(
        <HomeScene view={view} handlers={handlersOf()} measure={estimateTextWidth} />,
    );
    const hit = result.container.querySelector('[data-part="knob-hit"]') as Element;
    hit.getBoundingClientRect = () =>
        ({
            left: CENTRE.x - RADIUS_PX,
            top: CENTRE.y - RADIUS_PX,
            width: RADIUS_PX * 2,
            height: RADIUS_PX * 2,
        }) as DOMRect;
    const disc = () =>
        result.container.querySelector<SVGElement>(
            '[data-part="stack-disc"][data-album="apollo-18"]',
        );
    return { ...result, disc, knob: screen.getByRole('slider', { name: '選擇唱片' }) };
};

/* 第 22 版補三（T-129）：擰緊旋鈕時碟疊連續跟手指（唔係一格一格跳），鬆手沿弧線吸附返而家隻碟 */
describe('HomeScene stack while the knob turns', () => {
    const { orbit, scale } = LAYOUT;
    /** 兩格：成條刻度弧 = 一格 */
    const step = scale.toDeg - scale.fromDeg;

    it('should move the stack with the finger between two discs', () => {
        const { knob, disc } = renderOpen();
        expect(disc()?.style.transform).toBe(orbitTransform(LAYOUT, orbit.startDeg, 1));
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(step * 0.25));
        expect(disc()?.style.transform).toBe(
            orbitTransform(LAYOUT, orbit.startDeg - orbit.stepDeg * 0.25, 1),
        );
        // W-081：擰緊冇過場（data-live），鬆手先用過場吸附
        expect(disc()).toHaveAttribute('data-live', 'true');
        fireEvent.pointerUp(knob, at(step * 0.25));
        expect(disc()?.style.transform).toBe(orbitTransform(LAYOUT, orbit.startDeg, 1));
        expect(disc()).toHaveAttribute('data-live', 'false');
    });

    // B-109（S-322）：DiscStack 鬆手嘅 onSnap 要接到壓碟層（useHubLayer）：吸附期間當碟滑緊（focus 框唔畫）
    it('should tell the hub layer that the stack is snapping back after the finger lets go', () => {
        const { container, knob } = renderOpen();
        const spindle = () => container.querySelector('.spindle');
        fireEvent.pointerDown(knob, at(0));
        fireEvent.pointerMove(knob, at(step * 0.25));
        expect(spindle()).not.toHaveAttribute('data-sliding');
        fireEvent.pointerUp(knob, at(step * 0.25));
        expect(spindle()).toHaveAttribute('data-sliding', 'true');
    });
});
