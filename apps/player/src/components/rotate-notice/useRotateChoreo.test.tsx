import { act, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { MOTION } from '../../config/motion';
import { DISC_STYLE } from '../disc/discStyle';
import type { RotateView } from './rotateView';
import { useRotateChoreo } from './useRotateChoreo';

const view = (key: string, overrides: Partial<RotateView> = {}): RotateView => ({
    key,
    state: 'playing',
    statusKey: 'miniTurntable.playing',
    albumTitle: 'A',
    year: 2004,
    title: key,
    trackNo: 1,
    elapsedText: '0:01 / 3:00',
    progress: 0.1,
    armPose: 'playing',
    spinning: true,
    accent: '#000',
    glow: '#fff',
    coverUrl: null,
    thumbUrl: null,
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
    face: 'cover',
    cover: {
        accent: '#2f8f57',
        coverUrl: null,
        thumbUrl: null,
        discStyle: DISC_STYLE.VINYL_LABEL,
        identity: null,
    },
    ...overrides,
});

const { needleDropMs, tonearmMs, discChangeMs, rotateSlotFrameMs } = MOTION.scene;
const FULL_CHANGE_MS = needleDropMs + tonearmMs + discChangeMs + rotateSlotFrameMs + discChangeMs;
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('useRotateChoreo', () => {
    it('should rest with the disc away and the arm parked when nothing is loaded', () => {
        const { result } = renderHook(() => useRotateChoreo(null));
        expect(result.current).toMatchObject({ view: null, pose: 'parked', slot: 'left' });
    });

    it('should bring a first song in from the right, then drop the needle', async () => {
        const { result } = renderHook(() => useRotateChoreo(view('a')));
        await advance(0);
        expect(result.current.slot).toBe('right');
        await advance(rotateSlotFrameMs + discChangeMs);
        expect(result.current).toMatchObject({ slot: 'centre', pose: 'playing', textOut: false });
        expect(result.current.view?.key).toBe('a');
    });

    it('should keep showing the old song until the old disc has slid out', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('b') });
        await advance(needleDropMs + 1);
        expect(result.current).toMatchObject({ pose: 'parked', textOut: true });
        expect(result.current.view?.key).toBe('a');
        await advance(FULL_CHANGE_MS);
        expect(result.current.view?.key).toBe('b');
        expect(result.current).toMatchObject({ slot: 'centre', pose: 'playing', textOut: false });
    });

    it('should follow time and state of the same song without replaying the change', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('a', { progress: 0.5, elapsedText: '1:30 / 3:00' }) });
        expect(result.current.view?.progress).toBe(0.5);
        expect(result.current.slot).toBe('centre');
    });

    it('should lift or park the arm in place when the same song pauses or ends', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('a', { state: 'paused', armPose: 'lifted' }) });
        expect(result.current.pose).toBe('lifted');
    });

    it('should slide the disc out and park the arm when the song is unloaded', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') as RotateView | null },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: null });
        await advance(FULL_CHANGE_MS);
        expect(result.current).toMatchObject({ slot: 'left', pose: 'parked' });
    });

    // C-004：轉歌途中轉返原本嗰首，編排要回位，唔可以卡死（碟隱形、字淡出）
    it('should settle back on the same song when the target returns to it mid-change', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('b') });
        await advance(needleDropMs + tonearmMs + 1);
        rerender({ v: view('a') });
        await advance(FULL_CHANGE_MS * 2);
        expect(result.current.view?.key).toBe('a');
        expect(result.current).toMatchObject({ slot: 'centre', pose: 'playing', textOut: false });
    });

    it('should end on the newest song when the target changes again before the old disc is gone', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('b') });
        await advance(needleDropMs + 1);
        rerender({ v: view('c') });
        await advance(FULL_CHANGE_MS * 2);
        expect(result.current.view?.key).toBe('c');
        expect(result.current).toMatchObject({ slot: 'centre', textOut: false });
    });

    it('should end empty when the song is unloaded in the middle of a change', async () => {
        const { result, rerender } = renderHook(({ v }) => useRotateChoreo(v), {
            initialProps: { v: view('a') as RotateView | null },
        });
        await advance(FULL_CHANGE_MS);
        rerender({ v: view('b') });
        await advance(needleDropMs + tonearmMs + discChangeMs + 1);
        rerender({ v: null });
        await advance(FULL_CHANGE_MS * 2);
        expect(result.current).toMatchObject({ view: null, slot: 'left', pose: 'parked' });
    });

    it('should behave the same under StrictMode double mounting', async () => {
        const { result } = renderHook(() => useRotateChoreo(view('a')), { wrapper: StrictMode });
        await advance(FULL_CHANGE_MS);
        expect(result.current.view?.key).toBe('a');
        expect(result.current).toMatchObject({ slot: 'centre', pose: 'playing', textOut: false });
    });
});
