/*
 * 幾何資料表嘅型別。版面數字係資料唔係 code：每種裝置一份表，元件只讀表。
 * 所有長度係設計單位（1080 × 1920 基準）；角度係度，0° 向右、順時針為正（y 向下）。
 */
import type { BookletLayout } from './bookletTypes';
import type { TvLayout } from './tvTypes';

/**
 * 手機直度；Duo 闔上・直（`duoPane`）、打開・橫三份屏表（右屏唱機、左屏控件、左屏歌書）同電視、
 * 打開・直（`duoOpenPortrait`）同佢嘅機蓋（`duoLid`；CR-030）；HomeView 正方形（`square`；CR-031）
 */
export type LayoutId =
    | 'phone'
    | 'duoPane'
    | 'splitDeck'
    | 'splitControls'
    | 'splitBook'
    | 'splitTv'
    | 'duoOpenPortrait'
    | 'duoLid'
    | 'square';

export interface Point {
    x: number;
    y: number;
}

export type ButtonId = 'booklet' | 'mv' | 'mode';

/** 一行字：位置（基線）、字級、字距 */
export interface TextLine extends Point {
    size: number;
    spacing: number;
}

/** 左上資訊同右上版本號（設計稿 info()）。`minSize` = 放唔落時最細縮到幾多；`maxRight` = 字最遠去到邊（x） */
export interface InfoLayout {
    /** 碟名：英文數字用 slab（latin），其他用 Noto Sans HK 900（cjk）；兩款嘅基線同字級唔同 */
    title: {
        x: number;
        latin: { y: number; size: number; spacing: number };
        cjk: { y: number; size: number; spacing: number };
        minSize: number;
        maxRight: number;
        /** 拎住另一隻碟時（細唱片機喺右上角）碟名最遠去到邊（T-048） */
        rightWhenHeld: number;
    };
    year: TextLine;
    /** 年份後面嘅專輯色橫線：離年份幾遠、高度、長度、線粗 */
    rule: { gap: number; y: number; length: number; width: number };
    /**
     * 歌名（設計稿第 18 版 SONG_FIT；Functional Spec D51）：放唔落先每次縮 `step`，最細 `minSize`；
     * 仍然放唔落就斷兩行：第一行向上移 `lift`、行距 `pitch`（「第 nn 首」行唔郁），
     * 第二行字最遠去到 `secondRight`（唱臂喺泊位時喺嗰個高度橫過）。`maxRight` = 一行時連心形最遠去到邊
     */
    song: Point & {
        size: number;
        minSize: number;
        step: number;
        maxRight: number;
        lift: number;
        pitch: number;
        secondRight: number;
    };
    /**
     * 歌名前面三條專輯色棒（音量條）：位置、間距、闊、最高、圓角、底部離基線幾多、各條靜止嘅高度（× height）；
     * 播緊時（D129）每條喺 low–high（× height）之間跳
     */
    bars: {
        x: number;
        step: number;
        width: number;
        height: number;
        corner: number;
        lift: number;
        levels: readonly number[];
        low: number;
        high: number;
    };
    /**
     * 歌名後面嘅心形掣（T-070）：離歌名尾幾遠（到心形中心）、大細、中心比基線高幾多（× 歌名字級）、
     * 空心線粗（icon 格單位）、已收藏時光暈嘅透明度
     */
    heart: { gap: number; size: number; rise: number; stroke: number; haloOpacity: number };
    /** 「第 nn 首 · m:ss」 */
    track: TextLine;
    /**
     * 單曲簡介（T-159；設計稿第 26 版補一 NOTE；D201）：有簡介就喺歌名下面（`y`），「第 nn 首」行向下移 `pitch`；
     * 弧線歌單 Favourites 碟喺原本嗰隻碟下面 `pitch`（D202）。太長截斷，唔過歌名右界（唱臂泊位）
     */
    note: TextLine & { pitch: number };
    /**
     * Favourites 碟嘅歌原本嗰隻碟（D19；設計稿 infoParts() 嘅 `from`）：歌單開住喺 `y`（「第 nn 首」行嘅位置）；
     * 播緊時喺「第 nn 首」行下面 `belowTrack`
     */
    origin: TextLine & { belowTrack: number };
    /** 歌單開住時框入面嗰首嘅歌號（專輯色 slab）：x、字級、喺歌名第一行基線上面幾多 */
    listNumber: { x: number; size: number; lift: number };
    /** 右上版本號（靠右對齊：x 係右邊） */
    version: TextLine;
    /** 有新版本時版本號變成嘅掣（T-109） */
    update: UpdateButtonLayout;
}

/**
 * 版本掣（設計稿第 20 版 UPDATE_PILL）：字級、字同框嘅左右距離、膠囊高、膠囊右邊、膠囊中線比版本號基線高幾多、
 * 框線粗、感應範圍高（同時係最細闊；向右伸到畫面邊）。字距同基線跟版本號
 */
export interface UpdateButtonLayout {
    size: number;
    padX: number;
    h: number;
    right: number;
    midDy: number;
    stroke: number;
    hit: number;
}

/**
 * Preload（T-034）：旗幟布料（設計稿 r-gram v16 FLAG）同底部文字、進度線（第 18 版 preloadCard()）。
 * 底部嘅嘢貼底（高身手機向下移）；布料同 logo 跟畫面高度伸（見 components/flag/flagScene.ts）。
 */
export interface PreloadLayout {
    /**
     * 布料（平放時）：大細、左上角（離畫面頂同左邊，負數 = 喺畫面外）、網格格數、光暗圖解像度、
     * 波幅同透視焦距（z 向鏡頭為正）
     */
    flag: {
        width: number;
        height: number;
        x: number;
        y: number;
        cols: number;
        rows: number;
        lightCols: number;
        lightRows: number;
        amp: number;
        focal: number;
    };
    /**
     * 旗上嘅 logo：畫面上嘅中心同闊度（第 18 版）；`drift` = 平放時要向右移幾多（v16：布料摺皺會將佢拉向旗杆）
     */
    logo: Point & { width: number; drift: number };
    /**
     * logo 下面嘅副題（T-122；Functional Spec D133；設計稿第 21 版 PRELOAD.taglineSize／taglineGap、LOGO_WORDMARK）：
     * 字級、logo 底邊到副題基線嘅距離；`wordmark` = logo 圖入面英文「RubberBand」字樣嘅左右邊（佔圖闊嘅比例），
     * 副題由字樣左邊排到右邊（調字距）
     */
    tagline: { size: number; gap: number; wordmark: { from: number; to: number } };
    /** 進度線：起點（左端）、長度、線粗、未完成部分嘅透明度 */
    bar: Point & { width: number; stroke: number; trackOpacity: number };
    /** 「R Gram」、「歌迷自製 非官方 · 版本」：置中（x 係中線）。T-137：百分比已拎走，兩行照設計稿嘅位 */
    name: TextLine;
    notice: TextLine;
    /** 冇 catalog：錯誤訊息同重試掣（置中）；`hit` = 感應範圍嘅高度（闊度連埋外框） */
    failure: {
        message: TextLine;
        retry: TextLine & { width: number; height: number; stroke: number; hit: number };
    };
}

/** 唱臂方向（CR-026 D214）：right = 主畫面（J 頭向右）；left = 左右反轉（J 頭向左） */
export type ArmSide = 'right' | 'left';

/**
 * 反向唱臂嘅擺位（CR-026 D211；同橫向提示頁）：軸心（機身設計單位）、反轉之後再轉幾多度、泊位角度。
 * 播放角度同唱臂形狀跟主畫面嘅 `arm`（表有 `scale` 就用佢縮放）
 */
export interface SideArmLayout {
    pivot: Point;
    turnDeg: number;
    parkDeg: number;
    /** 唱臂形狀縮放；冇 = 跟主畫面 `arm.scale`（HomeView：跟碟嘅比例，W-175） */
    scale?: number;
}

/**
 * 右上角細唱片機（設計稿第 18 版 MINI、miniTurntable()；T-048）：碟心同半徑（成部唱片機按 r ÷ 轉盤半徑縮細）；
 * 兩行字靠右對齊喺碟左邊 `labelGap`：「播放中」基線喺 y + `label.dy`、歌名基線喺 y + `title.dy`（都喺歌單第一行上面）；
 * 感應範圍 = 碟（2r × 2r）再向左伸 `hitPad`，連埋兩行字。歌名最左去到 `title.left`：放唔落就每次縮 `step`，
 * 最細 `minSize`，再唔得先「…」
 */
export interface MiniTurntableLayout extends Point {
    r: number;
    labelGap: number;
    hitPad: number;
    label: { size: number; dy: number; spacing: number };
    title: { size: number; dy: number; minSize: number; step: number; left: number };
    icon: MiniIconLayout;
    /** 唱臂（CR-026 D211）：J 頭向左、軸心喺碟右上 */
    arm: SideArmLayout;
}

/**
 * 細唱片機嘅狀態 icon（T-124；設計稿第 22 版補一 MINI_ICON、miniStateIcon()）：高 `size`；右邊喺字嘅左邊再隔 `gap`；
 * 中心比字嘅 baseline 高 `rise` 個字級。▶ 闊 size × `play`；❚❚ 每條闊 size × `bar`、兩條隔 size × `barGap`；
 * ■ 邊長 size × `stop`；直條同方塊嘅圓角 `corner`
 */
export interface MiniIconLayout {
    size: number;
    gap: number;
    rise: number;
    play: number;
    bar: number;
    barGap: number;
    stop: number;
    corner: number;
}

/**
 * 碟名下面嘅歌單欄（設計稿第 19 版 TRACKLIST、trackPanel()、listScrim()、PANEL_FLOAT；T-049、B-086）：
 * 一欄靠左對齊，由 `x` 起、字最遠去到 `right`；欄頂 `top`，欄底字母盤開住時 `bottomOpen`、鬆手之後 `bottomIdle`
 *（讓位畀三粒細掣）
 *（呢兩個係設計高度嘅值，高身手機跟貼底組向下移）。字級 `size`、行距 `pitch`；歌號字級 = size × `number.scale`，
 * 歌名喺 x + `number.width`。頂底淡出高 `fade`；位置條（左邊）闊 `bar.width`、x `bar.x`、最短 `bar.minLength`。
 * 一行嘅透明範圍由 0 伸到 right + `rowReach`（唔係掣，擋住下面嘅碟面）。出現時每行由 (`entrance.dx`, `entrance.dy`)
 * 飄落自己嘅位置。半透明層（舞台底色）：由左邊 `scrim.opacity`（到 `scrim.solid`）
 * 直線淡到 `scrim.end` 嘅 0。拖動要過 `dragThresholdPx`（CSS px，唔係設計單位）先當拖，拖過唔當㩒。
 * 歌名白邊（D179，第 25 版 TITLE_HALO.fade50）：總闊 `halo.width`（字外面見到一半），顏色 `halo.colour`，
 * 每行跟自己歌名嘅闊度由左 alpha 0 漸變到右 `halo.opacity`；歌號冇
 */
export interface HeldTracksLayout {
    x: number;
    right: number;
    top: number;
    bottomOpen: number;
    bottomIdle: number;
    size: number;
    pitch: number;
    number: { scale: number; width: number };
    fade: number;
    bar: { width: number; x: number; minLength: number };
    rowReach: number;
    scrim: { solid: number; end: number; opacity: number };
    dragThresholdPx: number;
    entrance: { dx: number; dy: number };
    halo: { width: number; colour: string; opacity: number };
    /** Duo 打開・橫左屏、打開・直機蓋嘅分欄歌單欄（CR-030；手機冇） */
    grid?: HeldTracksGridLayout;
    /** 拎住另一隻碟時嘅欄頂：讓位畀細唱片機（Duo 打開・直設計稿 TRACKLIST.topAway；冇 = 照用 `top`） */
    topAway?: number;
    /**
     * 每行透明範圍嘅左邊（HomeView 設計稿 W-107：由位置條 barX 起，唔遮欄左邊嘅三粒細掣；T-093c）。
     * 冇 = 0（畫面左邊；手機、Duo 細掣喺欄下面）
     */
    hitLeft?: number;
    /**
     * 單曲簡介（T-159；設計稿第 26 版補一 COLUMN_NOTE；D201）：跟喺歌名後面同一行，字級 `size`、離歌名 `gap`、
     * 透明度 `opacity`；剩位唔夠 `size` × `minChars` 就唔出。截斷時量度連字距 `fitSpacing`（設計稿 fitNote()；
     * 畫嘅時候冇字距）
     */
    note: { size: number; gap: number; opacity: number; minChars: number; fitSpacing: number };
}

/**
 * 分欄歌單欄（Duo 設計稿 TRACKLIST.gridRows…、trackGrid()；CR-030）：每欄最多 `rows` 行、最多 `cols` 欄；
 * 欄闊 = (right − x) ÷ max(欄數, `widthCols`)（歌少用闊欄）；欄之間 `colGap`；第 `solidHaloFrom` 欄起歌名白邊用實色
 *（之前嘅欄用漸變）；`numberHalo` = 歌號都有白邊（設計稿有 solidHaloFrom 先有：打開・橫有、打開・直冇，S-924）；
 * 播緊時欄頂喺 `topSong`（讓位畀歌名）；`floatTop` = 欄頂轉位時逐欄飄（B-154；設計稿淨打開・橫有，打開・直即時跳，S-938）。
 * 純睇、唔捲
 */
export interface HeldTracksGridLayout {
    rows: number;
    cols: number;
    widthCols: number;
    colGap: number;
    solidHaloFrom: number;
    numberHalo: boolean;
    topSong: number;
    floatTop: boolean;
}

/**
 * 弧線歌單（設計稿第 18 版 LIST、listLayer()、dimLayer()；T-037；第 23 版補四冇框）。弧線半徑同每行角度喺 `arc`。
 * 揀中嗰行（中心位置）字級 `focusSize`，其他 `restSize`；歌號字級 = 行字級 × `number.scale`，歌名喺歌號後面
 * 歌號字級 × `number.gapEm` + `number.pad`。行嘅感應範圍左邊喺行嘅 x 之前 `hitLead`；鍵盤 focus 短線 `focusLine`。越遠越淡：(1 − |k| ÷ `visible`)^`fade.power`，唔係揀中 × `fade.rest`，未有音檔 × `fade.off`，
 * 最淡 `fade.min`；|k| > `visible` 唔畫。暗層黑色 `veil`。歌名放唔落 `titleChars` 個（揀中字級）全形字就「…」。
 * 拖動要過 `dragThresholdPx`（CSS px）先當拖
 */
export interface ArcListLayout {
    focusSize: number;
    restSize: number;
    number: { scale: number; gapEm: number; pad: number };
    /** 行嘅感應範圍左邊喺行嘅 x（弧線左邊）之前幾多（設計單位） */
    hitLead: number;
    /**
     * 鍵盤 focus 標示（D161）：中心位置嗰首歌名下面一條白色短線（U-31；顏色喺 arcList.css），由歌名 x 起，喺碟心下面 `dy`、
     * 長 `length`、粗 `width`（設計單位）
     */
    focusLine: { dy: number; length: number; width: number };
    visible: number;
    fade: { power: number; rest: number; off: number; min: number };
    veil: number;
    titleChars: number;
    /** 拖動要過幾多 CSS px 先當拖（拖過唔當㩒） */
    dragThresholdPx: number;
    /**
     * 接駁位（頭尾相接，最後一首之後）：專輯色嘅點（半徑 dot）+ 隔 gap 之後一條短線（長 length、粗 stroke）；
     * 最淡 minOpacity
     */
    seam: { dot: number; gap: number; length: number; stroke: number; minOpacity: number };
}

/** 設計稿 LOGO：RubberBand logo（圓形標誌 + 字樣）喺碟芯正下方，闊度細到主頁碟右邊出界都見到成個 */
export interface FavouritesLogoLayout {
    width: number;
    centreY: number;
    aspect: number;
}

/**
 * 黑膠兩款碟（設計稿第 21 版補一、補二 DISC_STYLES、PICTURE_RIM；T-119），全部以碟半徑做 1：
 * `hole` = 碟孔（剛好套住中軸）；`grooves` = 坑紋由幾多去到幾多；`edge` = 碟邊冇坑紋嗰圈；
 * 圓標款 `label` = 圓標半徑；圖案款 `cover` = 封面鋪到幾多，外面係深色碟邊 `rim`
 *（fill = 碟邊色、shine = 碟邊上幼光嘅透明度、outline = 封面邊同碟邊嘅線色）
 */
export interface DiscStylesLayout {
    vinylLabel: {
        hole: number;
        label: number;
        grooves: readonly [number, number];
        edge: number;
    };
    pictureDisc: {
        hole: number;
        cover: number;
        grooves: readonly [number, number];
        edge: number;
        rim: { fill: string; shine: number; outline: string };
    };
}

/**
 * 冇封面同封面載入失敗嘅圓標（設計稿第 26 版 BLANK_LABEL、LABEL_WORD、LABEL_WRAP；Functional Spec D196–D200）：
 * 底色 + logo（壓碟上面）+ 一至兩行字（壓碟下面，Lubalin）；logo 同字只會係純黑或者純白。
 * 顏色：`paper` = 米白圓標／米白碟，`dark` = 其他類別嘅黑色圓標，`inkBlack`／`inkWhite` = logo 同字。
 * 以下以圓標半徑做 1：`logo` = 闊、中心 y（負數 = 上面）、圖嘅高 ÷ 闊；`word` = 字底線 y、最大字高、字距、
 * 闊度上限、冇量度時每個字（非中日韓）估幾多個字高；`wrap` = 一行要縮細過 `minScale` 倍就喺最近中間嘅空格
 * 分兩行：行距 = 字高 × `lineGap`，第二行闊度上限 `secondWidth`
 */
export interface BrandLabelLayout {
    paper: string;
    dark: string;
    inkBlack: string;
    inkWhite: string;
    logo: FavouritesLogoLayout;
    word: { y: number; size: number; spacing: number; maxWidth: number; charWidth: number };
    wrap: { minScale: number; lineGap: number; secondWidth: number };
}

/**
 * 唱片壓碟（設計稿第 21 版補一 WEIGHT；T-119、D124）：`radius` = 壓碟半徑（以碟半徑做 1）；
 * `dimGap` = 歌單／歌書暗層個窿比壓碟大幾多（設計單位）；以下以壓碟半徑做 1：`top` = 車床面、
 * `ring` = 進度圈半徑、`ringWidth` = 進度圈線粗、`inlay` = 放 icon 嘅黑色嵌片、`turned` = 車紋幾圈
 */
export interface WeightLayout {
    radius: number;
    dimGap: number;
    top: number;
    ring: number;
    ringWidth: number;
    inlay: number;
    turned: readonly number[];
}

/**
 * 碟面上下撥（T-140；設計稿第 24 版 SWIPE；CSS px = 螢幕上手指郁嘅距離，唔跟舞台縮放）：郁過 `startPx` 先當撥
 *（之前當輕㩒）；放手時撥過 `distancePx`，或者夠快（`velocityPxPerMs`）兼郁過 `minVelocityPx` 就換
 */
export interface SkipLayout {
    startPx: number;
    distancePx: number;
    velocityPxPerMs: number;
    minVelocityPx: number;
}

/**
 * 撥嘅弧線預覽（T-140；設計稿第 24 版 SWIPE_ARC，B2）：中間上下各見 `rows` 行；碟面壓暗 `wash`；字最光 `peak`；
 * icon 線條高 = 字級 × `iconCap`，喺歌號前面 `iconGap`，開始拖時光暗 `iconFrom`。
 * 設計稿 swipeArcPreview() 寫死嘅數：預覽喺撥咗 1 ÷ `showRate` 行之內淡入；`rows` 再多 `reach` 行先淡晒；
 * 離中心多過 `rows` + `edge` 行唔畫；icon 中心喺歌號前面 iconGap 再加 icon 盒 × `iconLead`
 */
export interface SkipPreviewLayout {
    rows: number;
    wash: number;
    peak: number;
    iconCap: number;
    iconGap: number;
    iconFrom: number;
    showRate: number;
    reach: number;
    edge: number;
    iconLead: number;
    /**
     * 壓暗幾大（T-093d；CR-031 D228）：`disc` = 淨係碟面（手機、Duo：弧線喺碟面上）；`stage` = 成個舞台（HomeView
     * HV_SWIPE_WASH：弧線最左喺碟外面淺色底），兩款都喺唱片壓碟留窿
     */
    washScope: SkipWashScope;
}

/** 撥嘅預覽壓暗範圍：碟面｜成個舞台 */
export type SkipWashScope = 'disc' | 'stage';

/** 量字用嘅字重（A-016；設計稿 template.html 嘅 font-weight） */
export interface FontWeights {
    /** 300：slab light（電視時間） */
    light: number;
    /** 400：正常 */
    regular: number;
    /** 500：歌單欄歌名、歌書歌詞 */
    medium: number;
    /** 700：歌名、標題、揀中嗰行 */
    bold: number;
    /** 900：中文碟名 */
    black: number;
}

/** 字型系統（A-016）：而家得字重 */
export interface TypographyLayout {
    weights: FontWeights;
}

/**
 * 摺位（Duo 打開・直設計稿 FOLD_Y、lidLook()）：上面係機蓋、下面係唱盤。`y` = 摺位；摺位下面一條 `shade.height` 高、
 * 由 `shade.opacity` 淡到 0 嘅黑色陰影；摺位上一條 `line.width` 高（以摺位做中線）、`line.opacity` 嘅黑線
 */
export interface FoldLayout {
    y: number;
    shade: { height: number; opacity: number };
    line: { width: number; opacity: number };
}

/**
 * 播緊時機蓋嘅歌資訊卡（Duo 打開・直設計稿 NOW_CARD、nowCard()；跟手機橫向提示頁 CR-025）：左邊正方專輯圖
 *（左邊 `x`、中心 `centreY`、邊長 `cover.size`、圓角、封面圖佔 `cover.art`、落影 translate(dx, dy)、透明度、模糊），
 * 右邊（圖右邊再 `gap`）音量條 + 歌名 + 心形、「播放中：第 nn 首 · 已播 / 全長」、進度線，字最遠去到 `right`。
 * 歌名基線 = centreY − `blockUp` + `songGap`；歌名喺三條音量條（闊 `bars.width`、每條隔 `bars.step`、最高 `bars.height`、
 * 圓角 `bars.corner`）後面 `bars.gap`；放唔落每次縮 `song.step`，最細 `song.minSize`，再唔得先「…」；
 * 心形喺歌名尾 `heart.gap`，歌名右邊留 `heart.room`。meta 基線喺歌名下面 `meta.gap`；進度線喺 meta 下面 `progress.gap`、
 * 高 `progress.height`、底 `progress.trackOpacity`
 */
export interface NowCardLayout {
    x: number;
    right: number;
    centreY: number;
    cover: {
        size: number;
        corner: number;
        art: number;
        shadow: { dx: number; dy: number; opacity: number; blur: number };
    };
    gap: number;
    blockUp: number;
    songGap: number;
    song: { size: number; minSize: number; step: number };
    bars: { width: number; step: number; height: number; gap: number; corner: number };
    heart: { gap: number; room: number };
    meta: { gap: number; size: number; spacing: number };
    progress: { gap: number; height: number; trackOpacity: number };
}

/** 電視縮放擺位（Duo 設計稿 tvFit()）：translate(x, y) scale(scale) */
export interface TvFitLayout extends Point {
    scale: number;
}

/**
 * 歌書歌詞弧線嘅中心行（設計稿 ARC_BASE、ARC_DIR）：中心行喺碟心嘅 `deg`，向下一行角度 × `dir`
 *（Duo 打開・直機蓋 0、1：虛擬碟心喺左邊遠處；手機 180、−1）
 */
export interface ArcFocus {
    deg: number;
    dir: 1 | -1;
}

export interface StageLayout {
    id: LayoutId;
    /** 字重表（`typography.ts`） */
    typography: TypographyLayout;
    /** 主頁嘅碟（圓心、半徑） */
    disc: Point & { r: number };
    /** 轉盤：淺色車床鋁面，碟放上去只見到外面一圈 */
    platter: { r: number };
    /**
     * CD 碟芯（以碟半徑做 1）：透明膠圈外徑、碟孔（= 唱片夾）、銀邊內徑。T-119 之後只畀 CD 開關用；
     * 歌書歌詞嘅右邊界（唱片夾窿）照用 `clear`（設計稿 PLAIN_RIGHT、CLAMP_BAND）
     */
    hub: { clear: number; clamp: number; rim: number };
    /** 黑膠兩款碟（T-119） */
    discStyles: DiscStylesLayout;
    /** 轉盤中軸（鋼針）半徑：剛好穿過黑膠嘅細孔（設計稿第 21 版補一 SPINDLE_PIN；T-119） */
    spindlePin: number;
    /** 唱片壓碟（黑膠嘅 play 掣；T-119） */
    weight: WeightLayout;
    /** Favourites 碟面嘅 logo（以碟半徑做 1）：闊度、中心喺碟芯下面幾遠、圖嘅高 ÷ 闊（T-070；CD 開關） */
    favouritesLogo: FavouritesLogoLayout;
    /** Favourites 碟紅色圓標上嘅 logo（以圓標半徑做 1；設計稿第 21 版補一 FAV_LABEL；T-119） */
    favouritesLabel: FavouritesLogoLayout;
    /** 冇封面同封面載入失敗嘅圓標（T-158；設計稿第 26 版） */
    brandLabel: BrandLabelLayout;
    /**
     * 唱臂：軸心、底座半徑、泊位同落針角度（CR-019 D173：J 位唱臂嘅形狀係預覽座標，喺 `skin/tonearm.ts`；
     * 泊位 = 同一隻唱臂轉去泊位角度）
     */
    arm: Point & {
        base: number;
        parkDeg: number;
        playDeg: number;
        /** 冇 = 手機（J 頭向右）；`left` = 左右反轉再轉 `turnDeg`（Duo 打開・橫右屏，設計稿 bigArm()；CR-030） */
        side?: ArmSide;
        turnDeg?: number;
        /** 唱臂形狀（`skin/tonearm.ts`）嘅縮放；冇 = 1（Duo 設計稿 realistic.js ARM_RS：ARM_SCALE ?? MACHINE_K） */
        scale?: number;
    };
    /**
     * 轉碟時其他碟沿弧線排（設計稿 discPose()、orbitTransform()）：弧線半徑、而家隻碟（轉盤中心）喺弧上嘅角度、
     * 每張隔幾多度、離開轉盤嘅碟嘅大細比例、白紗透明度、字母盤閂埋時每張碟再散開幾多（× stepDeg）；
     * 字母盤打開時見到揀中嗰張前面 `showBefore` 張、後面 `showAfter` 張（再出就淡走）
     */
    orbit: {
        r: number;
        startDeg: number;
        stepDeg: number;
        scale: number;
        veil: number;
        spread: number;
        showBefore: number;
        showAfter: number;
    };
    /** 三粒細掣：半徑、光圈、icon 大細同位置 */
    buttons: {
        r: number;
        ringGap: number;
        ringWidth: number;
        /** 著燈外圈嘅柔光（模糊嗰圈）嘅線粗 */
        glowHaloWidth: number;
        iconSize: number;
        items: readonly (Point & { id: ButtonId })[];
    };
    /**
     * 轉碟旋鈕；`heartHitGap` = ♥ 嘅感應方格離旋鈕邊幾遠（方格由旋鈕邊向外伸，唔同旋鈕重疊）；
     * `turnDeadZone` = 拖動時 pointer 離旋鈕中心少過幾多（× 感應半徑）唔計角度（太近中心，角度會亂跳）；
     * `turnThresholdPx` = 未㩒夠時間，pointer 郁過幾多 CSS px 就當開始擰（即刻開字母盤，S-152）
     */
    knob: Point & { r: number; heartHitGap: number; turnDeadZone: number; turnThresholdPx: number };
    /** 刻度弧：固定由 fromDeg 去到 toDeg；每張專輯一格平均分佈，最尾一格（toDeg）係 ♥ */
    scale: {
        fromDeg: number;
        toDeg: number;
        inner: number;
        outer: number;
        long: number;
        heart: number;
        heartGap: number;
    };
    /**
     * 轉碟時環繞旋鈕嘅字母盤（設計稿 DIAL、DIAL_ALL_UP_TO、DIAL_MAX_LETTERS、DIAL_CLEARANCE、DIAL_DOT、DIAL_MOTION）：
     * 底盤內外半徑、字母半徑、揀中同其他字母嘅字級；`letterRule` = 碟多時嘅字母規則（Functional Spec D28）：
     * 幾多格或以下每格都出字母、最多幾個字母、淨空 = 字母半徑 × clearanceStepDeg 嘅弧長 × clearanceFactor；
     * `dotR` = 冇出字母嗰格嘅細點半徑；`plateFrom`、`keyFrom` = 打開過場嘅起點（底盤 scale、字母嘅半徑同 scale）
     */
    dial: {
        inner: number;
        outer: number;
        letters: number;
        current: number;
        other: number;
        letterRule: {
            allUpTo: number;
            maxLetters: number;
            clearanceStepDeg: number;
            clearanceFactor: number;
        };
        dotR: number;
        plateFrom: number;
        keyFrom: number;
    };
    /** 螺絲；`zoneIndex` 嗰粒（左下）周圍唔放控件 */
    screws: { points: readonly Point[]; zoneIndex: number };
    /** 左上資訊、右上版本號（貼頂組） */
    info: InfoLayout;
    /** 拎住另一隻碟時右上角嘅細唱片機（貼頂組） */
    miniTurntable: MiniTurntableLayout;
    /** 碟名下面嘅歌單欄同碟上面嘅半透明層 */
    heldTracks: HeldTracksLayout;
    /** Preload 旗幟畫面 */
    preload: PreloadLayout;
    /** 歌單同歌書：沿住同碟同心嘅弧線排 */
    arc: { r: number; stepDeg: number };
    /** 歌書歌詞弧線嘅中心行喺碟心邊個角度、向下一行角度加定減；冇 = 手機（180、−1：碟心正左面） */
    arcFocus?: ArcFocus;
    /** 弧線歌單（㩒碟面；T-037） */
    list: ArcListLayout;
    skip: SkipLayout;
    skipPreview: SkipPreviewLayout;
    /** 歌書（㩒 i；T-072）：暗層、曲詞編監、框線 */
    booklet: BookletLayout;
    /** MV 電視（T-060） */
    tv: TvLayout;
    /** 成部電視（連天線、腳）縮放後擺喺邊；冇 = 照 `tv` 原位（Duo 設計稿 TV_FIT；CR-030） */
    tvFit?: TvFitLayout;
    /** 分區（Duo 打開・直）：上機蓋、下唱盤；冇 = 唔分區 */
    fold?: FoldLayout;
    /** 淨空同感應範圍規則（Functional Spec CR-002） */
    clearance: {
        /** 掣（連光圈）同 CD */
        cd: number;
        /** 任何控件同轉盤邊 */
        platter: number;
        /** 細掣（連光圈）同旋鈕刻度 */
        controlGap: number;
        /** 左下螺絲周圍 */
        screwZone: number;
        /** 最細感應範圍（pt）同呢個版面嘅參考闊度（pt）：用嚟將 pt 換算做設計單位 */
        hitPt: number;
        viewportPt: number;
    };
}
