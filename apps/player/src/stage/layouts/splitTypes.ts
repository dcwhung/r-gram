/*
 * Duo 打開・橫（CR-030）嘅幾何表型別。兩屏各係一個闔上・直畫面（1080 × 1552 單位）縮 `PANE_SCALE`，
 * 擺喺 1080 × 755 嘅舞台；每屏用自己嘅 `StageLayout`，加埋呢度嗰幾個只有打開・橫先有嘅欄位
 */
import type { FoldLayout, NowCardLayout, StageLayout } from './types';

/** 打開・橫舞台（設計稿 SPLIT）：舞台闊高；每屏縮細後嘅闊高；左右屏嘅 x；中間摺位（唔放內容）嘅 x 同闊 */
export interface SplitStageLayout {
    width: number;
    height: number;
    pane: { width: number; height: number };
    left: { x: number };
    right: { x: number };
    hinge: { x: number; width: number };
}

/**
 * 右屏（成部唱片機）：弧線歌單暗層向左伸過摺位 `dim.spill`（只喺轉盤個圓入面見到）；
 * 摺位闊（右屏單位）`dim.hinge`：暗層連摺位一齊蓋，唔疊到左屏（設計稿 DIM_SPILL、DIM_HINGE）
 */
export interface SplitDeckLayout extends StageLayout {
    dim: { spill: number; hinge: number };
}

/** 左屏（碟名、歌名、細掣、旋鈕、分欄歌單欄）：`columnAlways` = 歌單欄一直顯示（設計稿 COLUMN_ALWAYS） */
export interface SplitControlsLayout extends StageLayout {
    columnAlways: boolean;
}

/**
 * 左屏歌書：`disc` 係虛擬碟心（喺左屏右邊外面，歌詞沿佢嘅弧線排）。`panelInfo` = 頂部照畫碟名同歌資訊；
 * `dimHole` = 暗層開唔開窿（虛擬碟心唔使）；`backdrop` = 畫唔畫底色（唔畫：半透明暗層透出底下伸過嚟嘅唱機）
 *（設計稿 PANEL_INFO、DIM_NO_HOLE、BOOK_NO_BG）
 */
export interface SplitBookLayout extends StageLayout {
    panelInfo: boolean;
    dimHole: boolean;
    backdrop: boolean;
}

/**
 * Duo 打開・直（CR-030 D220）：一塊 1080 × 1546 畫布，`fold` 上面係機蓋（碟名、歌名、分欄歌單欄、細唱片機、
 * 播緊時嘅歌資訊卡 `nowCard`），下面係唱盤（碟、唱臂、旋鈕、細掣）。歌書同 MV 電視喺機蓋表（`LidPanelLayout`）出；
 * 歌書嘅暗底由畫布畫一塊連續漸變 `lidFade`：由頂到摺位下面 `below` 先完全冇，`stops` = [位置（0 = 頂、
 * 1 = 摺位 + below）, 暗度]（設計稿 LID_FADE）
 */
export interface DuoOpenPortraitLayout extends StageLayout {
    fold: FoldLayout;
    nowCard: NowCardLayout;
    lidFade: { below: number; stops: readonly (readonly [number, number])[] };
}

/**
 * 打開・直機蓋（設計稿 LID_PANEL；機蓋自己嘅 1080 × 773 座標）：歌書歌詞沿虛擬碟心（喺機蓋左邊外面）嘅弧線排，
 * 中心行喺碟心嘅 `arcFocus.deg`，向下一行角度 × `arcFocus.dir`（設計稿 ARC_BASE 0、ARC_DIR 1；手機 180、−1）。
 * D203（B-161 A）：左上出「原本嗰隻碟」行時歌詞成組落 `lyricDrop`；`creditShift` = 曲詞編監跟唔跟住落（機蓋：唔落）。
 * `outerVeil` = 機蓋唔畫底色同暗層，由打開・直畫布畫 `lidFade`（設計稿 PANEL_BARE）
 */
export interface LidPanelLayout extends SplitBookLayout {
    arcFocus: { deg: number; dir: 1 | -1 };
    lyricDrop: number;
    creditShift: boolean;
    outerVeil: boolean;
}
