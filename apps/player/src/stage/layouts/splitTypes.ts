/*
 * Duo 打開・橫（CR-030）嘅幾何表型別。兩屏各係一個闔上・直畫面（1080 × 1552 單位）縮 `PANE_SCALE`，
 * 擺喺 1080 × 755 嘅舞台；每屏用自己嘅 `StageLayout`，加埋呢度嗰幾個只有打開・橫先有嘅欄位
 */
import type { StageLayout } from './types';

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
