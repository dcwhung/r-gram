import { creditRows } from '../../components/booklet/creditRows';
import { plainColumn } from '../../lyrics/plainColumn';
import { rollTextWidth } from '../../lyrics/rollLayout';
import { rollLayoutFor, rollRowPoint } from '../../lyrics/rollPose';
import { DESIGN_WIDTH } from '../fitStage';
import { buttonOuterRadius } from '../geometry';
import { DUO_PANE_HEIGHT } from './duoPane';
import { SPLIT_BOOK, SPLIT_CONTROLS } from './duoSplit';
import type { StageLayout } from './types';

/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/** 每個字一個字級闊（最闊嘅估法） */
const perChar = (text: string, size: number) => [...text].length * size;
const FOUR_CREDITS = { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' };
/**
 * W-130（B-156）：設計稿打開・橫歌書嘅有時間標記歌詞（SPLIT_BOOK.LYRIC_ROWS）：框上面 4 行、下面 3 行；
 * D203（曲詞編監落咗一行）上面只 3 行
 */
const MOCKUP_ROWS = { above: 4, below: 3 };
const MOCKUP_ROWS_LOWERED = { above: 3, below: 3 };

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

    // W-131（B-157）：有單曲簡介（D201）「第 nn 首」行下移一行，都要喺第一行曲詞編監（設計稿 CREDITS.y 446）上面
    it('should keep the moved track line above the first credit line', () => {
        const { track, note } = SPLIT_BOOK.info;
        const { credits } = SPLIT_BOOK.booklet;
        expect(track.y + note.pitch).toBeLessThan(
            credits.y - Math.max(credits.label, credits.value),
        );
    });

    // D203（W-131）：Favourites 單曲有簡介：原本嗰隻碟行喺移低咗（446 + 48 = 494）嘅第一行曲詞編監上面
    it('should keep the original-album line above the lowered first credit line', () => {
        const { track, note, origin } = SPLIT_BOOK.info;
        const first = creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar, true)[0];
        const { label, value, y, pitch } = SPLIT_BOOK.booklet.credits;
        expect(first?.y).toBe(y + pitch);
        expect(track.y + note.pitch + origin.belowTrack).toBeLessThan(
            (first?.y ?? 0) - Math.max(label, value),
        );
    });

    it('should start the plain column below the last credit line', () => {
        const last = creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar).at(-1);
        expect(last).toBeDefined();
        expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
    });

    // D203（W-131）：設計稿 PLAIN_LAYOUT.top 690：移低咗嘅最後一行曲詞編監（638）都喺欄頂上面
    it('should start the plain column below the lowered last credit line', () => {
        const last = creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar, true).at(-1);
        expect(last).toBeDefined();
        expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
    });

    it('should keep the credits on the pane', () => {
        expect(SPLIT_BOOK.booklet.credits.maxRight).toBeLessThanOrEqual(DESIGN_WIDTH);
    });

    /** 第 k 格嘅列用最大嘅樣（44 粗、成個行闊）嘅長方形 */
    const rowBox = (k: number) => {
        const { disc, booklet } = SPLIT_BOOK;
        const point = rollRowPoint(k, SPLIT_BOOK);
        const half = booklet.lyrics.arc.now / 2;
        return {
            left: disc.x + point.x,
            right: disc.x + point.x + rollTextWidth(SPLIT_BOOK),
            top: disc.y + point.y - half,
            bottom: disc.y + point.y + half,
        };
    };
    /** 見到嘅格（播放端 roll.rows：hidden 之外） */
    const shownSlots = (layout: StageLayout) => {
        const slots: number[] = [];
        for (let k = -MOCKUP_ROWS.above - 1; k <= MOCKUP_ROWS.below + 1; k += 1) {
            if (!rollRowPoint(k, layout).hidden) slots.push(k);
        }
        return slots;
    };

    // W-130（B-156）：播放端見到嘅列 = 設計稿畫出嘅列（上 4 下 3；D203 上 3）
    it('should show the rows the mockup draws: four above, three below; three above under lowered credits', () => {
        const range = ({ above, below }: { above: number; below: number }) =>
            Array.from({ length: above + below + 1 }, (_, index) => index - above);
        expect(shownSlots(SPLIT_BOOK)).toEqual(range(MOCKUP_ROWS));
        expect(shownSlots(rollLayoutFor(SPLIT_BOOK, true))).toEqual(range(MOCKUP_ROWS_LOWERED));
    });

    // 每一列：喺屏入面、旋鈕刻度外面（+3 嗰列最近旋鈕）
    it('should keep every shown timed row on the pane and clear of the knob', () => {
        shownSlots(SPLIT_BOOK).forEach((k) => {
            const box = rowBox(k);
            expect(box.left).toBeGreaterThan(0);
            expect(box.right).toBeLessThan(DESIGN_WIDTH);
            expect(boxToCircle(box, knob, scale.long)).toBeGreaterThan(0);
        });
    });

    // −4 嗰列喺最後一行曲詞編監（冇移低）下面；D203 移低咗就只出到 −3，都喺移低咗嘅最後一行下面
    it('should keep the top timed row below the last credit line, lowered or not', () => {
        const last = (lowered: boolean) =>
            creditRows(FOUR_CREDITS, SPLIT_BOOK, perChar, lowered).at(-1)?.y ?? 0;
        expect(rowBox(-MOCKUP_ROWS.above).top).toBeGreaterThan(last(false));
        expect(rowBox(-MOCKUP_ROWS_LOWERED.above).top).toBeGreaterThan(last(true));
        // 冇封頂就會掂到：所以 D203 要少一行
        expect(rowBox(-MOCKUP_ROWS.above).top).toBeLessThan(last(true));
    });
});
