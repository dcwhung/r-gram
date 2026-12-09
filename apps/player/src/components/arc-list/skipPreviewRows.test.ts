import type { TrackRow } from '../../app/heldTracksView';
import { polar } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { skipIconAlpha, skipRowLabel, skipRowPose, skipShow } from './skipPreviewRows';

const layout = PHONE_LAYOUT;
/** 佔位歌名，唔係真歌名 */
const ROWS: TrackRow[] = [1, 2, 3, 4, 5, 6].map((no) => ({
    id: `t${no}`,
    no,
    number: String(no).padStart(2, '0'),
    title: `佔位歌名${no}`,
    playable: true,
    note: null,
}));
const TITLES = ROWS.map((row) => row.title);
const RESTART = '重頭播起';
const base = { rows: ROWS, titles: TITLES, index: 2, restartText: RESTART };
const labelOf = (drag: Parameters<typeof skipRowLabel>[0]['drag'], j: number) =>
    skipRowLabel({ ...base, drag }, j);

/* T-140（CR-018 D163；設計稿第 24 版 swipeRowLabel()） */
describe('skipRowLabel', () => {
    const next = { step: 1, target: { kind: 'track', trackId: 't4' } } as const;

    it('should show the current track and its neighbours around it', () => {
        expect(labelOf(next, 0)).toEqual({ number: '03', title: '佔位歌名3' });
        expect(labelOf(next, -2)).toEqual({ number: '01', title: '佔位歌名1' });
        expect(labelOf(next, 2)).toEqual({ number: '05', title: '佔位歌名5' });
        expect(labelOf(next, -3)).toBeNull();
    });

    it('should put the real target on the target row', () => {
        expect(labelOf(next, 1)).toEqual({ number: '04', title: '佔位歌名4' });
        const prev = { step: -1, target: { kind: 'track', trackId: 't2' } } as const;
        expect(labelOf(prev, -1)).toEqual({ number: '02', title: '佔位歌名2' });
    });

    it('should write 重頭播起 without a number on the row above for a restart', () => {
        const restart = { step: -1, target: { kind: 'restart' } } as const;
        expect(labelOf(restart, -1)).toEqual({ number: null, title: RESTART });
        // 目標唔係隔籬嗰首：嗰邊再遠嘅行唔畫（唔會誤導）
        expect(labelOf(restart, -2)).toBeNull();
        expect(labelOf(restart, 1)).toEqual({ number: '04', title: '佔位歌名4' });
    });

    // 隨機（或者跳過未有音檔）：目標行顯示真正嘅目標，嗰邊再遠嘅行唔畫
    it('should show a far target and hide the rows beyond it', () => {
        const shuffled = { step: 1, target: { kind: 'track', trackId: 't6' } } as const;
        expect(labelOf(shuffled, 1)).toEqual({ number: '06', title: '佔位歌名6' });
        expect(labelOf(shuffled, 2)).toBeNull();
        expect(labelOf(shuffled, -1)).toEqual({ number: '02', title: '佔位歌名2' });
    });

    // 重覆全部最後一首 → 第一首：目標行寫第一首
    it('should show the wrapped first track as the next one after the last', () => {
        const wrap = { step: 1, target: { kind: 'track', trackId: 't1' } } as const;
        expect(skipRowLabel({ ...base, index: 5, drag: wrap }, 1)).toEqual({
            number: '01',
            title: '佔位歌名1',
        });
    });
});

/*
 * T-141（設計稿第 24 版補一 A ④ swipeSeqIndex()）：隨機播放：預覽 = 真正嘅播放次序：上面 = 歷史（j = −1 係啱啱播過嗰首）、
 * 下面 = 隨機隊列（j = 1 係下一首）；歌號會跳；唔畫專輯隔籬
 */
describe('skipRowLabel in shuffle', () => {
    // 而家第 3 首（t3）；播過 t5 → t2（最近 = t2）；隊列 t6、t1
    const sequence = { history: ['t5', 't2'], upcoming: ['t6', 't1'] };
    const shuffled = { ...base, sequence };
    const next = { step: 1, target: { kind: 'track', trackId: 't6' } } as const;
    const prev = { step: -1, target: { kind: 'track', trackId: 't2' } } as const;

    it('should draw the history above, most recent nearest, and the queue below', () => {
        expect(skipRowLabel({ ...shuffled, drag: next }, -1)).toEqual({
            number: '02',
            title: '佔位歌名2',
        });
        expect(skipRowLabel({ ...shuffled, drag: next }, -2)).toEqual({
            number: '05',
            title: '佔位歌名5',
        });
        expect(skipRowLabel({ ...shuffled, drag: next }, 1)).toEqual({
            number: '06',
            title: '佔位歌名6',
        });
        expect(skipRowLabel({ ...shuffled, drag: next }, 2)).toEqual({
            number: '01',
            title: '佔位歌名1',
        });
        expect(skipRowLabel({ ...shuffled, drag: prev }, -1)).toEqual({
            number: '02',
            title: '佔位歌名2',
        });
    });

    it('should never draw the album neighbours, and nothing beyond a short history', () => {
        const short = { ...base, sequence: { history: ['t5'], upcoming: ['t6'] }, drag: next };
        expect(skipRowLabel(short, -2)).toBeNull();
        expect(skipRowLabel(short, 2)).toBeNull();
        expect(skipRowLabel(short, -1)).toEqual({ number: '05', title: '佔位歌名5' });
    });

    it('should hide the rest of the history above a restart', () => {
        const restart = { step: -1, target: { kind: 'restart' } } as const;
        expect(skipRowLabel({ ...shuffled, drag: restart }, -1)).toEqual({
            number: null,
            title: RESTART,
        });
        expect(skipRowLabel({ ...shuffled, drag: restart }, -2)).toBeNull();
        expect(skipRowLabel({ ...shuffled, drag: restart }, 1)).toEqual({
            number: '06',
            title: '佔位歌名6',
        });
    });
});

/* 設計稿 swipeArcPreview() 照抄（第 24 版 TPL ~2546），用嚟對答案 */
const mockup = (j: number, side: number, p: number, show: number) => {
    const k = j - side * Math.min(1, Math.max(0, p));
    if (Math.abs(k) > 2 + 0.5) return null;
    const near = Math.min(1, Math.max(0, 1 - Math.abs(k)));
    const point = polar(layout.disc, 556, 180 - k * 9.2);
    const size = 32 + (42 - 32) * near;
    const depth =
        Math.pow(Math.min(1, Math.max(0, 1 - Math.abs(k) / (2 + 0.6))), 1.5) * (0.62 + 0.38 * near);
    const numberSize = size * 0.72;
    const box = size * 0.7 * 2;
    return {
        x: point.x,
        y: point.y,
        size,
        numberSize,
        titleX: point.x + numberSize * 1.25 + 18,
        bold: near > 0.5,
        alpha: Math.max(0.06, depth) * 0.95 * show,
        icon: { cx: point.x - 14 - box * 0.36, cy: point.y, size: box },
    };
};

describe('skipRowPose', () => {
    it.each([
        [0, 1, 0],
        [1, 1, 0.4],
        [1, 1, 1],
        [-1, -1, 0.7],
        [2, 1, 0.2],
        [3, 1, 0.3],
        [-3, 1, 0.5],
        [0, -1, 1],
    ])('should match the mockup for row %s (side %s) at p %s', (j, side, p) => {
        const show = skipShow(p, 1, layout.skipPreview);
        const expected = mockup(j, side, p, show);
        const pose = skipRowPose(layout, j, side as 1 | -1, p, show);
        expect(pose.hidden).toBe(expected === null);
        if (!expected) return;
        expect(pose).toMatchObject({ bold: expected.bold });
        (['x', 'y', 'size', 'numberSize', 'titleX', 'alpha'] as const).forEach((key) =>
            expect(pose[key]).toBeCloseTo(expected[key], 8),
        );
        expect(pose.icon.cx).toBeCloseTo(expected.icon.cx, 8);
        expect(pose.icon.cy).toBeCloseTo(expected.icon.cy, 8);
        expect(pose.icon.size).toBeCloseTo(expected.icon.size, 8);
    });
});

describe('skipShow and skipIconAlpha', () => {
    it('should fade the preview in over the first part of the drag and out on the fade', () => {
        expect(skipShow(0, 1, layout.skipPreview)).toBe(0);
        expect(skipShow(0.5, 1, layout.skipPreview)).toBeCloseTo(0.8, 10);
        expect(skipShow(1, 1, layout.skipPreview)).toBe(1);
        expect(skipShow(1, 0.25, layout.skipPreview)).toBe(0.25);
    });

    // A8：開始拖 0.4，過咗門檻全光
    it('should show the icon at iconFrom when the drag starts and fully at the threshold', () => {
        expect(skipIconAlpha(0, layout.skipPreview)).toBe(0.4);
        expect(skipIconAlpha(0.5, layout.skipPreview)).toBeCloseTo(0.7, 10);
        expect(skipIconAlpha(1, layout.skipPreview)).toBe(1);
    });
});
