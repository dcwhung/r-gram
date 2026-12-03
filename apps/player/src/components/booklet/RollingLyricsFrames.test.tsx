import type { LyricLine } from '@r-gram/catalog';
import { act, render } from '@testing-library/react';
import { PlaybackClock } from '../../lyrics/PlaybackClock';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth } from '../../utils/textMeasure';
import { RollingLyrics } from './RollingLyrics';

/** 佔位文字，唔係真歌詞 */
const at = (seconds: number, text: string): LyricLine => ({ t: seconds * 1000, text });
const LINES = [at(6, '佔位一'), at(9, '佔位二'), at(12, '佔位三'), at(18, '佔位四')];
/** 句到咗框正中嘅位置（碟心做 0） */
const IN_FRAME = `translate(${-PHONE_LAYOUT.arc.r} 0) scale(1)`;
/** 一格畫面（毫秒） */
const FRAME_MS = 16;
/** 跳位滑動幾格之後一定滑完（lyricSeekGlideMs 300） */
const GLIDE_FRAMES = 25;

interface Props {
    playing: boolean;
    reduced: boolean;
    /** 播放 store 嘅位置（一秒一格、跳位即刻變）：變咗 = 叫歌詞行一格 */
    positionSec: number;
}

/** 同 app 一樣，時鐘函數唔會每次 render 都換（換咗 = 由頭排） */
const readers = new WeakMap<{ t: number }, () => number>();
const reader = (clock: { t: number }) => {
    const read = readers.get(clock) ?? (() => clock.t);
    readers.set(clock, read);
    return read;
};

const roll = (clock: { t: number }, props: Props) => (
    <PlaybackClock.Provider value={reader(clock)}>
        <svg>
            <RollingLyrics
                layout={PHONE_LAYOUT}
                lines={LINES}
                measure={estimateTextWidth}
                durationSec={60}
                {...props}
            />
        </svg>
    </PlaybackClock.Provider>
);

/** 句嘅第一列（T-138：每列一格，位置喺列上面） */
const lineTransform = (container: HTMLElement, index: number) =>
    container
        .querySelector(`[data-roll-line="${index}"] [data-roll-row="0"]`)
        ?.getAttribute('transform');

/*
 * Technical Spec CR-016（review W-086）：暫停 = 唔排 rAF；減少動態效果 = 冇 rAF 動畫；
 * 暫停時位置變（鎖屏跳位）先行一格，跳位滑動就排到滑完為止；歌書收埋 = 唔再排（S-343 R10）
 */
describe('RollingLyrics frames', () => {
    let frames: ReturnType<typeof vi.spyOn>;
    beforeEach(() => {
        vi.useFakeTimers();
        frames = vi.spyOn(window, 'requestAnimationFrame');
    });
    // 先拆 spy 再還原計時器：唔係下一個測試會包住上一個（已經拆咗嘅）假 rAF
    afterEach(() => {
        frames.mockRestore();
        vi.useRealTimers();
    });

    const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
    const waitFrames = (count: number) => wait(FRAME_MS * count);

    it('should not schedule frames while paused', () => {
        const { container } = render(
            roll({ t: 9 }, { playing: false, reduced: false, positionSec: 9 }),
        );
        waitFrames(GLIDE_FRAMES);
        expect(frames).not.toHaveBeenCalled();
        expect(lineTransform(container, 1)).toBe(IN_FRAME);
    });

    it('should run one step when the position changes while paused', () => {
        const clock = { t: 9 };
        const paused = { playing: false, reduced: false };
        const { container, rerender } = render(roll(clock, { ...paused, positionSec: 9 }));
        // 唔夠 SEEK_JUMP_S：唔係跳位，即刻到
        clock.t = 9.6;
        rerender(roll(clock, { ...paused, positionSec: 9.6 }));
        expect(lineTransform(container, 1)).not.toBe(IN_FRAME);
        expect(frames).not.toHaveBeenCalled();
    });

    it('should glide a paused seek frame by frame and stop once it settles', () => {
        const clock = { t: 9 };
        const paused = { playing: false, reduced: false };
        const { container, rerender } = render(roll(clock, { ...paused, positionSec: 9 }));
        clock.t = 18;
        rerender(roll(clock, { ...paused, positionSec: 18 }));
        expect(frames).toHaveBeenCalled();
        expect(lineTransform(container, 3)).not.toBe(IN_FRAME);
        waitFrames(GLIDE_FRAMES);
        expect(lineTransform(container, 3)).toBe(IN_FRAME);
        const settled = frames.mock.calls.length;
        waitFrames(GLIDE_FRAMES);
        expect(frames.mock.calls.length).toBe(settled);
    });

    it('should start the frames when playback resumes', () => {
        const clock = { t: 9 };
        const { rerender } = render(
            roll(clock, { playing: false, reduced: false, positionSec: 9 }),
        );
        rerender(roll(clock, { playing: true, reduced: false, positionSec: 9 }));
        expect(frames).toHaveBeenCalled();
    });

    it('should stop the frames when the booklet closes', () => {
        const clock = { t: 9 };
        const { unmount } = render(roll(clock, { playing: true, reduced: false, positionSec: 9 }));
        waitFrames(2);
        unmount();
        const before = frames.mock.calls.length;
        waitFrames(GLIDE_FRAMES);
        expect(frames.mock.calls.length).toBe(before);
    });

    // CUI-0001：重開 app 㩒播放，開場期間（約 870 ms）時鐘停喺記低嘅位置：歌詞唔郁，唔推前
    it('should hold still during the lead-in while the clock has not moved', () => {
        const clock = { t: 10 };
        const { container, rerender } = render(
            roll(clock, { playing: false, reduced: false, positionSec: 10 }),
        );
        const parked = lineTransform(container, 1);
        rerender(roll(clock, { playing: true, reduced: false, positionSec: 10 }));
        waitFrames(GLIDE_FRAMES * 2);
        expect(lineTransform(container, 1)).toBe(parked);
    });

    // S-345：每次叫醒同收埋都清走減少動態效果嘅計時器（唔會一條疊一條、收埋之後冇嘢留低）
    it('should keep one reduced-motion timer and clear it when the booklet closes', () => {
        const clock = { t: 6.5 };
        const reduced = { playing: true, reduced: true };
        const { rerender, unmount } = render(roll(clock, { ...reduced, positionSec: 6 }));
        clock.t = 7.5;
        rerender(roll(clock, { ...reduced, positionSec: 7.5 }));
        expect(vi.getTimerCount()).toBe(1);
        unmount();
        expect(vi.getTimerCount()).toBe(0);
    });

    // 補二：減少動態效果 = 每個有時間嘅行時間到即時跳過去，唔使每格睇
    it('should jump to each timed line on time under reduced motion without frames', () => {
        const clock = { t: 6.5 };
        const { container } = render(roll(clock, { playing: true, reduced: true, positionSec: 6 }));
        expect(lineTransform(container, 0)).toBe(IN_FRAME);
        clock.t = 9;
        wait(2500);
        expect(lineTransform(container, 1)).toBe(IN_FRAME);
        expect(frames).not.toHaveBeenCalled();
    });

    // S-343 R12：減少動態效果跳位即時到，唔滑
    it('should land a seek at once under reduced motion', () => {
        const clock = { t: 9 };
        const reduced = { playing: false, reduced: true };
        const { container, rerender } = render(roll(clock, { ...reduced, positionSec: 9 }));
        clock.t = 18;
        rerender(roll(clock, { ...reduced, positionSec: 18 }));
        expect(lineTransform(container, 3)).toBe(IN_FRAME);
        expect(frames).not.toHaveBeenCalled();
    });
});
