import { DESIGN_WIDTH } from '../fitStage';
import {
    DUO_PANE_HEIGHT,
    PANE_BASE,
    PANE_TITLE_MIN_SIZE,
    PANE_WIDTH_PX,
    preloadFrom,
    TV_BOX,
    TV_LEFT,
    TV_SCALE,
} from './duoPane';
import { PHONE_LAYOUT, SCREW_INSET } from './phone';
import type {
    SplitBookLayout,
    SplitControlsLayout,
    SplitDeckLayout,
    SplitStageLayout,
} from './splitTypes';
import type { InfoLayout, PreloadLayout } from './types';

/*
 * iPhone Duo 打開・橫（CR-030 D220）。數值以已確認嘅設計稿 _mockups_/iphone-duo/src/template.html 嘅
 * SPLIT、SPLIT_PANEL、SPLIT_DECK、SPLIT_BOOK、SPLIT_CONTROLS、SPLIT_STAGE 做準：
 * 右屏 = 成部唱片機（放大、可以跨摺位伸入左屏）；左屏 = 碟名、歌名、三粒細掣、旋鈕、分欄歌單欄；歌書喺左屏。
 * 每屏用自己嘅 1080 × 1552 座標（由 `PANE_BASE` 展開，同設計稿由 DUO_CLOSED 展開一樣；闔上・直自己嘅補充唔帶入）。
 * MV 電視喺 `splitTv.ts`（T-091f）
 */

/** 打開・橫闊（CSS px；設計稿 DUO_PX.split） */
export const SPLIT_WIDTH_PX = 876;
/** 中間摺位（CSS px）：876 − 2 × 426 = 24 */
export const HINGE_PX = SPLIT_WIDTH_PX - PANE_WIDTH_PX * 2;
/** 每屏 = 一個闔上・直畫面（426 px 闊）放喺 876 px 闊嘅舞台 */
export const PANE_SCALE = PANE_WIDTH_PX / SPLIT_WIDTH_PX;
/** 打開・橫舞台高度（設計單位；設計稿 SPLIT.H） */
const SPLIT_HEIGHT = 755;

const paneWidth = DESIGN_WIDTH * PANE_SCALE;

export const SPLIT: SplitStageLayout = {
    width: DESIGN_WIDTH,
    height: SPLIT_HEIGHT,
    pane: { width: paneWidth, height: DUO_PANE_HEIGHT * PANE_SCALE },
    left: { x: 0 },
    right: { x: DESIGN_WIDTH - paneWidth },
    hinge: { x: paneWidth, width: DESIGN_WIDTH - paneWidth * 2 },
};

/**
 * 成個打開・橫舞台喺一屏座標（屏單位）嘅闊同右屏左邊：弧線歌單同歌書得一塊暗層，由右屏或者左屏伸出去蓋成個舞台
 *（S-892，用戶 2026-12-11：兩屏暗層相接會有髮絲線）
 */
export const SPLIT_SPAN = {
    width: SPLIT.width / PANE_SCALE,
    rightPaneX: (SPLIT.right.x - SPLIT.left.x) / PANE_SCALE,
} as const;

const PANE_BOTTOM_SCREW_Y = DUO_PANE_HEIGHT - SCREW_INSET;
const PANE_RIGHT_SCREW_X = DESIGN_WIDTH - SCREW_INSET;

/** 唱片機放大：碟 600 ÷ 手機 700 */
const DECK_MACHINE_K = 0.857;

export const SPLIT_DECK: SplitDeckLayout = {
    ...PANE_BASE,
    id: 'splitDeck',
    // 轉盤頂 193、底 1417；左邊去到 −307（摺位 + 伸入左屏，左屏歌單欄右邊 820 之外）
    disc: { x: 305, y: 805, r: 600 },
    platter: { r: 612 },
    // 左右反轉（J 頭向左）再轉 39.2°，軸心喺碟右上；底座右邊 1013；收埋時臂向下偏右（139.2）
    arm: {
        ...PANE_BASE.arm,
        x: 934,
        y: 362,
        base: 79,
        parkDeg: 139.2,
        playDeg: 99.2,
        side: 'left',
        turnDeg: 39.2,
        scale: DECK_MACHINE_K,
    },
    // 碟疊喺兩邊；鄰碟中心距 ≈ 800 ≥ 碟 + 圓標
    orbit: { ...PANE_BASE.orbit, r: 1572, startDeg: -90, stepDeg: 29.5 },
    // 碟大咗：細唱片機同「播放中」歌名向上移；唱臂軸心 = 手機 (668, −684) 相對碟心 × 0.857
    miniTurntable: {
        ...PANE_BASE.miniTurntable,
        y: 190,
        arm: { ...PANE_BASE.miniTurntable.arm, pivot: { x: 877, y: 219 } },
    },
    // 淨係右邊兩角。右屏冇控件：zoneIndex 指住右下嗰粒（周圍冇嘢）
    screws: {
        points: [
            { x: PANE_RIGHT_SCREW_X, y: SCREW_INSET },
            { x: PANE_RIGHT_SCREW_X, y: PANE_BOTTOM_SCREW_Y },
        ],
        zoneIndex: 1,
    },
    // 弧線歌單圍住碟（碟半徑 × 0.794）；右屏冇歌書歌詞（歌書喺左屏）
    arc: { r: 476, stepDeg: 15.4 },
    dim: { spill: 400, hinge: SPLIT.hinge.width / PANE_SCALE },
};

/**
 * 冇唱臂喺左屏：碟名同歌名用盡闊度（碟名同手機一樣到 W − 70）。碟名縮字下限同闔上・直（S-905，用戶 2026-12-11）：
 * 拎住另一隻碟時右界 798，最長碟名要縮到設計稿嘅 38.6 先成個顯示
 */
const FULL_WIDTH_INFO: InfoLayout = {
    ...PANE_BASE.info,
    title: {
        ...PANE_BASE.info.title,
        maxRight: PHONE_LAYOUT.info.title.maxRight,
        minSize: PANE_TITLE_MIN_SIZE,
    },
    song: { ...PANE_BASE.info.song, maxRight: 1000 },
};

export const SPLIT_CONTROLS: SplitControlsLayout = {
    ...PANE_BASE,
    id: 'splitControls',
    knob: { ...PANE_BASE.knob, x: 300 },
    // 淨係左邊兩角
    screws: {
        points: [
            { x: SCREW_INSET, y: SCREW_INSET },
            { x: SCREW_INSET, y: PANE_BOTTOM_SCREW_Y },
        ],
        zoneIndex: 1,
    },
    info: FULL_WIDTH_INFO,
    // 分欄：11 行 × 3 欄 = 33 首；右邊 820 讓位畀伸過嚟嘅轉盤；播緊時喺歌名下面（topSong），未揀歌時貼住年份
    heldTracks: {
        ...PANE_BASE.heldTracks,
        x: 74,
        right: 820,
        top: 300,
        bottomIdle: 990,
        bottomOpen: 990,
        size: 26,
        pitch: 50,
        number: { ...PANE_BASE.heldTracks.number, width: 52 },
        grid: {
            rows: 11,
            cols: 3,
            widthCols: 2,
            colGap: 16,
            solidHaloFrom: 1,
            numberHalo: true,
            topSong: 440,
            floatTop: true,
        },
    },
    columnAlways: true,
};

/**
 * 歌書弧線（設計稿 SPLIT_ARC、SPLIT_BOOK_ARC）：行距 1000 × 5.1° ≈ 89（同手機）；中心行 x 230（讓開細掣）、
 * y 989（W-131，B-157 用戶揀 A：曲詞編監 430 → 446 同手機，歌詞成組落一格 900 → 989）
 */
const BOOK_ARC = { r: 1000, stepDeg: 5.1, centreRowX: 230, centreY: 989 } as const;
const { booklet } = PANE_BASE;
const { lyrics } = booklet;

export const SPLIT_BOOK: SplitBookLayout = {
    ...PANE_BASE,
    id: 'splitBook',
    // 虛擬碟心喺右邊（向唱機嗰邊）：歌詞似手機咁沿碟弧線排（ARC_BASE 180、ARC_DIR −1 同手機）
    disc: { x: BOOK_ARC.centreRowX + BOOK_ARC.r, y: BOOK_ARC.centreY, r: PANE_BASE.disc.r },
    arc: { r: BOOK_ARC.r, stepDeg: BOOK_ARC.stepDeg },
    info: FULL_WIDTH_INFO,
    // 以下兩項嚟自第二層面板基本表（SPLIT_PANEL）
    heldTracks: {
        ...PANE_BASE.heldTracks,
        x: 74,
        right: 1000,
        top: 140,
        bottomOpen: 1430,
        bottomIdle: 1430,
    },
    tvFit: {
        x: TV_LEFT,
        y:
            (DUO_PANE_HEIGHT - (TV_BOX.body + TV_BOX.antenna) * TV_SCALE) / 2 +
            TV_BOX.antenna * TV_SCALE,
        scale: TV_SCALE,
    },
    booklet: {
        ...booklet,
        // D203（Favourites 單曲有簡介）成組再落一行（+ pitch 48 → 494）
        credits: { ...booklet.credits, x: 74, y: 446 },
        lyrics: {
            ...lyrics,
            plain: { ...lyrics.plain, x: 230, right: 1000, top: 690, bottom: 1250 },
            // W-130（B-156，用戶 2026-12-11 揀上 4 下 3；設計稿 LYRIC_ROWS、LYRIC_FADE.farAbove）：上面第 4 行最淡 0.1；
            // D203 上面只 3 行，唔撞最後一行曲詞編監
            arc: { ...lyrics.arc, fade: { ...lyrics.arc.fade, farAbove: 0.1 } },
            roll: { ...lyrics.roll, rows: { above: 4, below: 3, aboveLowered: 3 } },
        },
    },
    panelInfo: true,
    dimHole: false,
    backdrop: false,
};

const PRELOAD_CENTRE = DESIGN_WIDTH / 2;

/**
 * 打開・橫嘅 Preload：成個舞台一個（唔分欄），logo 細啲（設計稿 SPLIT_STAGE.PRELOAD；B-148 用戶 2026-12-11：
 * logo 組 380 → 320、中心 255，正常載入同載入失敗都用）。載入失敗（方案 B）：成組縮細到 0.733 倍，訊息喺上、
 * 重試掣喺下，唔疊「來自香港的樂隊」同 App 名；感應範圍 64（B-159 用戶 2026-12-11 揀 A：876 px 闊 ≈ 52 px ≥ 44pt，
 * 556–620 < App 名頂 635；大過外框 56，鍵盤 focus 圈喺外框外面）
 */
export const SPLIT_PRELOAD: PreloadLayout = {
    ...preloadFrom(SPLIT_HEIGHT, {
        logoY: 255,
        logoWidth: 320,
        barUp: 150,
        nameUp: 86,
        noticeUp: 48,
    }),
    failure: {
        message: { x: PRELOAD_CENTRE, y: 522, size: 22, spacing: 2 },
        retry: {
            x: PRELOAD_CENTRE,
            y: 588,
            size: 22,
            spacing: 4,
            width: 176,
            height: 56,
            stroke: 2,
            hit: 64,
        },
    },
};
