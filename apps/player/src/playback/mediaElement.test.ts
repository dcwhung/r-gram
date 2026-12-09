import {
    createEmitter,
    createInternalPause,
    durationOf,
    errorReasonOf,
    listenTo,
    playGuarded,
} from './mediaElement';
import { asAudio, FakeAudioElement } from './testing/fakeAudioElement';

/** 等 promise 嘅 then／catch 行完 */
const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

const MEDIA_ERR = { aborted: 1, network: 2, decode: 3, unsupported: 4 } as const;
const UNKNOWN_CODE = 99;
const DURATION_SEC = 200;

describe('createEmitter', () => {
    it('should deliver events to every subscriber in subscription order', () => {
        const emitter = createEmitter<number>();
        const seen: string[] = [];
        emitter.subscribe((value) => seen.push(`a${value}`));
        emitter.subscribe((value) => seen.push(`b${value}`));
        emitter.emit(1);
        expect(seen).toEqual(['a1', 'b1']);
    });

    it('should stop delivering when unsubscribed', () => {
        const emitter = createEmitter<number>();
        const seen: number[] = [];
        const unsubscribe = emitter.subscribe((value) => seen.push(value));
        emitter.emit(1);
        unsubscribe();
        emitter.emit(2);
        expect(seen).toEqual([1]);
    });
});

describe('errorReasonOf', () => {
    it('should ignore aborted loads', () => {
        expect(errorReasonOf(MEDIA_ERR.aborted)).toBeNull();
    });

    it('should map network, decode and unsupported codes', () => {
        expect(errorReasonOf(MEDIA_ERR.network)).toBe('network');
        expect(errorReasonOf(MEDIA_ERR.decode)).toBe('decode');
        expect(errorReasonOf(MEDIA_ERR.unsupported)).toBe('unsupported');
    });

    it('should treat unknown codes as unsupported', () => {
        expect(errorReasonOf(UNKNOWN_CODE)).toBe('unsupported');
    });
});

describe('playGuarded', () => {
    it('should call onBlocked when play() is refused in the same generation', async () => {
        const element = new FakeAudioElement();
        element.playMode = 'blocked';
        const onBlocked = vi.fn();
        playGuarded(asAudio(element), () => 0, onBlocked);
        await flush();
        expect(element.plays).toHaveLength(1);
        expect(onBlocked).toHaveBeenCalledTimes(1);
    });

    it('should ignore a refusal after the generation moved on', async () => {
        const element = new FakeAudioElement();
        element.playMode = 'blocked';
        let generation = 0;
        const onBlocked = vi.fn();
        playGuarded(asAudio(element), () => generation, onBlocked);
        generation += 1;
        await flush();
        expect(onBlocked).not.toHaveBeenCalled();
    });

    it('should ignore rejections other than NotAllowedError', async () => {
        const element = new FakeAudioElement();
        const abort = Object.assign(new Error('AbortError'), { name: 'AbortError' });
        vi.spyOn(element, 'play').mockReturnValue(Promise.reject(abort));
        const onBlocked = vi.fn();
        playGuarded(asAudio(element), () => 0, onBlocked);
        await flush();
        expect(onBlocked).not.toHaveBeenCalled();
    });

    it('should cope with play() returning nothing (old browsers)', () => {
        const element = new FakeAudioElement();
        vi.spyOn(element, 'play').mockReturnValue(undefined as unknown as Promise<void>);
        expect(() => playGuarded(asAudio(element), () => 0, vi.fn())).not.toThrow();
    });
});

describe('createInternalPause', () => {
    it('should swallow the pause event it caused while playing', () => {
        const element = new FakeAudioElement();
        element.paused = false;
        const internalPause = createInternalPause();
        internalPause.pause(asAudio(element));
        expect(element.paused).toBe(true);
        expect(internalPause.consume()).toBe(true);
        expect(internalPause.consume()).toBe(false);
    });

    it('should not swallow anything when the element was already paused', () => {
        const element = new FakeAudioElement();
        const internalPause = createInternalPause();
        internalPause.pause(asAudio(element));
        expect(internalPause.consume()).toBe(false);
    });
});

describe('listenTo', () => {
    it('should attach each handler to its event type', () => {
        const element = new FakeAudioElement();
        const onPlaying = vi.fn();
        const onEnded = vi.fn();
        listenTo(asAudio(element), { playing: onPlaying, ended: onEnded });
        element.fire('playing');
        expect(onPlaying).toHaveBeenCalledTimes(1);
        expect(onEnded).not.toHaveBeenCalled();
    });
});

describe('durationOf', () => {
    it('should return null until a finite positive duration is known', () => {
        const element = new FakeAudioElement();
        expect(durationOf(asAudio(element))).toBeNull();
        element.duration = Number.POSITIVE_INFINITY;
        expect(durationOf(asAudio(element))).toBeNull();
        element.duration = 0;
        expect(durationOf(asAudio(element))).toBeNull();
        element.duration = DURATION_SEC;
        expect(durationOf(asAudio(element))).toBe(DURATION_SEC);
    });
});
