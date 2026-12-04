import { PREVIOUS_RESTART_S } from '../config/limits';
import type { PlayMode } from './playModes';
import { createQueue, nextTrack, withPlayed } from './queue';
import { skipTarget } from './skipTarget';

/** 播得嘅歌（冇音檔嘅歌唔喺隊列：叫嘅一方已經拎走，D11） */
const IDS = ['t1', 't2', 't3', 't4'];
const queueOf = (mode: PlayMode, current = 't1', random = () => 0) =>
    createQueue(IDS, mode, current, random);
const track = (trackId: string) => ({ kind: 'track', trackId });
const RESTART = { kind: 'restart' };
/** 播咗未夠 3 秒 */
const EARLY = 1;

/* T-140（CR-018 D162–D166；設計稿第 24 版 skipTarget()） */
describe('skipTarget next (step 1)', () => {
    it.each<[PlayMode, string, string]>([
        ['order', 't1', 't2'],
        ['order', 't3', 't4'],
        ['all', 't2', 't3'],
        ['one', 't1', 't2'],
    ])('should go to the next track in %s mode from %s', (mode, from, to) => {
        expect(skipTarget(queueOf(mode, from), from, 1, EARLY, () => 0)?.target).toEqual(track(to));
    });

    // D164：順序、重覆一首嘅最後一首冇下一首 = 無反應（鎖屏 next() 照舊兜去第一首）
    it.each<PlayMode>(['order', 'one'])(
        'should have no target after the last track in %s mode',
        (mode) => {
            expect(skipTarget(queueOf(mode, 't4'), 't4', 1, EARLY, () => 0)).toBeNull();
        },
    );

    it('should wrap to the first track after the last in repeat-all mode', () => {
        expect(skipTarget(queueOf('all', 't4'), 't4', 1, EARLY, () => 0)?.target).toEqual(
            track('t1'),
        );
    });

    it('should go to the next track of the shuffled round', () => {
        const queue = queueOf('shuffle', 't2');
        const expected = queue.order[1];
        expect(skipTarget(queue, 't2', 1, EARLY, () => 0)?.target).toEqual(track(expected ?? ''));
    });

    // 今輪完咗 = 新一輪第一首：新一輪嘅隊列連目標一齊回（skip 用同一個，預覽同實際一樣）
    it('should start a new shuffled round after the last of this round and return it', () => {
        const queue = queueOf('shuffle', 't2');
        const last = queue.order.at(-1) ?? '';
        const plan = skipTarget(queue, last, 1, EARLY, () => 0.5);
        const expected = nextTrack(queue, last, 'skip', () => 0.5);
        expect(plan?.target).toEqual(track(expected.trackId ?? ''));
        expect(plan?.queue.order).toEqual(expected.queue.order);
        expect(plan?.queue).not.toBe(queue);
    });

    it('should keep the queue as it is for an ordinary next track', () => {
        const queue = queueOf('order');
        expect(skipTarget(queue, 't1', 1, EARLY, () => 0)?.queue).toBe(queue);
    });
});

describe('skipTarget previous (step −1)', () => {
    it('should go to the previous track within the first 3 seconds', () => {
        expect(skipTarget(queueOf('order', 't3'), 't3', -1, EARLY, () => 0)?.target).toEqual(
            track('t2'),
        );
    });

    // D110：3.0 = 上一首；3.01 = 重頭播起
    it('should restart the track once more than PREVIOUS_RESTART_S has played', () => {
        const queue = queueOf('order', 't3');
        expect(skipTarget(queue, 't3', -1, PREVIOUS_RESTART_S, () => 0)?.target).toEqual(
            track('t2'),
        );
        expect(skipTarget(queue, 't3', -1, PREVIOUS_RESTART_S + 0.01, () => 0)?.target).toEqual(
            RESTART,
        );
    });

    // T-141：隨機冇歷史 = 無反應（見下面 shuffle history）；順序照 D110 重頭播起
    it.each<PlayMode>(['order'])(
        'should restart the first track in %s mode (no previous track)',
        (mode) => {
            const queue = queueOf(mode, 't1');
            const first = queue.order[0] ?? '';
            expect(skipTarget(queue, first, -1, EARLY, () => 0)?.target).toEqual(RESTART);
        },
    );

    // D166 ②（用戶 2026-12-04）：重覆全部／重覆一首嘅第一首，3 秒內 = 兜去最後一首（跟隊列）
    it.each<PlayMode>(['all', 'one'])(
        'should wrap to the last track from the first in %s mode',
        (mode) => {
            expect(skipTarget(queueOf(mode, 't1'), 't1', -1, EARLY, () => 0)?.target).toEqual(
                track('t4'),
            );
        },
    );
});

/* T-141（設計稿第 24 版補一 A ①–③）：隨機播放嘅上一首跟歷史；下一首照舊隨機（換歌時而家嗰首入歷史） */
describe('skipTarget with shuffle history', () => {
    const shuffled = (current = 't1') => createQueue(IDS, 'shuffle', current, () => 0);

    it('should go back to the last played track within 3 seconds', () => {
        const queue = withPlayed(withPlayed(shuffled(), 't3'), 't4');
        const plan = skipTarget(queue, 't1', -1, EARLY, () => 0);
        expect(plan?.target).toEqual(track('t4'));
        expect(plan?.queue.history).toEqual(['t3']);
    });

    // ③：冇歷史（隨機之後第一首）而 ≤ 3 秒 = 無反應；> 3 秒照 D110 重頭播起
    it('should have no target without a history within 3 seconds, and restart after', () => {
        expect(skipTarget(shuffled(), 't1', -1, EARLY, () => 0)).toBeNull();
        expect(
            skipTarget(shuffled(), 't1', -1, PREVIOUS_RESTART_S + 0.01, () => 0)?.target,
        ).toEqual(RESTART);
    });

    it('should put the current track into the history on the way to the next one', () => {
        const queue = shuffled();
        const plan = skipTarget(queue, 't1', 1, EARLY, () => 0);
        expect(plan?.target).toEqual(track(queue.order[1] ?? ''));
        expect(plan?.queue.history).toEqual(['t1']);
    });
});
