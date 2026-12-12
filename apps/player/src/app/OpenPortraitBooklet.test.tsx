import { act, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { withFavourites } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitPaneStage, type StageFit } from '../stage/fitStage';
import { DUO_LID, LID_HEIGHT } from '../stage/layouts/duoLid';
import { DUO_OPEN_PORTRAIT, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { OpenPortraitScene } from './OpenPortraitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';
import type { UpdateAction } from './TopGroup';
import type { HomeHandlers } from './Turntable';

const handlers = () => ({
    onSpindle: vi.fn(),
    onBooklet: vi.fn(),
    onMv: vi.fn(),
    onMode: vi.fn(),
    onCloseList: vi.fn(),
    onTurnStart: vi.fn(),
    onTurnEnd: vi.fn(),
    onTurn: vi.fn(),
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

const stageOf = (overlay: StageState['overlay']): StageState => ({
    ...INITIAL_STAGE,
    scene: 'home',
    viewAlbumId: 'apollo-18',
    overlay,
});

const viewOf = (overlay: StageState['overlay']) =>
    homeView(withLyrics(), stageOf(overlay), PLAYING);

/** 設計比例（612 × 876）：冇多出嚟嘅高度 */
const DESIGN_FIT = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);
/** 高啲嘅畫面：摺位對螢幕正中（foldLineY） */
const TALL_FIT = fitPaneStage(612, 960, DUO_OPEN_PORTRAIT_HEIGHT);

const scene = (
    view: ReturnType<typeof viewOf>,
    live: HomeHandlers = handlers(),
    fit: StageFit = DESIGN_FIT,
    update: UpdateAction | null = null,
) => (
    <StageContext.Provider value={fit}>
        <OpenPortraitScene
            view={view}
            handlers={live}
            measure={estimateTextWidth}
            update={update}
        />
    </StageContext.Provider>
);

/** 好似 useHome 咁：i 掣真係改到場景狀態；開揀碟收歌書（stageReducer openDiscChange） */
const Live = ({ spy }: { spy: ReturnType<typeof handlers> }) => {
    const [overlay, setOverlay] = useState<StageState['overlay']>(null);
    const live = {
        ...spy,
        onBooklet: () => setOverlay((now) => (now === 'booklet' ? null : 'booklet')),
        onTurnStart: () => {
            spy.onTurnStart();
            setOverlay(null);
        },
    };
    return scene(viewOf(overlay), live);
};

const part = (within: ParentNode, name: string) =>
    within.querySelector<SVGElement>(`[data-part="${name}"]`);
const lidOf = (container: ParentNode) => part(container, 'lid') as SVGSVGElement;
const infoButton = () => screen.getByRole('button', { name: '歌書：歌詞及創作人員' });
const follows = (a: Node, b: Node) =>
    Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);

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
 * T-167e（設計稿 openPortraitInner() 歌書分支、LID_PANEL、LID_FADE）：唱盤（冇歌單欄、冇左上字）→
 * 一塊連續漸變暗底 → 機蓋（巢狀 <svg>，1080 × 773）：曲詞編監、歌詞、白字歌資訊。冇摺位（S-927：冇 lidLook()）
 */
describe('OpenPortraitScene booklet in the lid', () => {
    // S-944：有新版本等緊：機蓋歌書唔再畫白字版本號（版本掣喺機蓋右上，唔好兩個疊住）
    it.each([
        ['without', null, 1],
        ['with', { onApply: vi.fn() }, 0],
    ])('should draw the white version %s an update waiting accordingly', (_name, update, count) => {
        const { container } = render(scene(viewOf('booklet'), handlers(), DESIGN_FIT, update));
        const booklet = part(container, 'lid-booklet') as SVGElement;
        expect(booklet.querySelectorAll('[data-part="version"]')).toHaveLength(count);
        // 版本掣仲喺機蓋右上（歌書蓋住，㩒唔到；同手機一樣）
        expect(part(container, 'update-button') === null).toBe(update === null);
    });

    it('should open the booklet in a nested lid svg of 1080 × 773 units at the top', () => {
        const { container } = render(scene(viewOf('booklet')));
        const lid = lidOf(container);
        expect(lid.tagName).toBe('svg');
        expect(lid).toHaveAttribute('viewBox', `0 0 1080 ${LID_HEIGHT}`);
        expect(lid).toHaveAttribute('width', '1080');
        expect(lid).toHaveAttribute('height', String(LID_HEIGHT));
        expect(lid).toHaveAttribute('y', '0');
        expect(part(lid, 'booklet')).not.toBeNull();
        expect(container.querySelectorAll('[data-part="booklet"]')).toHaveLength(1);
    });

    it('should draw no lid while the booklet is shut', () => {
        const { container } = render(scene(viewOf(null)));
        expect(lidOf(container)).toBeNull();
        expect(part(container, 'lid-fade')).toBeNull();
    });

    // LID_FADE：頂到機蓋中間 0.8，之後淡走，摺位下面 200 先完全冇；唔接觸控
    it('should darken with one continuous gradient down to 200 below the fold', () => {
        const { container } = render(scene(viewOf('booklet')));
        const fade = part(container, 'lid-fade') as SVGElement;
        expect(fade).toHaveAttribute('pointer-events', 'none');
        expect(fade).toHaveAttribute('aria-hidden', 'true');
        const stops = [...fade.querySelectorAll('stop')].map((stop) => [
            Number(stop.getAttribute('offset')),
            Number(stop.getAttribute('stop-opacity')),
        ]);
        expect(stops).toEqual(DUO_OPEN_PORTRAIT.lidFade.stops);
        const gradient = fade.querySelector('linearGradient');
        expect(gradient).toHaveAttribute('y2', String(LID_HEIGHT + 200));
        expect(container.querySelectorAll('[data-part="lid-fade"]')).toHaveLength(1);
    });

    it('should end the gradient 200 below the moved fold on a taller screen', () => {
        const { container } = render(scene(viewOf('booklet'), handlers(), TALL_FIT));
        const gradient = part(container, 'lid-fade')?.querySelector('linearGradient');
        const y2 = Number(gradient?.getAttribute('y2'));
        expect(y2).toBeGreaterThan(LID_HEIGHT + 200);
        expect(y2).toBeLessThanOrEqual(LID_HEIGHT + 200 + TALL_FIT.extraUnits);
    });

    // 機蓋唔畫自己嘅暗層（PANEL_BARE）：機蓋入面嗰塊「關閉歌書」係透明嘅
    it('should leave the lid veil clear, the gradient does the darkening', () => {
        const { container } = render(scene(viewOf('booklet')));
        const veil = part(lidOf(container), 'booklet-veil');
        expect(veil).toHaveClass('booklet-veil--clear');
        expect(container.querySelectorAll('[data-part="booklet-veil"]')).toHaveLength(1);
    });

    // S-927：設計稿歌書分支冇 lidLook()
    it('should hide the fold while the booklet is open', () => {
        const { container } = render(scene(viewOf('booklet')));
        expect(part(container, 'fold')).toBeNull();
        const shut = render(scene(viewOf(null)));
        expect(part(shut.container, 'fold')).not.toBeNull();
    });

    it('should paint the turntable and its small buttons under the gradient and the lid', () => {
        const { container } = render(scene(viewOf('booklet')));
        const buttons = part(container, 'small-buttons') as SVGElement;
        const fade = part(container, 'lid-fade') as SVGElement;
        expect(follows(buttons, fade)).toBe(true);
        expect(follows(fade, lidOf(container))).toBe(true);
        expect(lidOf(container).contains(buttons)).toBe(false);
    });

    // 設計稿 machine scene：hideInfo、noColumn（機蓋嘅字由機蓋自己畫）
    it('should leave out the top-left info and the track column of the canvas', () => {
        const { container } = render(scene(viewOf('booklet')));
        const infos = [...container.querySelectorAll('[data-part="info"]')];
        expect(infos).toHaveLength(1);
        expect(lidOf(container).contains(infos[0] as Node)).toBe(true);
        expect(part(container, 'booklet-info-ghost')).toBeNull();
        expect(part(container, 'track-grid')).toBeNull();
    });

    it('should write white song info and the version in the lid with a tappable heart', () => {
        const spy = handlers();
        const { container } = render(scene(viewOf('booklet'), spy));
        const lid = lidOf(container);
        expect(part(lid, 'info')).toHaveClass('info--dark');
        expect(part(lid, 'info')?.closest('.lid-info--in')).not.toBeNull();
        expect(part(lid, 'version')).toHaveClass('info-version--dark');
        const heart = screen.getByRole('button', { name: '收藏這首歌' });
        expect(lid.contains(heart)).toBe(true);
        fireEvent.click(heart);
        expect(spy.onFavourite).toHaveBeenCalledTimes(1);
        expect(spy.onBooklet).not.toHaveBeenCalled();
    });

    it('should place the credits on the right and the song info per DUO_LID', () => {
        const { container } = render(scene(viewOf('booklet')));
        const lid = lidOf(container);
        const labels = [...lid.querySelectorAll('.booklet-credit-label')];
        expect(labels.map((label) => label.getAttribute('y'))).toEqual([
            '296',
            '332',
            '368',
            '404',
        ]);
        expect(labels[0]).toHaveAttribute('x', String(DUO_LID.booklet.credits.x));
        const values = [...lid.querySelectorAll('.booklet-credit-value')];
        expect(values.map((value) => value.textContent)).toEqual(['甲', '乙', '丙', '丁']);
    });

    it('should keep the three small buttons working with i lit', () => {
        const spy = handlers();
        render(scene(viewOf('booklet'), spy));
        expect(infoButton()).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(screen.getByRole('button', { name: /^播放模式/ }));
        expect(spy.onMode).toHaveBeenCalledTimes(1);
    });
});

/* 收返、focus（同手機 HomeSceneBooklet、打開・橫 SplitSceneBooklet 一樣） */
describe('OpenPortraitScene lid booklet focus and closing', () => {
    it('should focus the booklet and give the focus back to the i button', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        expect(screen.getByRole('dialog', { name: '歌書：apollo-18 1' })).toHaveFocus();
        fireEvent.click(infoButton());
        expect(lidOf(container)).toBeNull();
        expect(infoButton()).toHaveFocus();
        expect(part(container, 'fold')).not.toBeNull();
    });

    it('should close from the clear lid veil and on Escape', () => {
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        fireEvent.click(screen.getByRole('button', { name: '關閉歌書' }));
        expect(lidOf(container)).toBeNull();
        fireEvent.click(infoButton());
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(lidOf(container)).toBeNull();
    });

    it('should play the phone closing transition before the booklet goes', () => {
        stubReducedMotion(false);
        vi.useFakeTimers();
        const { container } = render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        expect(part(container, 'booklet')).toHaveClass('booklet--in');
        expect(part(container, 'lid-fade')).toHaveClass('lid-fade--in');
        fireEvent.click(infoButton());
        expect(part(container, 'booklet')).toHaveClass('booklet--out');
        expect(part(container, 'lid-fade')).toHaveClass('lid-fade--out');
        expect(part(lidOf(container), 'info')?.closest('.lid-info--out')).not.toBeNull();
        expect(part(container, 'fold')).toBeNull();
        act(() => vi.advanceTimersByTime(240));
        expect(lidOf(container)).toBeNull();
    });

    it('should trap Tab on the stage, reaching the spindle and the lid heart', () => {
        render(<Live spy={handlers()} />);
        fireEvent.click(infoButton());
        const seen = new Set<Element | null>();
        for (let i = 0; i < 20; i += 1) {
            fireEvent.keyDown(document, { key: 'Tab' });
            seen.add(document.activeElement);
        }
        expect(seen.has(screen.getByRole('button', { name: '收藏這首歌' }))).toBe(true);
        expect(seen.has(screen.getByRole('button', { name: '關閉歌書' }))).toBe(true);
        expect(seen.has(infoButton())).toBe(true);
    });
});

/*
 * CUI-0002（Plan T-167e，用戶 2026-12-12）：機蓋歌書開住時旋鈕唔郁（跟手機）：唱盤冇暗層蓋住，
 * 旋鈕自己唔接新嘅 pointer；滑鼠、手指都唔開揀碟，歌書照開住。收咗歌書旋鈕照用得
 */
describe('OpenPortraitScene lid booklet knob', () => {
    const press = (container: ParentNode, pointerType: string) => {
        const knob = container.querySelector('[role="slider"]') as Element;
        fireEvent.pointerDown(knob, { pointerId: 1, pointerType, button: 0 });
        fireEvent.pointerUp(knob, { pointerId: 1, pointerType, button: 0 });
    };

    it.each(['mouse', 'touch'])('should ignore a %s press on the knob', (pointerType) => {
        const spy = handlers();
        const { container } = render(<Live spy={spy} />);
        fireEvent.click(infoButton());
        press(container, pointerType);
        expect(spy.onTurnStart).not.toHaveBeenCalled();
        expect(part(lidOf(container), 'booklet')).not.toBeNull();
    });

    it('should take the knob again once the booklet is closed', () => {
        const spy = handlers();
        const { container } = render(<Live spy={spy} />);
        fireEvent.click(infoButton());
        fireEvent.click(infoButton());
        press(container, 'touch');
        expect(spy.onTurnStart).toHaveBeenCalledTimes(1);
    });
});

/* D203（B-161 用戶揀 A）：Favourites 單曲有簡介：原本嗰隻碟行（396）；歌詞成組落一行，曲詞編監唔落 */
describe('OpenPortraitScene lid booklet D203', () => {
    interface FavouriteSetup {
        /** 有簡介 = 出「原本嗰隻碟」行（D203 落一行）；冇 = 唔落 */
        note?: string | null;
        /** 歌詞檔；null = 冇歌詞（中心位提示） */
        lyrics?: string | null;
        playback?: Partial<PlaybackState>;
    }
    const favouriteView = ({
        note = '簡介佔位：電影主題曲',
        lyrics = '0123456789abcdef.json',
        playback = {},
    }: FavouriteSetup = {}) => {
        const document = withLyrics();
        const first = document.albums[0]?.tracks[0];
        if (first) Object.assign(first, { note, lyrics });
        const favourites = withFavourites(document, [{ trackId: 'apollo-18-01', addedAt: 0 }]);
        return homeView(
            favourites,
            { ...stageOf('booklet'), viewAlbumId: FAVOURITES_ALBUM_ID },
            { ...PLAYING, albumId: FAVOURITES_ALBUM_ID, ...playback },
        );
    };

    it('should keep the credits at 296 with the original-album line shown', () => {
        const view = favouriteView();
        expect(view.origin).toBeTruthy();
        const { container } = render(scene(view));
        const label = lidOf(container).querySelector('.booklet-credit-label');
        expect(label).toHaveAttribute('y', '296');
    });

    // W-173：歌詞成組落 DUO_LID.lyricDrop（中心位提示跟歌詞嘅座標）
    it('should drop the lyrics by lyricDrop with the original-album line shown', () => {
        const noticeY = (view: ReturnType<typeof viewOf>) => {
            const { container, unmount } = render(scene(view));
            const notice = part(lidOf(container), 'lyrics-notice')?.querySelector('text');
            const y = Number(notice?.getAttribute('y'));
            unmount();
            return y;
        };
        const lowered = noticeY(favouriteView({ lyrics: null }));
        const level = noticeY(favouriteView({ lyrics: null, note: null }));
        expect(Number.isFinite(level)).toBe(true);
        expect(DUO_LID.lyricDrop).toBeGreaterThan(0);
        expect(lowered - level).toBeCloseTo(DUO_LID.lyricDrop);
    });

    // W-173：暫停直排唱緊嗰句（對正弧線中心位）都跟住落 lyricDrop
    it('should drop the current line of the paused column by lyricDrop', async () => {
        const lines = Array.from({ length: 40 }, (_, at) => ({
            t: (5 + at * 3) * 1000,
            text: `歌詞佔位第 ${at + 1} 句`,
        }));
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify({ synced: true, lines })))),
        );
        const paused = { status: 'paused', pauseReason: 'user', positionSec: 60 } as const;
        // W-173 交接（T-167g）：App 嘅時鐘經 OpenPortraitScene 交落 HomeScene（直排唱緊嗰句靠佢）
        const nowY = async (note: string | null) => {
            const view = favouriteView({ note, lyrics: 'fedcba9876543210.json', playback: paused });
            const { container, unmount } = render(
                <StageContext.Provider value={DESIGN_FIT}>
                    <OpenPortraitScene
                        view={view}
                        handlers={handlers()}
                        measure={estimateTextWidth}
                        clock={() => paused.positionSec}
                    />
                </StageContext.Provider>,
            );
            await act(async () => {});
            const lid = lidOf(container);
            const now = lid.querySelector('.booklet-paused-text--now');
            const shift = /translate\(0 (-?[\d.]+)\)/.exec(
                part(lid, 'paused-rows')?.getAttribute('transform') ?? '',
            )?.[1];
            const y = Number(now?.getAttribute('y')) + Number(shift);
            unmount();
            return y;
        };
        const lowered = await nowY('簡介佔位：電影主題曲');
        const level = await nowY(null);
        expect(Number.isFinite(level)).toBe(true);
        expect(lowered - level).toBeCloseTo(DUO_LID.lyricDrop);
    });
});
