import { creditRows } from '../../components/booklet/creditRows';
import { plainColumn } from '../../lyrics/plainColumn';
import { rollTextWidth } from '../../lyrics/rollLayout';
import { rollRowPoint } from '../../lyrics/rollPose';
import { DESIGN_WIDTH } from '../fitStage';
import { buttonOuterRadius } from '../geometry';
import { DUO_PANE_HEIGHT } from './duoPane';
import { SPLIT_BOOK, SPLIT_CONTROLS } from './duoSplit';

/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/** 每個字一個字級闊（最闊嘅估法） */
const perChar = (text: string, size: number) => [...text].length * size;
const FOUR_CREDITS = { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' };
/**
 * 設計稿打開・橫歌書嘅有時間標記歌詞（booklet()：LYRICS 7 句、LYRIC_NOW 3）：框上下各 3 句。
 * 再遠嘅列（播放端 roll.visibleSteps）設計稿冇畫，見 T-091e 報告
 */
const MOCKUP_ROWS = 3;

interface Box {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** 長方形去圓邊最近嘅距離（負 = 重疊） */
const boxToCircle = (box: Box, centre: { x: number; y: number }, radius: number) => {
    const nearX = Math.min(Math.max(centre.x, box.left), box.right);
    const nearY = Math.min(Math.max(centre.y, box.top), box.bottom);
    return Math.hypot(nearX - centre.x, nearY - centre.y) - radius;
};

/*
 * T-091e（CR-030 D220；T-091b 留低）：Duo 打開・橫左屏歌書（SPLIT_BOOK）嘅淨空。同手機 bookletClearance 一樣嘅規則，
 * 按左屏改：歌書嘅碟心係虛擬（喺屏外），冇唱片夾窿，右邊界寫死（PLAIN_LAYOUT.right）；細掣同旋鈕係左屏控件
 *（SPLIT_CONTROLS，喺歌書上面／暗層下面）；全部要喺屏（1080 × 1552）入面
 */
describe('split booklet (SPLIT_BOOK)', () => {
    const column = plainColumn(SPLIT_BOOK, 0);
    const { knob, scale, buttons } = SPLIT_CONTROLS;

    it('should keep the plain column on the pane, stopping at the fixed right edge', () => {
        expect(column.right).toBe(SPLIT_BOOK.booklet.lyrics.plain.right);
        expect(column.right).toBeLessThan(DESIGN_WIDTH);
        expect(column.top).toBeGreaterThan(0);
        expect(column.bottom).toBeLessThan(DUO_PANE_HEIGHT);
    });

    it('should keep the plain column right of the small buttons with the control gap', () => {
        const buttonRight = Math.max(...buttons.items.map((button) => button.x));
        expect(column.x - (buttonRight + buttonOuterRadius(SPLIT_CONTROLS))).toBeGreaterThanOrEqual(
            SPLIT_CONTROLS.clearance.controlGap,
        );
    });

    it('should end the plain column above the knob scale', () => {
        expect(column.bottom).toBeLessThan(knob.y - scale.long);
    });

    // 冇單曲簡介嘅情況；有簡介（D201）「第 nn 首」行下移一行就掂到第一行曲詞編監（設計稿 CREDITS.y 430），見 T-091e 報告
    it('should keep the track line above the first credit line', () => {
        const { track } = SPLIT_BOOK.info;
        const { credits } = SPLIT_BOOK.booklet;
        expect(track.y).toBeLessThan(credits.y - Math.max(credits.label, credits.value));
    });

    // 曲詞編監冇移低嘅情況；移低咗（D203）會掂到欄頂（設計稿 PLAIN_LAYOUT.top 620），見 T-091e 報告
    it('should start the plain column below the last credit line', () => {
        const last = creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar).at(-1);
        expect(last).toBeDefined();
        expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
    });

    it('should keep the credits on the pane', () => {
        expect(SPLIT_BOOK.booklet.credits.maxRight).toBeLessThanOrEqual(DESIGN_WIDTH);
    });

    // 設計稿畫出嘅列（框上下各 3 句），用最大嘅樣（44 粗、成個行闊）：喺屏入面、曲詞編監下面、旋鈕刻度外面
    it('should keep the drawn timed rows on the pane, below the credits and clear of the knob', () => {
        const { disc, booklet } = SPLIT_BOOK;
        const width = rollTextWidth(SPLIT_BOOK);
        const half = booklet.lyrics.arc.now / 2;
        const lastCredit = creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar).at(-1)?.y ?? 0;
        for (let k = -MOCKUP_ROWS; k <= MOCKUP_ROWS; k += 1) {
            const point = rollRowPoint(k, SPLIT_BOOK);
            const box = {
                left: disc.x + point.x,
                right: disc.x + point.x + width,
                top: disc.y + point.y - half,
                bottom: disc.y + point.y + half,
            };
            expect(box.left).toBeGreaterThan(0);
            expect(box.right).toBeLessThan(DESIGN_WIDTH);
            expect(box.top).toBeGreaterThan(lastCredit);
            expect(boxToCircle(box, knob, scale.long)).toBeGreaterThan(0);
        }
    });
});
