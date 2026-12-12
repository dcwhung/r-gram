import { act, createEvent, fireEvent, render, screen } from '@testing-library/react';
import { MOTION } from '../config/motion';
import { useState } from 'react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { withFavourites } from '../favourites/favouritesAlbum';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { type HomeView, homeView } from './homeView';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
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

const viewOf = (
    albumId: string,
    cover: string | null = null,
    stageOverrides: Partial<StageState> = {},
    playback: PlaybackState = IDLE_PLAYBACK,
) => {
    const document = sampleDocument();
    document.albums.forEach((album) => {
        album.cover = cover;
    });
    const stage: StageState = {
        ...INITIAL_STAGE,
        scene: 'home',
        viewAlbumId: albumId,
        ...stageOverrides,
    };
    return homeView(document, stage, playback);
};
const CURRENT_COVER = '[data-current="true"] [data-part="cover"]';

const scene = (view: ReturnType<typeof viewOf>) => (
    <HomeScene view={view} handlers={handlers} measure={estimateTextWidth} />
);

/**
 * 動作真係改到畫面嘅場景（S-180）：㩒細唱片機之後換成 `to`（同一次 flushSync 入面 render），
 * 好似 useHome 咁；其餘 handler 照用上面嘅 mock
 */
const Live = ({ from, to }: { from: HomeView; to: HomeView }) => {
    const [view, setView] = useState(from);
    const live = { ...handlers, onReturnToLoaded: () => setView(to) };
    return <HomeScene view={view} handlers={live} measure={estimateTextWidth} />;
};

describe('HomeScene', () => {
    it('should show the cover of the disc when the catalog has one', () => {
        const { container } = render(scene(viewOf('room', 'room.jpg')));
        expect(container.querySelector(`${CURRENT_COVER} image`)).toHaveAttribute(
            'href',
            'https://api.example/catalog/v1/img/room.jpg',
        );
    });

    // CR-023（D197，取代以前嘅「淨係專輯色」）：錄音室專輯冇封面 = 米白圓標 + logo + 碟名
    it('should press the coverless label with the title when there is no cover', () => {
        const { container } = render(scene(viewOf('room')));
        const current = container.querySelector('[data-current="true"] [data-part="disc-art"]');
        expect(current).toHaveAttribute('data-face', 'coverless');
        expect(current?.querySelector('[data-part="brand-label"] circle')).toHaveAttribute(
            'fill',
            '#f4f1ea',
        );
        expect(current?.querySelector('[data-part="brand-word"]')).toHaveTextContent('ROOM');
    });

    // B-033：以專輯 id 做 key，換碟時新封面由 0° 開始（唔會停喺上一隻碟嘅角度）
    it('should mount a new disc when the disc on screen changes', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18')));
        const before = container.querySelector(CURRENT_COVER);
        rerender(scene(viewOf('apollo-18')));
        expect(container.querySelector(CURRENT_COVER)).toBe(before);
        rerender(scene(viewOf('room')));
        expect(container.querySelector(CURRENT_COVER)).not.toBe(before);
    });
});

/* T-036：轉碟（旋鈕、刻度、♥、字母盤、其他碟）；Functional Spec US-003、D52 */
describe('HomeScene choosing a disc', () => {
    afterEach(() => vi.useRealTimers());
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };
    const part = (container: HTMLElement, name: string) =>
        container.querySelector(`[data-part="${name}"]`);

    // CR-013 D141：冇收藏 = 冇 ♥ 格，刻度只有真碟
    it('should show the knob pointing at the disc on screen', () => {
        render(scene(viewOf('room')));
        const knob = screen.getByRole('slider', { name: '選擇唱片' });
        expect(knob).toHaveAttribute('aria-valuenow', '1');
        expect(knob).toHaveAttribute('aria-valuetext', 'ROOM');
        expect(knob).toHaveAttribute('aria-valuemax', '1');
    });

    it('should offer the ♥ button for the Favourites disc once there is a favourite', () => {
        const document = withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);
        const stage: StageState = { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'room' };
        render(scene(homeView(document, stage, IDLE_PLAYBACK)));
        expect(screen.getByRole('slider', { name: '選擇唱片' })).toHaveAttribute(
            'aria-valuemax',
            '2',
        );
        fireEvent.click(screen.getByRole('button', { name: '前往「我的收藏」' }));
        expect(handlers.onFavourites).toHaveBeenCalled();
    });

    // T-164（CR-028；設計稿 swapAlbum）：播緊時㩒 ♥：唱臂、細掣、歌名先淡出，淡完（chromeFadeMs）先換碟
    it('should fade the chrome out before swapping to the Favourites disc while playing', () => {
        vi.useFakeTimers();
        handlers.onFavourites.mockClear();
        const document = withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);
        const stage: StageState = { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18' };
        const { container } = render(scene(homeView(document, stage, PLAYING)));
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'false');
        fireEvent.click(screen.getByRole('button', { name: '前往「我的收藏」' }));
        expect(handlers.onFavourites).not.toHaveBeenCalled();
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'chrome-buttons')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'song-fade')).toHaveAttribute('data-hidden', 'true');
        act(() => vi.advanceTimersByTime(MOTION.scene.chromeFadeMs));
        expect(handlers.onFavourites).toHaveBeenCalledTimes(1);
    });

    // Review W-109（設計稿 swapping 擋住 back、list）：淡出緊時㩒細唱片機、碟面都唔理，免得換碟用錯狀態
    it('should ignore the mini turntable and the disc face while fading for the ♥ swap', () => {
        vi.useFakeTimers();
        [handlers.onFavourites, handlers.onReturnToLoaded, handlers.onOpenList].forEach((handler) =>
            handler.mockClear(),
        );
        const document = withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);
        const stage: StageState = { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'room' };
        const { container } = render(scene(homeView(document, stage, PLAYING)));
        fireEvent.click(screen.getByRole('button', { name: '前往「我的收藏」' }));
        fireEvent.click(screen.getByRole('button', { name: '返回播放中的唱片：apollo-18 1' }));
        const face = part(container, 'disc-face');
        if (face) fireEvent.click(face);
        expect(handlers.onReturnToLoaded).not.toHaveBeenCalled();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.chromeFadeMs));
        expect(handlers.onFavourites).toHaveBeenCalledTimes(1);
    });

    it('should open the letter dial and fade the tonearm and small buttons while choosing', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'discChange' })));
        expect(part(container, 'dial-plate')).toHaveAttribute('data-open', 'true');
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'chrome-buttons')).toHaveAttribute('data-hidden', 'true');
        // 淡出咗嘅細掣 Tab 唔到、讀屏唔讀
        expect(part(container, 'small-buttons')).toHaveAttribute('aria-hidden', 'true');
    });

    it('should keep the tonearm and small buttons at home', () => {
        const { container } = render(scene(viewOf('room')));
        expect(part(container, 'dial-plate')).toHaveAttribute('data-open', 'false');
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'false');
    });

    // 淡出期間唱臂姿勢變就即時到位（淡入返嗰陣已經喺新位）
    it('should move the tonearm without a transition only while it is faded out', () => {
        const choosing = render(scene(viewOf('room', null, { scene: 'discChange' })));
        expect(part(choosing.container, 'arm')).toHaveAttribute('data-instant', 'true');
        choosing.unmount();
        const { container } = render(scene(viewOf('room')));
        expect(part(container, 'arm')).not.toHaveAttribute('data-instant');
    });

    it('should fade out the song part while choosing with a song loaded', () => {
        const view = viewOf('apollo-18', null, { scene: 'discChange' }, PLAYING);
        const { container } = render(scene(view));
        expect(part(container, 'song-fade')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'album-title')).toHaveTextContent('APOLLO-18');
    });

    it('should stop the playing disc from turning while choosing', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        const cover = () => container.querySelector(CURRENT_COVER);
        expect(cover()).toHaveAttribute('data-spinning', 'true');
        rerender(scene(viewOf('apollo-18', null, { scene: 'discChange' }, PLAYING)));
        expect(cover()).toHaveAttribute('data-spinning', 'false');
    });

    // 設計稿 discs()：唱片夾緊接喺而家隻碟後面，之後嘅碟滑入時蓋過佢
    it('should draw the spindle right after the current disc', () => {
        const { container } = render(scene(viewOf('apollo-18', null, { scene: 'discChange' })));
        const current = container.querySelector('[data-part="stack-disc"][data-current="true"]');
        expect(current?.nextElementSibling).toHaveClass('spindle');
        expect(container.querySelector('[data-album="room"]')?.previousElementSibling).toHaveClass(
            'spindle',
        );
    });

    // T-037：暗層、框同歌名喺貼頂組（設計稿 scene()：listLayer() 喺螺絲同唱片機上面、左上資訊下面）；
    // 暗層中間留返唱片夾個窿，唱片夾（play）照㩒得
    it('should lay the arc list over the machine and the screws, under the top-left info', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'list' })));
        const list = part(container, 'arc-list');
        expect(list?.closest('[data-anchor="top"]')).not.toBeNull();
        // T-072：三粒細掣搬咗入貼頂組（要喺歌書上面），仍然喺歌單嘅暗層下面（S-074）
        const buttons = list?.previousElementSibling;
        expect(buttons?.querySelector('[data-part="chrome-buttons"]')).not.toBeNull();
        expect(buttons?.previousElementSibling).toHaveAttribute('data-part', 'screws');
        expect(list?.nextElementSibling?.firstElementChild).toHaveAttribute('data-part', 'info');
        expect(screen.getByRole('button', { name: /^播放(《|$)/ })).toHaveAttribute(
            'tabindex',
            '0',
        );
    });

    it('should turn the top-left info white and show the focused track while the list is open', () => {
        const stage = { scene: 'list' as const, selectedTrackId: 'apollo-18-03' };
        const { container } = render(scene(viewOf('apollo-18', null, stage)));
        expect(part(container, 'info')).toHaveClass('info--dark');
        expect(part(container, 'list-number')).toHaveTextContent('03');
        expect(part(container, 'version')).toHaveClass('info-version--dark');
    });
});

/* T-048：播緊時拎住另一隻碟（Functional Spec FR-043、D52；設計稿第 18 版「播緊時，手上拎住另一隻碟」） */
describe('HomeScene holding another disc', () => {
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };
    const PAUSED: PlaybackState = { ...PLAYING, status: 'paused', pauseReason: 'user' };
    const holding = (playback: PlaybackState = PLAYING) => viewOf('room', null, {}, playback);
    /** 大唱片機嘅唱臂入面（細唱片機都有自己支唱臂） */
    const bigArm = (container: HTMLElement, name: string) =>
        container.querySelector(`[data-part="chrome-arm"] [data-part="${name}"]`);
    const part = (container: HTMLElement, name: string) =>
        container.querySelector(`[data-part="${name}"]`);

    // B-086 ⑤：拎住另一隻碟（鬆咗手）有細掣（歌書、MV 灰色，播放模式照用）；有細唱片機所以冇唱臂
    it('should hide the big platter and tonearm, keep the small buttons and show the mini turntable', () => {
        const { container } = render(scene(holding()));
        expect(part(container, 'platter-fade')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'chrome-buttons')).toHaveAttribute('data-hidden', 'false');
        expect(screen.getByRole('button', { name: '歌書：歌詞及創作人員' })).toHaveAttribute(
            'aria-disabled',
            'true',
        );
        expect(screen.getByRole('button', { name: '觀看 MV' })).toHaveAttribute(
            'aria-disabled',
            'true',
        );
        expect(screen.getByRole('button', { name: '播放模式：順序播放' })).toHaveAttribute(
            'aria-disabled',
            'false',
        );
        expect(part(container, 'mini-turntable')).toHaveAttribute('data-hidden', 'false');
        expect(part(container, 'mini-label')).toHaveTextContent('播放中');
        expect(part(container, 'mini-title')).toHaveTextContent('apollo-18 1');
    });

    it('should go back to the loaded disc when the mini turntable is pressed', () => {
        render(scene(holding()));
        fireEvent.click(screen.getByRole('button', { name: '返回播放中的唱片：apollo-18 1' }));
        expect(handlers.onReturnToLoaded).toHaveBeenCalled();
    });

    // 瀏覽器實測（T-048）：㩒完細唱片機佢就淡出、離開 Tab 次序：focus 交畀唱片夾（同 S-074 一樣），唔好留喺睇唔到嘅掣
    it('should hand the focus to the clamp after the mini turntable is pressed', () => {
        const back = viewOf('apollo-18', null, {}, PLAYING);
        const { container } = render(<Live from={holding()} to={back} />);
        const mini = screen.getByRole('button', { name: '返回播放中的唱片：apollo-18 1' });
        mini.focus();
        fireEvent.keyDown(mini, { key: 'Enter' });
        expect(document.activeElement).toBe(container.querySelector('.spindle'));
    });

    // S-180：動作冇生效（仍然拎住碟）：唱片夾仍然唔係掣（aria-hidden），focus 唔好落去佢度，留喺原位
    it('should leave the focus where it is when the press changes nothing', () => {
        render(scene(holding()));
        const mini = screen.getByRole('button', { name: '返回播放中的唱片：apollo-18 1' });
        mini.focus();
        fireEvent.keyDown(mini, { key: 'Enter' });
        expect(handlers.onReturnToLoaded).toHaveBeenCalled();
        expect(document.activeElement).toBe(mini);
    });

    it('should say paused on the mini turntable while the song is paused', () => {
        const { container } = render(scene(holding(PAUSED)));
        expect(part(container, 'mini-label')).toHaveTextContent('已暫停');
    });

    // B-086 ③：拎住另一隻碟時唱片夾係真嘅 play 掣（㩒 = 隻碟入機播第一首）；B-088 ③：讀屏講埋播邊首
    it('should keep the clamp of the held disc a play button in the Tab order', () => {
        const { container } = render(scene(holding()));
        const spindle = container.querySelector('.spindle');
        expect(spindle).toHaveAttribute('tabindex', '0');
        expect(spindle).not.toHaveAttribute('aria-hidden');
        expect(spindle).toHaveAccessibleName('播放《ROOM》第 1 首：room 1');
    });

    it('should disable the clamp while the dial is open', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'discChange' })));
        expect(container.querySelector('.spindle')).toHaveAttribute('aria-disabled', 'true');
    });

    // QA W-056：鍵盤開字母盤，滑鼠㩒唱片夾：pointerdown 搶 focus → 旋鈕 blur 收字母盤 → click 唔可以播
    it('should not play from a press that began while the dial was open', () => {
        handlers.onSpindle.mockClear();
        const { container, rerender } = render(
            scene(viewOf('room', null, { scene: 'discChange' })),
        );
        const spindle = () => container.querySelector('.spindle') as Element;
        fireEvent.pointerDown(spindle());
        rerender(scene(viewOf('room')));
        fireEvent.pointerUp(spindle());
        fireEvent.click(spindle());
        expect(handlers.onSpindle).not.toHaveBeenCalled();
        fireEvent.pointerDown(spindle());
        fireEvent.click(spindle());
        expect(handlers.onSpindle).toHaveBeenCalledTimes(1);
    });

    // 設計稿第 19 版 scene()：弧線歌單嘅暗層蓋住細唱片機（照畫），開住歌單時㩒唔到、Tab 唔到
    it('should keep the mini turntable under the veil of the arc list of the held disc', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'list' }, PLAYING)));
        const mini = part(container, 'mini-turntable');
        const veil = part(container, 'arc-veil');
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(mini && veil && mini.compareDocumentPosition(veil) & follows).toBeTruthy();
        expect(part(container, 'mini-button')).toHaveAttribute('tabindex', '-1');
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'true');
    });

    it('should keep the platter and hide the mini turntable on the loaded disc', () => {
        const { container } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        expect(part(container, 'platter-fade')).toHaveAttribute('data-hidden', 'false');
        expect(part(container, 'mini-turntable')).toHaveAttribute('data-hidden', 'true');
        expect(container.querySelector('.spindle')).toHaveAttribute('tabindex', '0');
    });

    it('should have no mini turntable when no song is loaded', () => {
        const { container } = render(scene(viewOf('room')));
        expect(part(container, 'mini-turntable')).toBeNull();
        expect(part(container, 'platter-fade')).toHaveAttribute('data-hidden', 'false');
    });

    it('should narrow the album title to the left of the mini turntable', () => {
        const long = (view: ReturnType<typeof viewOf>) =>
            view.album ? { ...view, album: { ...view.album, title: 'WE ARE RUBBERBAND' } } : view;
        const sizeOf = (view: ReturnType<typeof viewOf>) => {
            const { container, unmount } = render(scene(long(view)));
            const size = Number(part(container, 'album-title')?.getAttribute('font-size'));
            unmount();
            return size;
        };
        expect(sizeOf(viewOf('room'))).toBe(88);
        expect(sizeOf(holding())).toBeLessThan(88);
    });

    // FR-040：返去載入嘅碟唔行開場：唱臂即時喺落針位（小燈著），之後淡入
    // T-127（D142）：唱臂等唱片機放大返正中（miniReturnMs）先淡入；期間已經即時到位，唔行開場
    it('should put the tonearm straight on the loaded disc when going back, with no lead-in', () => {
        vi.useFakeTimers();
        const { container, rerender } = render(scene(holding()));
        rerender(scene(viewOf('apollo-18', null, {}, PLAYING)));
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'true');
        expect(part(container, 'arm')).toHaveAttribute('data-instant', 'true');
        act(() => vi.advanceTimersByTime(MOTION.scene.miniReturnMs));
        expect(part(container, 'chrome-arm')).toHaveAttribute('data-hidden', 'false');
        expect(bigArm(container, 'led-glow')).not.toBeNull();
        vi.useRealTimers();
    });

    // T-049 會行呢條路：拎住嘅碟放入唱片機（載入嘅碟變咗）= 由泊位行完整開場
    it('should still run the full lead-in when the held disc becomes the loaded one', () => {
        const { container, rerender } = render(scene(holding()));
        const started: PlaybackState = { ...PLAYING, albumId: 'room', trackId: 'room-01' };
        rerender(scene(viewOf('room', null, {}, started)));
        expect(part(container, 'arm')).not.toHaveAttribute('data-instant');
        expect(bigArm(container, 'led-glow')).toBeNull();
    });

    /* T-049：碟名下面即刻列出拎住嘅碟嘅歌單；碟上面蓋一層半透明嘅舞台底色 */
    it('should list the held disc under its title and lay the scrim over the discs', () => {
        const { container } = render(scene(holding()));
        expect(screen.getByRole('list', { name: 'ROOM 的歌曲' })).toBeInTheDocument();
        expect(part(container, 'held-scrim')).toHaveAttribute('data-hidden', 'false');
    });

    // B-086：開 app 冇歌（未揀歌）都有歌單欄同半透明層
    it('should list the disc on screen under its title when nothing is loaded', () => {
        const { container } = render(scene(viewOf('room')));
        expect(screen.getByRole('list', { name: 'ROOM 的歌曲' })).toBeInTheDocument();
        expect(part(container, 'held-scrim')).toHaveAttribute('data-hidden', 'false');
    });

    it('should have no track column and a hidden scrim on the loaded disc', () => {
        const { container } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        expect(screen.queryByRole('list')).toBeNull();
        expect(part(container, 'held-scrim')).toHaveAttribute('data-hidden', 'true');
    });

    // 設計稿 scene()：碟 → 半透明層（連螺絲再畫一次）→ 字母盤 → 旋鈕；欄喺左上資訊下面、細唱片機上面
    it('should draw the scrim above the discs and below the dial, with the screw above it', () => {
        const { container } = render(scene(holding()));
        const scrim = part(container, 'held-scrim');
        const stack = [...container.querySelectorAll('[data-part="stack-disc"]')].at(-1);
        const plate = part(container, 'dial-plate');
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(stack && scrim && stack.compareDocumentPosition(scrim) & follows).toBeTruthy();
        expect(scrim && plate && scrim.compareDocumentPosition(plate) & follows).toBeTruthy();
        expect(scrim?.querySelector('[data-part="scrim-screws"]')).not.toBeNull();
        const list = part(container, 'held-tracks');
        const info = part(container, 'album-title');
        expect(list && info && list.compareDocumentPosition(info) & follows).toBeTruthy();
    });

    // W-044：設計稿 scene()：細唱片機喺下、歌單欄喺上（兩者感應範圍重疊嗰條屬歌單行，S-173）
    it('should draw the track column above the mini turntable', () => {
        const { container } = render(scene(holding()));
        const mini = part(container, 'mini-turntable');
        const list = part(container, 'held-tracks');
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(mini && list && mini.compareDocumentPosition(list) & follows).toBeTruthy();
    });

    // B-086 ①：歌單欄純睇：㩒一行、Enter 都冇反應，亦唔會㩒到下面嘅碟面
    it('should do nothing when a row of the track column is pressed', () => {
        Object.values(handlers).forEach((handler) => handler.mockClear());
        const { container } = render(scene(holding()));
        const item = screen.getByRole('listitem', { name: '第 1 首：room 1' });
        fireEvent.click(item);
        fireEvent.keyDown(item, { key: 'Enter' });
        const hit = item.querySelector('[data-part="held-hit"]');
        if (hit) fireEvent.click(hit);
        Object.values(handlers).forEach((handler) => expect(handler).not.toHaveBeenCalled());
        expect(container.querySelector('[data-part="held-tracks"] .pressable')).toBeNull();
    });
});

/* T-037：主頁㩒碟面打開弧線歌單（Functional Spec FR-005（第 18 版）、US-004；設計稿「碟面：打開歌單」） */
/* B-086 ④：快擰途中唔顯示歌單欄；停定 settle 毫秒先出 */
describe('HomeScene track column while turning', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should hide the column while turning and show it once the dial rests', () => {
        const turning = (albumId: string) => viewOf(albumId, null, { scene: 'discChange' });
        const { rerender } = render(scene(turning('apollo-18')));
        expect(screen.getByRole('list')).toBeInTheDocument();
        rerender(scene(turning('room')));
        expect(screen.queryByRole('list')).toBeNull();
        act(() => vi.advanceTimersByTime(MOTION.input.columnSettleMs));
        expect(screen.getByRole('list', { name: 'ROOM 的歌曲' })).toBeInTheDocument();
    });
});

/* 設計稿第 19 版 ACTIONS.wheel（review W-055）：打開字母盤，唔係拎住另一隻碟 = 歌單欄重新逐行飄落 */
describe('HomeScene track column when the dial opens', () => {
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };
    const entering = (container: HTMLElement) =>
        container.querySelectorAll('[data-part="held-tracks"] .held-row-in').length;

    it('should replay the entrance of the rows when nothing is loaded', () => {
        const { container, rerender } = render(scene(viewOf('room')));
        expect(screen.getByRole('list', { name: 'ROOM 的歌曲' })).toBeInTheDocument();
        expect(entering(container)).toBe(0);
        rerender(scene(viewOf('room', null, { scene: 'discChange' })));
        expect(entering(container)).toBeGreaterThan(0);
    });

    it('should not replay the entrance while holding another disc', () => {
        const { container, rerender } = render(scene(viewOf('room', null, {}, PLAYING)));
        rerender(scene(viewOf('room', null, { scene: 'discChange' }, PLAYING)));
        expect(screen.getByRole('list', { name: 'ROOM 的歌曲' })).toBeInTheDocument();
        expect(entering(container)).toBe(0);
    });
});

/*
 * D127（設計稿第 21 版 scene() 嘅 st.listOpen）：弧線歌單打開同歌書一樣，由邊度開都係：暗層下面墊一份黑字碟名
 *（淨係碟名部分），白字左上資訊淡入；減少動態效果即時
 */
describe('HomeScene arc list opening', () => {
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };

    it('should cross-fade the album part of the top-left info while the list opens', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        rerender(scene(viewOf('apollo-18', null, { scene: 'list' }, PLAYING)));
        const ghost = container.querySelector('[data-part="list-info-ghost"]');
        expect(ghost).toHaveAttribute('aria-hidden', 'true');
        expect(ghost?.querySelector('[data-part="album-title"]')).not.toBeNull();
        expect(ghost?.querySelector('[data-part="song-fade"]')).toHaveAttribute(
            'data-hidden',
            'true',
        );
        expect(container.querySelector('.list-info-in')).not.toBeNull();
        expect(container.querySelector('[data-part="arc-list"]')).toHaveClass('arc-list--in');
        const veil = container.querySelector('[data-part="arc-veil"]');
        const follows = Node.DOCUMENT_POSITION_FOLLOWING;
        expect(ghost && veil && ghost.compareDocumentPosition(veil) & follows).toBeTruthy();
    });

    it('should open at once when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { container, rerender } = render(scene(viewOf('room')));
        rerender(scene(viewOf('room', null, { scene: 'list' })));
        expect(container.querySelector('[data-part="list-info-ghost"]')).toBeNull();
        expect(container.querySelector('[data-part="arc-list"]')).not.toHaveClass('arc-list--in');
    });
});

/*
 * T-163（CR-028 D216；設計稿第 28 版 closelist）：收弧線歌單係打開嘅倒轉：㩒暗位先行收起動畫（暗層同白字淡出、
 * 歌名沿弧線收返），黑字碟名墊返喺下面；listCloseMs 完先真正收；期間再㩒同播都唔理。減少動態效果即刻收
 */
describe('HomeScene arc list closing', () => {
    const part = (container: HTMLElement, name: string) =>
        container.querySelector(`[data-part="${name}"]`);
    const veil = (container: HTMLElement) => part(container, 'arc-veil') as Element;
    beforeEach(() => {
        vi.useFakeTimers();
        Object.values(handlers).forEach((handler) => handler.mockClear());
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllGlobals();
    });

    it('should play the closing transition before closing the list', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'list' })));
        fireEvent.click(veil(container));
        expect(part(container, 'arc-list')).toHaveClass('arc-list--out');
        expect(container.querySelector('.list-info-out')).not.toBeNull();
        expect(part(container, 'list-info-ghost')).not.toBeNull();
        expect(handlers.onCloseList).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
    });

    it('should ignore a second close and playing while the list closes', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'list' })));
        fireEvent.click(veil(container));
        fireEvent.click(veil(container));
        fireEvent.keyDown(screen.getByRole('listbox'), { key: 'Enter' });
        expect(handlers.onPlayListTrack).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
    });

    // Review W-108：收緊期間㩒唱片夾（▶）都唔播；收完先播得
    it('should ignore the spindle while the list closes', () => {
        const { container } = render(scene(viewOf('room', null, { scene: 'list' })));
        const spindle = () => container.querySelector('.spindle') as Element;
        fireEvent.click(veil(container));
        fireEvent.pointerDown(spindle());
        fireEvent.click(spindle());
        expect(handlers.onSpindle).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        fireEvent.pointerDown(spindle());
        fireEvent.click(spindle());
        expect(handlers.onSpindle).toHaveBeenCalledTimes(1);
    });

    it('should close at once when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { container } = render(scene(viewOf('room', null, { scene: 'list' })));
        fireEvent.click(veil(container));
        expect(handlers.onCloseList).toHaveBeenCalledTimes(1);
        expect(part(container, 'arc-list')).not.toHaveClass('arc-list--out');
    });
});

/* D127（設計稿第 21 版 openList()）：㩒碟面：有歌單欄就先收起（columnCollapseMs），收埋先開；冇歌單欄即刻開 */
describe('HomeScene tapping the disc face', () => {
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };
    const tapFace = (container: HTMLElement) => {
        const face = container.querySelector('[data-part="disc-face"]');
        if (face) fireEvent.click(face);
    };
    beforeEach(() => {
        vi.useFakeTimers();
        handlers.onOpenList.mockClear();
    });
    afterEach(() => vi.useRealTimers());

    it('should fold the track column away before opening the list', () => {
        const { container } = render(scene(viewOf('room')));
        tapFace(container);
        expect(container.querySelector('.held-collapse')).not.toBeNull();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
        tapFace(container);
        act(() => vi.advanceTimersByTime(MOTION.scene.columnCollapseMs));
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(container.querySelector('.held-collapse')).toBeNull();
    });

    // W-077（設計稿第 21 版 template.html:2136 `showsColumn && !panelCollapse`）：碟上面嘅淺色層同歌單欄一齊淡走
    it('should fade the light scrim over the disc out together with the collapsing column', () => {
        const { container } = render(scene(viewOf('room')));
        const scrim = () => container.querySelector('[data-part="held-scrim"]');
        expect(scrim()).toHaveAttribute('data-hidden', 'false');
        tapFace(container);
        expect(scrim()).toHaveAttribute('data-hidden', 'true');
    });

    it('should open the list at once on the disc that is playing (no column)', () => {
        const { container } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        tapFace(container);
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
    });

    it('should open the list at once when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { container } = render(scene(viewOf('room')));
        tapFace(container);
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        expect(container.querySelector('.held-collapse')).toBeNull();
    });
});

describe('HomeScene disc face', () => {
    // Review S-757：測試入面轉咗假計時，失敗都要還原
    afterEach(() => vi.useRealTimers());
    const PLAYING: PlaybackState = {
        ...IDLE_PLAYBACK,
        status: 'playing',
        albumId: 'apollo-18',
        trackId: 'apollo-18-01',
    };
    const part = (container: HTMLElement, name: string) =>
        container.querySelector<SVGElement>(`[data-part="${name}"]`);

    it('should open the list from the face of the loaded disc, in the Tab order', () => {
        handlers.onOpenList.mockClear();
        const { container } = render(scene(viewOf('apollo-18', null, {}, PLAYING)));
        const disc = part(container, 'disc-face');
        expect(disc).toHaveAttribute('tabindex', '0');
        expect(disc).toHaveAccessibleName('開啟歌單');
        if (disc) fireEvent.click(disc);
        expect(handlers.onOpenList).toHaveBeenCalledTimes(1);
        // 唱片夾喺碟面上面：碟面嘅感應範圍中間留返唱片夾嘅位
        expect(disc?.previousElementSibling).toHaveClass('spindle');
        expect(disc).toHaveAttribute('fill-rule', 'evenodd');
    });

    // B-086 ③：唱片夾一定係 play，開弧線歌單一律經碟面：冇歌載入時碟面都入 Tab 次序
    it('should keep the face a button when nothing is loaded', () => {
        const { container } = render(scene(viewOf('apollo-18')));
        const disc = part(container, 'disc-face');
        expect(disc).toHaveAttribute('tabindex', '0');
        expect(disc).not.toHaveAttribute('aria-hidden');
        expect(container.querySelector('.spindle')).toHaveAccessibleName(
            '播放《APOLLO-18》第 1 首：apollo-18 1',
        );
    });

    // B-086 ②：拎住另一隻碟都可以㩒碟面開弧線歌單；字母盤開住就冇碟面
    it('should have a disc face while another disc is held, but not while the dial is open', () => {
        const held = render(scene(viewOf('room', null, {}, PLAYING)));
        expect(part(held.container, 'disc-face')).not.toBeNull();
        held.unmount();
        const turning = render(scene(viewOf('room', null, { scene: 'discChange' }, PLAYING)));
        expect(part(turning.container, 'disc-face')).toBeNull();
    });

    it('should hand the focus back to the disc face when the list it opened closes', () => {
        vi.useFakeTimers();
        const home = viewOf('apollo-18', null, {}, PLAYING);
        const list = viewOf('apollo-18', null, { scene: 'list' }, PLAYING);
        const Toggle = () => {
            const [view, setView] = useState(home);
            const live = {
                ...handlers,
                onOpenList: () => setView(list),
                onCloseList: () => setView(home),
            };
            return <HomeScene view={view} handlers={live} measure={estimateTextWidth} />;
        };
        const { container } = render(<Toggle />);
        const disc = part(container, 'disc-face');
        if (disc) fireEvent.click(disc);
        expect(screen.getByRole('listbox')).toHaveFocus();
        fireEvent.keyDown(document.body, { key: 'Escape' });
        // T-163：收起過場（listCloseMs）完先真正收，focus 先交返碟面
        act(() => vi.advanceTimersByTime(MOTION.scene.listCloseMs));
        expect(part(container, 'disc-face')).toHaveFocus();
    });
});

/* T-060：電視開住時唱片機喺電視同模糊層後面：成層唔入 Tab 次序、㩒唔到（同 D95 暗層規則一樣） */
describe('HomeScene with the MV TV', () => {
    const tv = {
        phase: 'open' as const,
        title: 'apollo-18 1',
        accent: '#c8442b',
        glow: '#ff8a6a',
        active: 'play' as const,
        progress: 0,
        timeText: '0:00',
        failed: false,
        video: document.createElement('video'),
        volume: 1,
        muted: false,
        volumeSupported: true,
        positionSec: 0,
        durationSec: null,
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

    it('should draw the TV over a turntable that cannot be reached', () => {
        const view = viewOf('apollo-18', null, { overlay: 'mv' });
        const { container } = render(
            <HomeScene
                view={view}
                handlers={handlers}
                measure={estimateTextWidth}
                tv={tv}
                tvHandlers={tvHandlers}
            />,
        );
        expect(container.querySelector('[data-part="home-layer"]')).toHaveAttribute('inert');
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
    });

    it('should leave the turntable reachable without the TV', () => {
        const { container } = render(scene(viewOf('apollo-18')));
        expect(container.querySelector('[data-part="home-layer"]')).not.toHaveAttribute('inert');
        expect(screen.queryByRole('group', { name: 'MV 電視' })).toBeNull();
    });
});

/*
 * T-118（用戶 2026-12-02：「㩒實向右下轉會出現一刻中心軸 overlap 下一隻碟」）：新嘅碟滑去轉盤嘅時候，所有碟都喺
 * 轉盤同唱片壓碟上面。壓碟喺轉盤層（全部碟下面）畫一份淨係睇嘅；真嗰個（㩒得、有 focus）留喺原位但收埋，
 * 唔會重新 mount，focus 唔會冇咗。碟停定（transitionend，S-299）就返原狀（壓碟喺而家隻碟上面）。
 * T-119（D125）：字母盤開住時壓碟淡出，淡出完先放落所有碟下面；收起即刻返上碟面再淡入
 */
describe('HomeScene record weight while the discs slide', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    const { chromeFadeMs, discChangeMs, discLandSlackMs } = MOTION.scene;
    const LAND_FALLBACK_MS = Math.max(discChangeMs, chromeFadeMs) + discLandSlackMs;
    const turning = (albumId: string) => viewOf(albumId, null, { scene: 'discChange' });
    const under = (container: HTMLElement) =>
        container.querySelector('[data-part="spindle-under"]');
    const realWeight = (container: HTMLElement) => container.querySelector('.spindle');
    const currentDisc = (container: HTMLElement) =>
        container.querySelector('[data-part="stack-disc"][data-current="true"]') as Element;
    const precedes = (first: Element | null, second: Element | null) =>
        Boolean(
            first &&
            second &&
            first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
    const underEveryDisc = (container: HTMLElement) => {
        const copy = under(container);
        const discs = [...container.querySelectorAll('[data-part="stack-disc"]')];
        return (
            precedes(container.querySelector('[data-part="platter-fade"]'), copy) &&
            discs.every((disc) => precedes(copy, disc))
        );
    };
    const land = (container: HTMLElement) => {
        const event = createEvent.transitionEnd(currentDisc(container));
        Object.defineProperty(event, 'propertyName', { value: 'transform' });
        act(() => {
            fireEvent(currentDisc(container), event);
        });
    };

    it('should fade the weight out on the disc as the dial opens, then put it under every disc', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18')));
        rerender(scene(turning('apollo-18')));
        expect(realWeight(container)).toHaveAttribute('data-faded', 'true');
        expect(realWeight(container)).not.toHaveAttribute('data-concealed');
        expect(under(container)).toBeNull();
        act(() => vi.advanceTimersByTime(chromeFadeMs));
        expect(under(container)).toHaveAttribute('data-faded', 'true');
        expect(under(container)).toHaveAttribute('aria-hidden', 'true');
        expect(under(container)).toHaveAttribute('pointer-events', 'none');
        expect(underEveryDisc(container)).toBe(true);
        expect(realWeight(container)).toHaveAttribute('data-concealed', 'true');
        // 碟冇郁：focus 框照畫
        expect(realWeight(container)).not.toHaveAttribute('data-sliding');
    });

    it('should bring the weight back on the disc at once and fade it in when the dial closes', () => {
        const { container, rerender } = render(scene(turning('apollo-18')));
        act(() => vi.advanceTimersByTime(chromeFadeMs));
        rerender(scene(viewOf('apollo-18')));
        expect(under(container)).toBeNull();
        expect(realWeight(container)).not.toHaveAttribute('data-concealed');
        expect(realWeight(container)).not.toHaveAttribute('data-faded');
        expect(currentDisc(container).nextElementSibling).toBe(realWeight(container));
    });

    it('should keep the weight under every disc until the new disc lands on the platter', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18')));
        rerender(scene(viewOf('room')));
        expect(underEveryDisc(container)).toBe(true);
        expect(realWeight(container)).toHaveAttribute('data-concealed', 'true');
        expect(realWeight(container)).toHaveAttribute('data-sliding', 'true');
        // S-299：過咗滑動時間都要等碟真係停定
        act(() => vi.advanceTimersByTime(discChangeMs));
        expect(under(container)).not.toBeNull();
        land(container);
        expect(under(container)).toBeNull();
        expect(realWeight(container)).not.toHaveAttribute('data-concealed');
        expect(realWeight(container)).not.toHaveAttribute('data-sliding');
        expect(currentDisc(container).nextElementSibling).toBe(realWeight(container));
    });

    it('should keep the same weight element (and its focus) until the discs have landed', () => {
        const { container, rerender } = render(scene(viewOf('apollo-18')));
        rerender(scene(viewOf('room')));
        const weight = realWeight(container) as SVGGElement;
        act(() => weight.focus());
        act(() => vi.advanceTimersByTime(LAND_FALLBACK_MS));
        expect(under(container)).toBeNull();
        expect(realWeight(container)).toBe(weight);
        expect(document.activeElement).toBe(weight);
    });

    it('should fade and sink the weight at once, with no slide, when motion is reduced', () => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        const { container, rerender } = render(scene(viewOf('apollo-18')));
        rerender(scene(viewOf('room')));
        expect(under(container)).toBeNull();
        expect(realWeight(container)).not.toHaveAttribute('data-concealed');
        rerender(scene(turning('room')));
        expect(underEveryDisc(container)).toBe(true);
        expect(realWeight(container)).toHaveAttribute('data-faded', 'true');
    });
});
