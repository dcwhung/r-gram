import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { px } from '../components/svgNumber';
import { MOTION } from '../config/motion';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitSplitStage } from '../stage/fitSplitStage';
import { DUO_PANE_HEIGHT } from '../stage/layouts/duoPane';
import { PANE_SCALE, SPLIT, SPLIT_DECK } from '../stage/layouts/duoSplit';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { SplitScene } from './SplitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';
import type { HomeHandlers } from './Turntable';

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
    onKnobGrab: vi.fn(),
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

const viewOf = (stage: Partial<StageState> = {}, playback: PlaybackState = PLAYING) =>
    homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );

const FIT = fitSplitStage(876, 612);

const scene = (view = viewOf({ scene: 'list' }), live: HomeHandlers = handlers) => (
    <StageContext.Provider value={FIT}>
        <SplitScene view={view} handlers={live} measure={estimateTextWidth} />
    </StageContext.Provider>
);

/** 好似 useHome 咁：碟面開歌單、暗層收歌單真係改到場景狀態 */
const Live = () => {
    const [list, setList] = useState(false);
    const live = {
        ...handlers,
        onOpenList: () => setList(true),
        onCloseList: () => setList(false),
    };
    return scene(viewOf({ scene: list ? 'list' : 'home' }), live);
};

const panesOf = (container: HTMLElement) => [
    ...container.querySelectorAll<SVGSVGElement>('[data-part="pane"]'),
];
const deckOf = (container: HTMLElement) =>
    panesOf(container).find((pane) => pane.dataset.pane === 'right') as SVGSVGElement;
/** 弧線歌單自己一層右屏（喺左屏控件上面；S-892） */
const listPaneOf = (container: HTMLElement) =>
    panesOf(container).filter((pane) => pane.dataset.pane === 'right')[1] as SVGSVGElement;
/** 舞台左邊喺右屏座標（屏單位） */
const STAGE_LEFT = -SPLIT.right.x / PANE_SCALE;
const part = (within: ParentNode, name: string) =>
    within.querySelector<SVGElement>(`[data-part="${name}"]`);
const cover = (container: HTMLElement) => part(container, 'split-list-cover-veil') as SVGElement;

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

beforeEach(() => {
    Object.values(handlers).forEach((handler) => handler.mockClear());
    stubReducedMotion(true);
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

/*
 * T-091e（CR-030 D220；設計稿 splitMarkup()、listLayer()、dimLayer()）：弧線歌單圍住右屏隻碟（SPLIT_DECK 碟心
 * (305, 805)、LIST r 476）；暗層由摺位左邊（−DIM_HINGE）蓋到右屏右邊，中間留唱片夾個窿
 */
describe('SplitScene arc list', () => {
    it('should open the arc list around the right-pane disc', () => {
        const { container } = render(scene());
        const list = part(listPaneOf(container), 'arc-list');
        expect(list).not.toBeNull();
        const line = list?.querySelector<SVGGElement>('.arc-line');
        expect(line?.style.transformOrigin).toBe(`${SPLIT_DECK.disc.x}px ${SPLIT_DECK.disc.y}px`);
        const numbers = [...(list?.querySelectorAll('[data-part="arc-number"]') ?? [])];
        const centreX = String(SPLIT_DECK.disc.x - SPLIT_DECK.arc.r);
        expect(numbers.map((number) => number.getAttribute('x'))).toContain(centreX);
    });

    // S-892（用戶 2026-12-11）：成個舞台一塊暗層（左屏、摺位、右屏），兩屏相接冇髮絲線；歌名喺暗層上面
    it('should darken the whole stage with a single dim layer, keeping the spindle hole', () => {
        const { container } = render(scene());
        const veils = container.querySelectorAll('[data-part="arc-veil"]');
        expect(veils).toHaveLength(1);
        const d = veils[0]?.getAttribute('d') ?? '';
        const left = px(STAGE_LEFT);
        expect(d.startsWith(`M${left} `)).toBe(true);
        expect(d).toContain('H1080V');
        expect(d).toContain(`H${left}z`);
        expect(d).toMatch(new RegExp(` ${SPLIT_DECK.disc.y}a`));
        expect(veils[0]).toHaveAttribute('opacity', String(SPLIT_DECK.list.veil));
        expect(deckOf(container).contains(veils[0] as Element)).toBe(false);
    });

    it('should paint the dim layer over the left controls and under the list rows', () => {
        const { container } = render(scene());
        const panes = panesOf(container);
        expect(panes.map((pane) => pane.dataset.pane)).toEqual([
            'left',
            'right',
            'left',
            'right',
            'left',
        ]);
        const controls = panes[2] as SVGSVGElement;
        const list = panes[3] as SVGSVGElement;
        expect(part(controls, 'track-grid')).not.toBeNull();
        expect(list.getAttribute('overflow')).toBe('visible');
        const veil = part(list, 'arc-veil') as SVGElement;
        const rows = part(list, 'arc-number') as SVGElement;
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(controls.compareDocumentPosition(veil) & follows).toBeTruthy();
        expect(veil.compareDocumentPosition(rows) & follows).toBeTruthy();
    });

    // D221：左屏照舊係「暗位」（㩒 = 收歌單，唔捲歌單），不過唔再畫第二塊暗層
    it('should keep a left-pane tap layer that paints nothing', () => {
        const { container } = render(scene());
        const top = panesOf(container)[4] as SVGSVGElement;
        expect(top.getAttribute('overflow')).toBe('visible');
        const rect = cover(container);
        expect(top.contains(rect)).toBe(true);
        expect(rect.getAttribute('x')).toBe('0');
        expect(rect.getAttribute('width')).toBe('1080');
        expect(Number(rect.getAttribute('y'))).toBeLessThanOrEqual(0);
        const bottom = Number(rect.getAttribute('y')) + Number(rect.getAttribute('height'));
        expect(bottom).toBeGreaterThanOrEqual(DUO_PANE_HEIGHT);
        expect(rect).toHaveAttribute('fill', 'none');
        expect(rect).toHaveAttribute('pointer-events', 'all');
    });

    // 碟名同歌名照手機用白字喺暗層上面（框入面嗰首），只係睇，唔接收㩒
    it('should write the white album and list song names over the left dim layer', () => {
        const { container } = render(scene());
        const top = panesOf(container)[4] as SVGSVGElement;
        const info = part(top, 'info');
        expect(info).toHaveClass('info--dark');
        expect(info?.closest('[pointer-events="none"]')).not.toBeNull();
        expect(part(top, 'song-heart')).toBeNull();
    });

    // D127 喺分屏唔用（設計稿 openList()：打開・橫歌單欄喺左屏、弧線歌單喺右屏，唔使收，直接開）
    it('should open the list at once from the disc face, keeping the left track grid', () => {
        vi.useFakeTimers();
        stubReducedMotion(false);
        const { container } = render(scene(viewOf({}, IDLE_PLAYBACK)));
        fireEvent.click(part(container, 'disc-face') as SVGElement);
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(container.querySelector('.held-collapse')).toBeNull();
        expect(part(container, 'track-grid')).not.toBeNull();
    });

    it('should keep the left track grid under the dim layer, below the song name', () => {
        const { container } = render(scene(viewOf({ scene: 'list' }, IDLE_PLAYBACK)));
        const grid = part(panesOf(container)[2] as SVGSVGElement, 'track-grid');
        expect(grid).not.toBeNull();
    });
});

/*
 * D221（用戶 2026-12-11）：弧線歌單開住，㩒左屏任何位都係先收歌單（D216 收起過場），唔觸發底下嘅掣；
 * 鍵盤同手機一樣：底下嘅掣 Tab 唔到，Esc 收，Tab 喺舞台入面兜圈
 */
describe('SplitScene left pane while the arc list is open (D221)', () => {
    it('should not scroll the list when dragging on the left pane', () => {
        const { container } = render(scene());
        const before = container.querySelector('[role="listbox"]')?.innerHTML;
        fireEvent.pointerDown(cover(container), { clientX: 10, clientY: 300, pointerId: 1 });
        fireEvent.pointerMove(cover(container), { clientX: 10, clientY: 100, pointerId: 1 });
        fireEvent.pointerUp(cover(container), { clientX: 10, clientY: 100, pointerId: 1 });
        expect(container.querySelector('[role="listbox"]')?.innerHTML).toBe(before);
        expect(handlers.onFocusListTrack).not.toHaveBeenCalled();
    });

    it('should close the list from the left pane after the closing transition', () => {
        vi.useFakeTimers();
        stubReducedMotion(false);
        const { container } = render(scene());
        fireEvent.pointerDown(cover(container));
        fireEvent.click(cover(container));
        expect(part(container, 'arc-list')).toHaveClass('arc-list--out');
        expect(part(container, 'split-list-cover')).toHaveClass('arc-list--out');
        expect(container.querySelector('.list-info-out')).not.toBeNull();
        expect(handlers.onCloseList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
    });

    it('should fire nothing else from the left pane', () => {
        const { container } = render(scene());
        fireEvent.pointerDown(cover(container));
        fireEvent.click(cover(container));
        const others = Object.entries(handlers).filter(([name]) => name !== 'onCloseList');
        others.forEach(([, handler]) => expect(handler).not.toHaveBeenCalled());
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
    });

    it('should close at once when motion is reduced', () => {
        const { container } = render(scene());
        fireEvent.click(cover(container));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
        expect(part(container, 'arc-list')).not.toHaveClass('arc-list--out');
    });

    it('should play the opening transition on both panes', () => {
        stubReducedMotion(false);
        const { container, rerender } = render(scene(viewOf()));
        rerender(scene(viewOf({ scene: 'list' })));
        expect(part(container, 'arc-list')).toHaveClass('arc-list--in');
        expect(part(container, 'split-list-cover')).toHaveClass('arc-list--in');
        expect(container.querySelector('.list-info-in')).not.toBeNull();
    });

    it('should take the left pane out of the tab order', () => {
        const { container } = render(scene());
        const left = panesOf(container)[2] as SVGSVGElement;
        expect(left.querySelectorAll('[tabindex="0"]')).toHaveLength(0);
        expect(cover(container)).toHaveAttribute('tabindex', '-1');
        // W-132：淨係畀手指㩒；讀屏用右屏暗層嗰粒「關閉歌單」
        expect(cover(container)).toHaveAttribute('aria-hidden', 'true');
    });

    it('should keep Tab inside the stage stops on the turntable pane', () => {
        const { container } = render(scene());
        expect(screen.getByRole('listbox')).toHaveFocus();
        const visited = Array.from({ length: 4 }, () => {
            fireEvent.keyDown(document, { key: 'Tab' });
            return document.activeElement as Element;
        });
        const right = panesOf(container).filter((pane) => pane.dataset.pane === 'right');
        visited.forEach((element) => {
            expect(right.some((pane) => pane.contains(element))).toBe(true);
        });
        expect(visited).toContain(container.querySelector('.spindle'));
    });

    it('should close on Escape and give the focus back to the disc face', () => {
        const { container } = render(<Live />);
        fireEvent.click(part(container, 'disc-face') as SVGElement);
        expect(screen.getByRole('listbox')).toHaveFocus();
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(part(container, 'arc-list')).toBeNull();
        expect(part(container, 'split-list-cover')).toBeNull();
        expect(part(container, 'disc-face')).toHaveFocus();
    });

    // W-132：讀屏同手機一樣淨係得一粒「關閉歌單」；左屏暗層下面嘅歌單欄唔讀，收返之後先讀返
    it('should expose a single close button and hide the covered left pane from screen readers', () => {
        const { container } = render(<Live />);
        expect(screen.getByRole('list', { name: /的歌曲/ })).toBeInTheDocument();
        fireEvent.click(part(container, 'disc-face') as SVGElement);
        expect(screen.getAllByRole('button', { name: '關閉歌單' })).toHaveLength(1);
        expect(screen.queryByRole('list', { name: /的歌曲/ })).toBeNull();
        expect(screen.queryByRole('button', { name: '收藏這首歌' })).toBeNull();
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.getByRole('list', { name: /的歌曲/ })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: '收藏這首歌' })).toBeInTheDocument();
    });
});
