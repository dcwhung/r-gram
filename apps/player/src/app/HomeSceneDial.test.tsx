import { fireEvent, render, screen } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { withFavourites } from '../favourites/favouritesAlbum';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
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

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};

/** 收藏咗一首（有 ♥ 碟） */
const withOneFavourite = () =>
    withFavourites(sampleDocument(), [{ trackId: 'room-01', addedAt: 1 }]);

/** 拎住 room（apollo-18 播緊）、字母盤開住 */
const renderChoosing = (document = withOneFavourite()) => {
    const handlers = handlersOf();
    const stage: StageState = { ...INITIAL_STAGE, scene: 'discChange', viewAlbumId: 'room' };
    const view = homeView(document, stage, PLAYING);
    const result = render(
        <HomeScene view={view} handlers={handlers} measure={estimateTextWidth} />,
    );
    return { ...result, handlers };
};

const press = (target: Element) => {
    fireEvent.pointerDown(target, { pointerId: 1 });
    fireEvent.pointerUp(target, { pointerId: 1 });
    fireEvent.click(target);
};

/* CR-012 D132（T-120 A4）：字母盤開住時㩒外面 = 只收字母盤，下面嘅嘢冇反應 */
describe('HomeScene with the letter dial open', () => {
    it('should only close the dial when the mini turntable is pressed', () => {
        const { container, handlers } = renderChoosing();
        press(container.querySelector('[data-part="mini-button"]') as Element);
        expect(handlers.onTurnEnd).toHaveBeenCalledTimes(1);
        expect(handlers.onReturnToLoaded).not.toHaveBeenCalled();
    });

    it('should only close the dial when the clamp is pressed', () => {
        const { container, handlers } = renderChoosing();
        press(container.querySelector('.spindle') as Element);
        expect(handlers.onTurnEnd).toHaveBeenCalledTimes(1);
        expect(handlers.onSpindle).not.toHaveBeenCalled();
    });

    // ♥ 屬於字母盤：照去 Favourites 碟，字母盤留住
    it('should go to the Favourites disc from ♥ and keep the dial open', () => {
        const { handlers } = renderChoosing();
        press(screen.getByRole('button', { name: '前往「我的收藏」' }));
        expect(handlers.onFavourites).toHaveBeenCalledTimes(1);
        expect(handlers.onTurnEnd).not.toHaveBeenCalled();
    });

    // S-317：♥ 有 focus 嗰陣收埋（冇 ♥ 碟）：focus 交畀旋鈕，唔會留喺讀屏睇唔到嘅元素
    it('should hand the focus from a hiding ♥ to the knob', () => {
        const handlers = handlersOf();
        const stage: StageState = { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'room' };
        const sceneOf = (document: ReturnType<typeof sampleDocument>) => (
            <HomeScene
                view={homeView(document, stage, IDLE_PLAYBACK)}
                handlers={handlers}
                measure={estimateTextWidth}
            />
        );
        const { rerender } = render(sceneOf(withOneFavourite()));
        screen.getByRole('button', { name: '前往「我的收藏」' }).focus();
        rerender(sceneOf(sampleDocument()));
        expect(document.activeElement).toBe(screen.getByRole('slider', { name: '選擇唱片' }));
    });

    // CR-013 D141：冇收藏 = 冇 ♥ 掣、碟疊冇 Favourites 碟
    it('should offer no ♥ and no Favourites disc without favourites', () => {
        const { container } = renderChoosing(sampleDocument());
        expect(screen.queryByRole('button', { name: '前往「我的收藏」' })).toBeNull();
        expect(container.querySelector('.fav-heart')).toHaveAttribute('data-shown', 'false');
        expect(container.querySelector('[data-album="favourites"]')).toBeNull();
        expect(
            container.querySelectorAll('[data-part="scale-tick"][data-shown="true"]'),
        ).toHaveLength(2);
    });

    // CR-013 D140：字母盤圈係字母盤嘅一部分：輕㩒冇反應（唔收、唔換碟），下面嘅碟面同壓碟都冇收到
    it('should neither close the dial nor change the disc when the ring is tapped', () => {
        const { container, handlers } = renderChoosing();
        const ring = container.querySelector('[data-part="dial-hit"]');
        expect(ring).not.toBeNull();
        press(ring as Element);
        expect(handlers.onTurnEnd).not.toHaveBeenCalled();
        expect(handlers.onTurn).not.toHaveBeenCalled();
        expect(handlers.onTurnStart).not.toHaveBeenCalled();
        expect(handlers.onSpindle).not.toHaveBeenCalled();
        expect(handlers.onOpenList).not.toHaveBeenCalled();
    });
});
