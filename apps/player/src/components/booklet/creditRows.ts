/*
 * 歌書嘅曲詞編監（純函數；設計稿第 18 版 booklet()、CREDITS、creditsGap()；Functional Spec CR-002「歌書」）：
 * 左上資訊下面一欄，次序曲、詞、編、監；冇資料嘅項目唔顯示，下面嘅行向上補位。
 * D203（B-129）：左上同時有簡介同原本嗰隻碟（Favourites 單曲有簡介）時成組向下移一行（行距），其他照舊。
 * 唔可以伸入 CD 同轉盤嘅範圍（離轉盤邊 ≥ clearance.platter）：名太長先縮字，最細都放唔落先「…」（設計稿冇畫）。
 * HomeView（CR-031 D227、D231；T-093e）：一欄喺右下（booklet.credits.bottomRight），由最後一行向上排、按最長嗰行靠右；
 * 唔跟 D203 向下移。
 */
import { CREDIT_FIELDS, type CreditField, type TrackCredits } from '@r-gram/catalog';
import { circleLeftAt } from '../../stage/geometry';
import type { BookletCreditsLayout, StageLayout } from '../../stage/layouts';
import { fitText } from '../../utils/fitText';

export interface CreditRow {
    field: CreditField;
    /** 標籤左邊（名喺 x + valueDx）；右下錨點成欄一樣，按最長嗰個名計 */
    x: number;
    /** 基線 */
    y: number;
    /** 名（縮唔落先截短） */
    text: string;
    size: number;
}

/**
 * 喺基線 y 嘅名最右可以去到邊：轉盤邊再出 clearance.platter 嘅圓（量法同設計稿 creditsGap() 一樣：離碟心嘅距離）；
 * 呢個高度冇轉盤（轉盤頂上面）、或者碟喺曲詞編監左邊（Duo 打開・直機蓋嘅虛擬碟心，S-923：唔會擋住佢向右伸）
 * 就停喺 maxRight
 */
export const creditRight = (layout: StageLayout, y: number): number => {
    const { disc, platter, clearance, booklet } = layout;
    const { maxRight, x, bottomRight } = booklet.credits;
    // 右下錨點（S-923 教訓：唔好假設左上）：名嘅右邊就係欄嘅右邊，暗層上面、唔讓轉盤
    if (bottomRight) return x;
    if (disc.x < x) return maxRight;
    const edge = circleLeftAt(disc, platter.r + clearance.platter, y);
    return Number.isNaN(edge) ? maxRight : Math.min(maxRight, edge);
};

/** 有值嘅項目（次序跟 CREDIT_FIELDS） */
const filled = (credits: TrackCredits) =>
    CREDIT_FIELDS.flatMap((field) => {
        const value = credits[field];
        return value ? [{ field, value }] : [];
    });

/** 每行基線：左上由 y 向下（D203 落一行）；右下由最後一行 y 向上（D231：唔落） */
const baselines = (column: BookletCreditsLayout, count: number, lowered: boolean): number[] =>
    Array.from({ length: count }, (_, index) => {
        if (column.bottomRight) return column.y - (count - 1 - index) * column.pitch;
        return (lowered ? column.y + column.pitch : column.y) + index * column.pitch;
    });

/** 名最闊可以幾闊：左上去到 creditRight；右下由欄右邊去到 minLeft（減標籤位） */
const nameRoom = (layout: StageLayout, y: number): number => {
    const column = layout.booklet.credits;
    if (column.bottomRight) return column.x - column.bottomRight.minLeft - column.valueDx;
    return creditRight(layout, y) - (column.x + column.valueDx);
};

/** 標籤左邊：左上 = x；右下 = 右邊 − 名離標籤 − 最長嗰個名（設計稿 creditsOrigin()） */
const labelX = (
    column: BookletCreditsLayout,
    names: readonly { text: string; size: number }[],
    measure: (text: string, size: number) => number,
): number => {
    if (!column.bottomRight) return column.x;
    const widest = Math.max(...names.map(({ text, size }) => measure(text, size)));
    return column.x - column.valueDx - widest;
};

export const creditRows = (
    credits: TrackCredits | null,
    layout: StageLayout,
    measure: (text: string, size: number) => number,
    /** 向下移一行（D203；右下錨點唔理） */
    lowered = false,
): CreditRow[] => {
    if (!credits) return [];
    const column = layout.booklet.credits;
    const entries = filled(credits);
    const ys = baselines(column, entries.length, lowered);
    const fitted = entries.map(({ field, value }, index) => {
        const y = ys[index] ?? column.y;
        const fit = fitText(value, {
            size: column.value,
            minSize: column.minSize,
            step: column.step,
            maxWidth: nameRoom(layout, y),
            measure,
        });
        return { field, y, ...fit };
    });
    const x = labelX(column, fitted, measure);
    return fitted.map((row) => ({ ...row, x }));
};
