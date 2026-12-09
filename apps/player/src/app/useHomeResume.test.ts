import { type CatalogDocument, FAVOURITES_ALBUM_ID } from '@r-gram/catalog';
import { act, renderHook } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { RESUME_STORAGE_KEY } from '../config/storageKeys';
import { createFavouritesStore } from '../favourites/store';
import { createAudioEngine } from '../playback/audioEngine';
import { createPlaybackController } from '../playback/playbackController';
import type { ResumeRecord } from '../playback/resume';
import { asAudio, FakeAudioElement } from '../playback/testing/fakeAudioElement';
import { memoryResumeStorage } from '../playback/testing/memoryResumeStorage';
import { testMv } from '../mv/testing/testMv';
import { useHome } from './useHome';

const record = (albumId: string, trackId: string): ResumeRecord => ({
    albumId,
    trackId,
    positionSec: 75,
    durationSec: 150,
    source: albumId === FAVOURITES_ALBUM_ID ? 'favourites' : 'album',
});

/** 重開 app：catalog 遲過 Preload 先到，Preload 完先叫 finishPreload（同 useBoot 一樣） */
const reopen = (saved: ResumeRecord | null, favouriteIds: readonly string[] = []) => {
    const element = new FakeAudioElement();
    const storage = memoryResumeStorage(
        saved ? { [RESUME_STORAGE_KEY]: JSON.stringify(saved) } : {},
    );
    const controller = createPlaybackController({
        engine: createAudioEngine(asAudio(element), { isHidden: () => false, onVisible: () => {} }),
        random: () => 0,
        reduceMotion: () => true,
        isHidden: () => false,
        storage,
        session: null,
    });
    const favourites = createFavouritesStore({ storage: memoryResumeStorage(), now: () => 1 });
    favouriteIds.forEach((trackId) => favourites.add(trackId));
    const { result, rerender } = renderHook(
        ({ catalog }) => useHome(catalog, controller, testMv(), undefined, favourites),
        { initialProps: { catalog: null as CatalogDocument | null } },
    );
    rerender({ catalog: sampleDocument() });
    act(() => result.current.finishPreload());
    return { element, storage, result };
};

/* Functional Spec D12、D36 ①（T-062）：回到上次嘅碟同歌、位置，唔自動播，唱臂喺泊位 */
describe('useHome resume on reopen', () => {
    it('should show the saved disc and track, parked and silent, at the saved time', () => {
        const { element, result } = reopen(record('apollo-18', 'apollo-18-03'));
        const { stage, view, playback } = result.current;
        expect(stage).toMatchObject({ scene: 'home', viewAlbumId: 'apollo-18' });
        expect(view?.track?.id).toBe('apollo-18-03');
        expect(view?.armPose).toBe('parked');
        expect(view?.spindle).toBe('paused');
        expect(view?.timeText).toBe('1:15 / 2:30');
        // W-085（T-135）：歌書嘅歌詞時鐘同時間一樣係記低嘅位置
        expect(result.current.clock()).toBe(75);
        expect(view?.progress).toBe(0.5);
        expect(view?.trackColumn).toBeNull();
        expect(playback).toMatchObject({ status: 'paused', pauseReason: 'restore' });
        expect(element.plays).toHaveLength(0);
    });

    it('should play the saved track from the saved position on the first tap', () => {
        const { element, result } = reopen(record('apollo-18', 'apollo-18-03'));
        act(() => result.current.handlers?.onSpindle());
        expect(element.plays.at(-1)?.src).toBe('https://media.example/apollo-18/03.m4a');
        expect(element.currentTime).toBe(75);
        expect(result.current.playback).toMatchObject({ status: 'playing' });
    });

    it('should open the first disc when nothing was saved', () => {
        const { result } = reopen(null);
        expect(result.current.stage.viewAlbumId).toBe('apollo-18');
        expect(result.current.playback.status).toBe('idle');
    });

    it('should open the first disc silently when the saved disc is gone', () => {
        const { result } = reopen(record('gone', 'gone-01'));
        expect(result.current.stage.viewAlbumId).toBe('apollo-18');
        expect(result.current.playback.status).toBe('idle');
    });

    it('should open the saved disc with no track chosen when the track is gone', () => {
        const { result } = reopen(record('room', 'room-09'));
        expect(result.current.stage.viewAlbumId).toBe('room');
        expect(result.current.playback.status).toBe('idle');
        expect(result.current.view?.trackColumn).not.toBeNull();
    });

    it('should go back to the Favourites disc and let ♥ return to the track disc (B-034)', () => {
        const { result } = reopen(record(FAVOURITES_ALBUM_ID, 'room-01'), ['room-01']);
        expect(result.current.stage.viewAlbumId).toBe(FAVOURITES_ALBUM_ID);
        expect(result.current.view?.track?.id).toBe('room-01');
        act(() => result.current.handlers?.onFavourites());
        expect(result.current.stage.viewAlbumId).toBe('room');
    });

    it('should open the first disc when the Favourites disc is empty', () => {
        const { result } = reopen(record(FAVOURITES_ALBUM_ID, 'room-01'));
        expect(result.current.stage.viewAlbumId).toBe('apollo-18');
        expect(result.current.playback.status).toBe('idle');
        // CR-013 D141：冇收藏 = 冇 ♥ 碟
        expect(result.current.view?.dial.hasHeart).toBe(false);
    });
});
