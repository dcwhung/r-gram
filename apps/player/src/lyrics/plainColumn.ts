/*
 * 冇時間標記嘅歌詞：直身一欄（純函數；Functional Spec D38 第 17 版修訂；Technical Spec「歌書歌詞版面」；
 * 設計稿第 17 版 PLAIN_LAYOUT、plainRows()）。成份歌詞一次過排好：每行用 wrapLine() 斷（續行縮入一個字），
 * 空行 = 空一列（分段）。冇框線、冇 highlight，全部列一樣。
 * 欄喺三粒細掣右邊（x）；右邊界 = 唱片夾窿左邊再留 hubGap（由幾何計；表有 plain.right 就用佢）。頂跟貼頂組（曲詞編監下面），
 * 底跟貼底組（旋鈕上面）：高身手機多出嚟嘅高度畀歌詞欄（T-082 定案，照 Functional Spec 建議）。
 */
import type { StageLayout } from '../stage/layouts';
import { type MeasureAt, type WrappedRow, wrapLine } from './wrapLine';

export interface PlainColumn {
    x: number;
    right: number;
    /** 貼頂組座標 */
    top: number;
    bottom: number;
    size: number;
    pitch: number;
}

/** `extraUnits` = 高身手機多出嚟嘅高度（貼底組向下移咗幾多） */
export const plainColumn = (layout: StageLayout, extraUnits: number): PlainColumn => {
    const { plain, hubGap } = layout.booklet.lyrics;
    return {
        x: plain.x,
        // Duo 打開・橫歌書（CR-030）：碟心係虛擬、喺屏外，右邊界寫死（plain.right）
        right: plain.right ?? layout.disc.x - layout.disc.r * layout.hub.clear - hubGap,
        top: plain.top,
        bottom: plain.bottom + extraUnits,
        size: plain.size,
        pitch: plain.size * plain.pitch,
    };
};

/**
 * 左上資訊多咗行時直身一欄用嘅版面（HomeView：plain.infoDrop）：有單曲簡介（D201）欄頂移低 infoDrop.note，
 * 有原本嗰隻碟一行（`origin`；Favourites 單曲，有冇簡介都係，CUI-0004）多移 infoDrop.origin；
 * 冇 infoDrop（手機、Duo）或者兩樣都冇 = 原本嗰個（同一個物件）
 */
export const plainForInfo = (layout: StageLayout, note: boolean, origin: boolean): StageLayout => {
    const { lyrics } = layout.booklet;
    const drop = lyrics.plain.infoDrop;
    if (!drop || (!note && !origin)) return layout;
    const top = lyrics.plain.top + (note ? drop.note : 0) + (origin ? drop.origin : 0);
    const plain = { ...lyrics.plain, top };
    return { ...layout, booklet: { ...layout.booklet, lyrics: { ...lyrics, plain } } };
};

export const plainRows = (
    lines: readonly { text: string }[],
    layout: StageLayout,
    measure: MeasureAt,
): WrappedRow[] => {
    const { plain } = layout.booklet.lyrics;
    const spec = {
        size: plain.size,
        width: plainColumn(layout, 0).right - plain.x,
        indentEm: plain.indentEm,
    };
    return lines.flatMap((line) => wrapLine(line.text.trim(), spec, measure));
};
