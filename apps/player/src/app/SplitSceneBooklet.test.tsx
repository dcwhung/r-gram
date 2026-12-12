import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { px } from '../components/svgNumber';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitSplitStage } from '../stage/fitSplitStage';
import { DUO_PANE_HEIGHT } from '../stage/layouts/duoPane';
import { hubClearRadius } from '../components/arc-list/ArcParts';
import { PANE_SCALE, SPLIT, SPLIT_BOOK, SPLIT_DECK } from '../stage/layouts/duoSplit';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { SplitScene } from './SplitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';
import type { HomeHandlers } from './Turntable';

const handlers = () => ({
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

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

/** 第 1 首有歌詞同曲詞編監 */
const withLyrics = () => {
    const document = sampleDocument();
    const first = document.albums[0]?.tracks[0];
    if (!first) throw new Error('fixture changed');
    first.lyrics = '0123456789abcdef.json';
    first.credits = { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' };
    return document;
};

const viewOf = (overlay: StageState['overlay']) =>
    homeView(
        withLyrics(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', overlay },
        PLAYING,
    );

const FIT = fitSplitStage(876, 612);

const scene = (view: ReturnType<typeof viewOf>, live: HomeHandlers = handlers()) => (
    <StageContext.Provider value={FIT}>
        <SplitScene view={view} handlers={live} measure={estimateTextWidth} />
    </StageContext.Provider>
);

/** 好似 useHome 咁：i 掣真係改到場景狀態 */
const Live = ({ spy }: { spy: ReturnType<typeof handlers> }) => {
    const [overlay, setOverlay] = useState<StageState['overlay']>(null);
    const live = {
        ...spy,
        onBooklet: () => setOverlay((now) => (now === 'booklet' ? null : 'booklet')),
    };
    return scene(viewOf(overlay), live);
};

const panesOf = (container: HTMLElement) => [
    ...container.querySelectorAll<SVGSVGElement>('[data-part="pane"]'),
];
const part = (within: ParentNode, name: string) =>
    within.querySelector<SVGElement>(`[data-part="${name}"]`);
const infoButton = () => screen.getByRole('button', { name: '歌書：歌詞及創作人員' });

const stubReducedMotion = (reduce: boolean) =>
    vi.stubGlobal(
        'matchMedia',
        vi.fn(() => ({ matches: reduce })),
    );

beforeEach(() => stubReducedMotion(true));
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

/*
 * T-091e（CR-030 D220；設計稿 splitMarkup() 歌書、SPLIT_BOOK、splitPanel()）：左屏底色同旋鈕 → 右屏唱機（壓暗，
 * 中間留窿睇到碟）→ 左屏歌書（唔畫底色、暗層唔開窿）、白字歌資訊、三粒細掣
 */
describe('SplitScene booklet layers', () => {
    it('should put the booklet in its own left pane over the turntable', () => {
        const { container } = render(scene(viewOf('booklet')));
        const panes = panesOf(container);
        expect(panes.map((pane) => pane.dataset.pane)).toEqual(['left', 'right', 'left']);
        const book = panes[2] as SVGSVGElement;
        expect(part(book, 'booklet')).not.toBeNull();
        expect(part(book, 'pane-backdrop')).toBeNull();
        expect(part(book, 'track-grid')).toBeNull();
    });

    it('should keep only the background and the covered knob under the turntable', () => {
        const { container } = render(scene(viewOf('booklet')));
        const under = panesOf(container)[0] as SVGSVGElement;
        expect(part(under, 'pane-backdrop')).not.toBeNull();
        expect(under.querySelector('.knob')).toHaveAttribute('tabindex', '-1');
        expect(part(under, 'track-grid')).toBeNull();
        expect(part(under, 'small-buttons')).toBeNull();
    });

    // S-892（用戶 2026-12-11）：成個舞台一塊暗層（左屏、摺位、右屏唱機），兩屏相接冇髮絲線；中間留右屏唱片夾個窿
    it('should darken the whole stage with a single dim layer, keeping the spindle hole', () => {
        const { container } = render(scene(viewOf('booklet')));
        const veils = container.querySelectorAll('[data-part="booklet-veil"]');
        expect(veils).toHaveLength(1);
        const book = panesOf(container)[2] as SVGSVGElement;
        expect(book.contains(veils[0] as Element)).toBe(true);
        const d = veils[0]?.getAttribute('d') ?? '';
        const right = px(SPLIT.width / PANE_SCALE);
        expect(d).toMatch(new RegExp(`^M0 -?[\\d.]+H${right}V-?[\\d.]+H0z`));
        const [top, bottom] = (d.match(/-?[\d.]+/g) ?? []).map(Number).filter((_, i) => i % 2);
        expect(top).toBeLessThanOrEqual(0);
        expect(bottom).toBeGreaterThanOrEqual(DUO_PANE_HEIGHT);
        const holeX = SPLIT.right.x / PANE_SCALE + SPLIT_DECK.disc.x - hubClearRadius(SPLIT_DECK);
        expect(d).toContain(`M${px(holeX)} ${SPLIT_DECK.disc.y}a`);
        expect(veils[0]).toHaveAttribute('tabindex', '0');
    });

    it('should leave no dim layer of its own on the turntable', () => {
        const { container } = render(scene(viewOf('booklet')));
        const deck = panesOf(container)[1] as SVGSVGElement;
        expect(part(deck, 'booklet-veil')).toBeNull();
        expect(deck.querySelector('.booklet')).toBeNull();
    });

    it('should place the credits per SPLIT_BOOK', () => {
        const { container } = render(scene(viewOf('booklet')));
        const label = container.querySelector('.booklet-credit-label');
        expect(label?.getAttribute('x')).toBe(String(SPLIT_BOOK.booklet.credits.x));
        expect(label?.getAttribute('y')).toBe(String(SPLIT_BOOK.booklet.credits.y));
    });

    it('should keep the small buttons over the booklet with i lit', () => {
        const { container } = render(scene(viewOf('booklet')));
        const book = panesOf(container)[2] as SVGSVGElement;
        const booklet = part(book, 'booklet') as SVGElement;
        const buttons = part(book, 'small-buttons') as SVGElement;
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(booklet.compareDocumentPosition(buttons) & follows).toBeTruthy();
        expect(infoButton()).toHaveAttribute('aria-pressed', 'true');
        expect(buttons.contains(infoButton())).toBe(true);
    });

    it('should write the white song info at the top with a tappable heart', () => {
        const spy = handlers();
        const { container } = render(scene(viewOf('booklet'), spy));
        const book = panesOf(container)[2] as SVGSVGElement;
        expect(part(book, 'info')).toHaveClass('info--dark');
        expect(part(book, 'info')?.closest('.booklet-info--in')).not.toBeNull();
        expect(part(book, 'version')).toHaveClass('info-version--dark');
        const heart = screen.getByRole('button', { name: '收藏這首歌' });
        expect(book.contains(heart)).toBe(true);
        expect(heart).toHaveAttribute('tabindex', '0');
        fireEvent.click(heart);
        expect(spy.onFavourite).toHaveBeenCalledTimes(1);
        expect(spy.onBooklet).not.toHaveBeenCalled();
    });
});

/* 歌書嘅 focus 同收返（同手機 HomeSceneBooklet 一樣；Tab 兜圈包埋右屏嘅唱片夾，決定 5） */
describe('SplitScene booklet focus and closing', () => {
    it('should focus the booklet and give the focus back to the i button after the veil', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        expect(screen.getByRole('dialog', { name: '歌書：apollo-18 1' })).toHaveFocus();
        fireEvent.click(screen.getByRole('button', { name: '關閉歌書' }));
        expect(part(container, 'booklet')).toBeNull();
        expect(infoButton()).toHaveFocus();
    });

    it('should close on Escape', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(part(container, 'booklet')).toBeNull();
        expect(part(container, 'track-grid')).not.toBeNull();
    });

    it('should close from the dim layer over the turntable too', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        fireEvent.click(part(container, 'booklet-veil') as SVGElement);
        expect(part(container, 'booklet')).toBeNull();
    });

    it('should cycle Tab across both panes, including the spindle', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        const visited = Array.from({ length: 8 }, () => {
            fireEvent.keyDown(document, { key: 'Tab' });
            return document.activeElement as Element;
        });
        expect(visited).toContain(container.querySelector('.spindle'));
        expect(visited).toContain(infoButton());
        expect(visited).toContainEqual(screen.getByRole('button', { name: '收藏這首歌' }));
        visited.forEach((element) => expect(element).toHaveAttribute('tabindex', '0'));
    });

    it('should play the closing transition before the booklet goes', () => {
        stubReducedMotion(false);
        vi.useFakeTimers();
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(part(container, 'booklet')).toHaveClass('booklet--out');
        expect(container.querySelector('.booklet-info--out')).not.toBeNull();
        expect(part(container, 'booklet-veil')?.closest('.booklet')).toHaveClass('booklet--out');
        act(() => vi.runAllTimers());
        expect(part(container, 'booklet')).toBeNull();
    });
});
