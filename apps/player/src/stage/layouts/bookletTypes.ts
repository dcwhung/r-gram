/*
 * 歌書嘅幾何表型別（T-072；設計稿第 18 版「歌書（㩒 i）」booklet()、CREDITS、dimLayer()、focusFrame()）。
 * 全部係 1080 × 1920 嘅設計單位；曲詞編監跟貼頂組，框線同歌詞跟碟（貼底組）。
 */

/**
 * 曲詞編監：左邊一欄，冇資料嘅項目唔顯示（下面嘅行向上補位）。第一行基線 `y`，行距 `pitch`；
 * 「曲／詞／編／監」字級 `label`（專輯著燈色），名喺佢右邊 `valueDx`、字級 `value`。
 * 名太長（設計稿冇畫）：縮字最細 `minSize`（每次 `step`），再放唔落先用「…」；右邊停喺轉盤邊
 *（clearance.platter）之外，轉盤上面嘅高度就停喺 `maxRight`
 */
export interface BookletCreditsLayout {
    /** 左上錨點：標籤左邊；右下錨點（`bottomRight`）：最長嗰行嘅右邊 */
    x: number;
    /** 左上錨點：第一行基線；右下錨點：最後一行基線 */
    y: number;
    pitch: number;
    label: number;
    value: number;
    valueDx: number;
    minSize: number;
    step: number;
    maxRight: number;
    /**
     * 右下錨點（HomeView，CR-031 D227；設計稿 HV_CREDITS、creditsOrigin()）：由最後一行（基線 `y`）向上排，成欄按最長嗰行
     * 靠右（右邊 = `x`）；標籤左邊最遠去到 `minLeft`（名太長先縮字再截短，設計稿冇畫）。唔跟 D203 向下移（D231）；
     * 冇 = 左上錨點（手機、Duo）
     */
    bottomRight?: { minLeft: number };
}

/**
 * 離框越遠越淡：離框 1 行係 `near`，之後每行減 `step`，最淡 `min`。
 * `farAbove`：框上面嘅句最淡去到幾多（Duo 打開・橫歌書 LYRIC_FADE.farAbove，W-130：上面第 4 行 0.1）；冇 = `min`
 */
export interface LyricFade {
    near: number;
    step: number;
    min: number;
    farAbove?: number;
}

/**
 * 框上下各見幾多格（Duo 打開・橫歌書 LYRIC_ROWS，W-130：上 4 下 3）；`aboveLowered` = 曲詞編監落咗一行（D203）時
 * 上面見幾多格（唔撞最後一行曲詞編監）
 */
export interface RollRowsLayout {
    above: number;
    below: number;
    aboveLowered: number;
    /** 左上有單曲簡介（D201：「第 nn 首」行移低一行）時上面見幾多格（HomeView W-176）；冇 = `above` */
    aboveNote?: number;
}

/**
 * 有時間標記（設計稿第 18 版 ARC）：框入面字級 `now`（亦係斷行量字嘅字級）；離框嘅句字級 `other`、越遠越淡（`fade`），
 * 沿弧線（arc.r、arc.stepDeg）。`nowMin`：冇歌詞、攞唔到嘅提示字級
 */
export interface ArcLyricsLayout {
    now: number;
    nowMin: number;
    other: number;
    fade: LyricFade;
}

/**
 * 冇時間標記（設計稿第 17 版 PLAIN_LAYOUT、PLAIN）：直身一欄，左邊 `x`、頂 `top`（跟貼頂組）、底 `bottom`
 *（跟貼底組）、字級 `size`、行距 = 字級 × `pitch`、續行縮入 `indentEm` 個字；頂底淡出高 `fade`
 */
export interface PlainLyricsLayout {
    x: number;
    /** 右邊界寫死（Duo 打開・橫歌書 PLAIN_LAYOUT.right；CR-030）；冇 = 唱片夾窿左邊 hubGap */
    right?: number;
    top: number;
    bottom: number;
    size: number;
    pitch: number;
    indentEm: number;
    fade: number;
    /**
     * 頂跟左上資訊向下移（HomeView：欄頂喺左上資訊下面）：有單曲簡介移 `note`（「第 nn 首」行移低嘅行距），
     * 再有原本嗰隻碟（D203）多移 `origin`；冇 = 唔移（手機、Duo：欄喺曲詞編監下面）
     */
    infoDrop?: { note: number; origin: number };
}

/**
 * 有時間標記嘅歌詞連續捲動（T-135、T-138；CR-016、CR-017；設計稿第 23 版補三 ROLL）：每句分列（行闊去到唱片壓碟
 * 前面（壓碟 + rim）再留 `hubGap`），每列一格，沿弧線（arc.r）相隔 arc.stepDeg；兩個停站之間最多行 `maxTravelS` 秒
 *（間奏長過呢個就先停）；離中心（以前框嘅位置）超過 `visibleSteps` 格唔畫
 */
export interface RollLyricsLayout {
    maxTravelS: number;
    hubGap: number;
    visibleSteps: number;
    /**
     * 行闊嘅右邊界寫死（Duo 打開・直機蓋：同歌名一樣停喺左欄 590，唔伸入右邊嘅曲詞編監，S-923）；
     * 冇 = plain.right，再冇就係唱片壓碟前面
     */
    right?: number;
    /** 上下唔同行數（冇 = 上下各 `visibleSteps`，手機） */
    rows?: RollRowsLayout;
}

/**
 * 歌書歌詞（T-082）。右邊界：純文字欄去到唱片夾窿左邊 `hubGap`；有時間標記嘅句去到唱片壓碟前面再留 `rim` 同
 * roll.hubGap
 */
/** 暫停時直排（T-141；設計稿第 24 版補一 PAUSE_COLUMN）：唱緊嗰句以外嘅列嘅光暗 */
export interface PausedLyricsLayout {
    other: number;
}

export interface BookletLyricsLayout {
    hubGap: number;
    rim: number;
    arc: ArcLyricsLayout;
    plain: PlainLyricsLayout;
    paused: PausedLyricsLayout;
    roll: RollLyricsLayout;
}

export interface BookletLayout {
    /** 暗層：成個舞台黑色幾多（中間留唱片夾個窿） */
    veil: number;
    credits: BookletCreditsLayout;
    lyrics: BookletLyricsLayout;
}
