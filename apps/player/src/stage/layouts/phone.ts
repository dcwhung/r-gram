import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../fitStage';
import { circleLeftAt } from '../geometry';
import { PHONE_TV } from './phoneTv';
import type { StageLayout } from './types';
import { PHONE_TYPOGRAPHY } from './typography';

/*
 * 手機直度。數值以已確認嘅設計稿做準：_mockups_/home-turntable/src/template.html（第 17 版，用戶 2026-11-25 確認）嘅常數
 *（DISC、PLATTER、HUB、ARM、ORBIT、BTN、BUTTONS、KNOB、SCALE、DIAL、SCREWS、LIST / ARC）同 info() 入面嘅位置。
 * 改數值之前先改設計稿並取得確認；clearance.test.ts 會驗淨空規則同設計稿嘅量度值。
 */
const DISC = { x: 940, y: 1196, r: 700 };
const PLATTER_RADIUS = 716;
const KNOB_Y = 1784;
const KNOB_RADIUS = 76;
const BUTTON_COLUMN_X = 112;
/** 螺絲離畫面邊（Duo 設計稿 SCREWS 都係 62；B-140） */
export const SCREW_INSET = 62;
/** 唱臂：軸心、底座半徑、泊位角度；播放角度 = J 位主管方向（設計稿第 25 版 ARM_REAL.play；CR-019 D173） */
const ARM = { x: 900, y: 330, base: 92, parkDeg: 176, playDeg: 99.2 } as const;
/*
 * 左上資訊嘅闊度上限：碟名右邊留返同左邊一樣嘅位（T-035 定）；碟名縮字最細 48。
 * 歌名照設計稿第 18 版 SONG_FIT（CR-005 D51）：連後面嘅心形停喺唱臂底座左邊 SONG_ARM_GAP 之外
 *（SONG_FIT.right = ARM.x − ARM.base − 36）；44 → 32 每次縮 2；斷兩行時第二行到 470（泊位嘅唱臂）。
 */
const INFO_X = 70;
const SONG_ARM_GAP = 36;
const TITLE_MIN_SIZE = 48;
/*
 * 細唱片機（T-048）照設計稿第 18 版 MINI 同 miniTurntable()（B-083 ④ 改擺法，設計稿 bcfc0fc）：
 * 「播放中」基線 y + labelDy（−62）、歌名基線 y + titleDy（−14），兩行都喺歌單第一行（歌單頂 330）上面，
 * 所以歌名可以由右邊向左用到 titleLeft（330）。歌名最細縮到同「播放中」一樣大（titleMin），每次縮 titleStep（S-193）。
 * 拎住另一隻碟時碟名停喺細唱片機左邊 MINI_TITLE_GAP 之外（設計稿 info()：MINI.x − MINI.r − 20）。
 */
const MINI = {
    /* CR-026 D212（設計稿第 27 版）：930 → 898，成部向左移，留位俾泊位嘅唱臂喺唱盤右邊（唔出畫面、唔疊唱盤） */
    x: 898,
    y: 322,
    r: 120,
    labelGap: 28,
    hitPad: 300,
    label: { size: 24, dy: -62, spacing: 4 },
    title: { size: 36, dy: -14, minSize: 24, step: 2, left: 330 },
    /*
     * T-124（D139）：「播放中」／「已暫停」／「已播完」前面嘅 icon，照設計稿第 22 版補一 MINI_ICON 同 miniStateIcon()：
     * 高 18、同字隔 10、中心比字嘅 baseline 高 0.36 個字級；▶ 闊 0.86、❚❚ 每條闊 0.3 隔 0.22、■ 邊長 0.86（× 高）
     */
    icon: {
        size: 18,
        gap: 10,
        rise: 0.36,
        play: 0.86,
        bar: 0.3,
        barGap: 0.22,
        stop: 0.86,
        corner: 1.5,
    },
    /*
     * CR-026 D211（設計稿第 27 版 MINI_ARM）：同橫向提示頁一樣：軸心喺碟右上、碟外面 (1608, 512)，
     * 左右反轉（J 頭向左）再轉 40°；播完泊喺 154°
     */
    arm: { pivot: { x: 1608, y: 512 }, turnDeg: 40, parkDeg: 154 },
} as const;
const MINI_TITLE_GAP = 20;

/*
 * 碟款（T-119）照設計稿第 21 版補一、補二 DISC_STYLES 同 PICTURE_RIM：黑膠嘅細孔剛好套住轉盤中軸
 *（SPINDLE_PIN 半徑 16，碟半徑 700 時 ≈ 0.023）；圓標約碟半徑 1/3（同 12 吋黑膠一樣）；
 * 圖案黑膠封面鋪到 0.962，外面一圈深色碟邊（補二：淺色封面喺白色底都見到碟嘅輪廓）
 */
const DISC_STYLES = {
    vinylLabel: { hole: 0.026, label: 1 / 3, grooves: [0.37, 0.955], edge: 0.985 },
    pictureDisc: {
        hole: 0.026,
        cover: 0.962,
        grooves: [0.2, 0.945],
        edge: 0.985,
        rim: { fill: '#1b1b1d', shine: 0.22, outline: '#000' },
    },
} as const;

/*
 * 唱片壓碟（T-119、D124）照設計稿第 21 版補一 WEIGHT：碟半徑 700 時壓碟半徑 ≈ 78，圓標 233，只遮約一成圓標；
 * 歌單／歌書暗層個窿比壓碟大 2，唔會見到一圈
 */
const WEIGHT = {
    radius: 0.112,
    dimGap: 2,
    top: 0.86,
    ring: 0.71,
    ringWidth: 0.085,
    inlay: 0.58,
    turned: [0.8, 0.76, 0.66],
} as const;

/*
 * 有新版本時右上版本號變成嘅掣（T-109）照設計稿第 20 版 UPDATE_PILL。設計稿用 charW 估字闊；
 * app 量真字（components/update-button），所以冇 charW。感應範圍高 122（44pt），向右伸到畫面邊
 */
const UPDATE_BUTTON = {
    size: 26,
    padX: 26,
    h: 58,
    right: 1034,
    midDy: -9,
    stroke: 3,
    hit: 122,
} as const;

/*
 * 碟名下面嘅歌單欄（T-049、B-086）照設計稿第 19 版 TRACKLIST、PANEL_FLOAT。trackPanel() 入面寫死嘅數變成有名常數：
 * 位置條最短 60、每行透明感應範圍闊 right + 20；拖動門檻 6 px 嚟自互動格嘅 pointermove
 */
const HELD_TRACKS = {
    x: 74,
    right: 600,
    top: 330,
    bottomOpen: 1470,
    bottomIdle: 1290,
    size: 28,
    pitch: 66,
    number: { scale: 0.72, width: 56 },
    fade: 100,
    bar: { width: 5, x: 44, minLength: 60 },
    rowReach: 20,
    scrim: { solid: 0, end: DESIGN_WIDTH, opacity: 0.62 },
    dragThresholdPx: 6,
    entrance: { dx: 170, dy: -62 },
    // 第 25 版 TITLE_HALO.fade50、gTitleHalo50（D179）
    halo: { width: 6, colour: '#ffffff', opacity: 0.5 },
    // 設計稿第 26 版補一 COLUMN_NOTE（T-159）：剩位唔夠 size × minChars 就唔出
    note: { size: 22, gap: 16, opacity: 0.55, minChars: 3, fitSpacing: 1 },
} as const;

/*
 * 弧線歌單（T-037）照設計稿第 23 版補四 LIST（focus、rest、number、visible；冇 frame）；listLayer()、dimLayer()
 * 入面寫死嘅數變成有名常數：歌名 x = 歌號 x + 歌號字級 × 1.25 + 18；淡出指數 1.5、
 * 其他行 × 0.62、未有音檔 × 0.5、最淡 0.06；暗層 0.8。歌名約 8 個中文字（設計稿表格、Functional Spec D23）。
 * hitLead：行嘅感應範圍左邊喺弧線左邊之前幾多（設計稿冇感應範圍；T-139 拎走框之後照舊留以前框圓頭嘅位 6 + 88 ÷ 2）
 */
const ARC_LIST = {
    focusSize: 42,
    restSize: 32,
    number: { scale: 0.72, gapEm: 1.25, pad: 18 },
    hitLead: 50,
    // 鍵盤 focus 標示（Functional Spec D161 🅰️；設計稿冇）：中心位置嗰首字下面，碟心下面 dy、長 length、粗 width
    focusLine: { dy: 30, length: 48, width: 4 },
    visible: 4.3,
    fade: { power: 1.5, rest: 0.62, off: 0.5, min: 0.06 },
    veil: 0.8,
    titleChars: 8,
    // 同歌單欄一樣（設計稿互動格嘅拖動門檻）
    dragThresholdPx: 6,
    // 第 20 版 LIST_LOOP（markW、markStroke、dot、gap、minOpacity）
    seam: { dot: 9, gap: 8, length: 230, stroke: 5, minOpacity: 0.45 },
} as const;

/*
 * 碟面上下撥（T-140）照設計稿第 24 版 SWIPE（startPx、distancePx、velocityPxPerMs、minVelocityPx；CSS px）同
 * SWIPE_ARC（rows、wash、peak、iconCap、iconGap、iconFrom）；swipeArcPreview() 寫死嘅數變成有名常數：
 * show = p × 1.6、淡出到 rows + 0.6、rows + 0.5 之外唔畫、icon 中心喺 iconGap + 盒 × 0.36 之前。
 * 字款、半徑、行距、字級、歌號同弧線歌單一樣（arc、list）
 */
const SKIP = { startPx: 10, distancePx: 56, velocityPxPerMs: 0.5, minVelocityPx: 24 } as const;

const SKIP_PREVIEW = {
    rows: 2,
    wash: 0.45,
    peak: 0.95,
    iconCap: 0.7,
    iconGap: 14,
    iconFrom: 0.4,
    showRate: 1.6,
    reach: 0.6,
    edge: 0.5,
    iconLead: 0.36,
    washScope: 'disc',
} as const;

/*
 * 歌書（T-072）照設計稿第 18 版 CREDITS、dimLayer()：曲詞編監 x 74、第一行基線 446、
 * 行距 48、字 24（曲詞編監）同 26（名，喺字右邊 44）；暗層 0.8。第 23 版補四：冇 highlight 框（ARC.frame 拎走）。
 * 名太長設計稿冇畫：縮字最細 20（每次 2），再放唔落先「…」；轉盤上面嘅高度右邊停喺同碟名一樣嘅位
 */
/*
 * 歌書歌詞（T-082）照設計稿第 17、18 版：ARC = { now: 44, other: 32 }、離框嘅行 opacity 0.7 − (|k| − 1) × 0.2（最淡 0.18）；
 * LONG.rim 10（唱片壓碟前面留嘅位）；PLAIN_RIGHT = 唱片夾窿 + 20。PLAIN_LAYOUT = { x: 230, top: 690, bottom: 1650,
 * size: 30 }、PLAIN = { pitch: 1.45, fade: 110, indent: 1 }。nowMin 32 = 冇歌詞嘅提示字級
 */
const BOOKLET_LYRICS = {
    hubGap: 20,
    rim: 10,
    arc: {
        now: 44,
        nowMin: 32,
        other: 32,
        fade: { near: 0.7, step: 0.2, min: 0.18 },
    },
    plain: { x: 230, top: 690, bottom: 1650, size: 30, pitch: 1.45, indentEm: 1, fade: 110 },
    // 暫停時直排（T-141；設計稿第 24 版補一 PAUSE_COLUMN.other）：唱緊嗰句 1，其他 0.7；版面同 plain 一樣
    paused: { other: 0.7 },
    /*
     * 連續捲動（T-135、T-138；設計稿第 23 版補三 ROLL = { maxTravelS: 6, hubGap: 40, visibleSteps: 6 }）：
     * 每列一格，沿弧線（arc.r、arc.stepDeg）；行闊去到唱片壓碟前面再留 hubGap
     */
    roll: {
        maxTravelS: 6,
        hubGap: 40,
        visibleSteps: 6,
    },
} as const;

const BOOKLET = {
    veil: 0.8,
    credits: {
        x: 74,
        y: 446,
        pitch: 48,
        label: 24,
        value: 26,
        valueDx: 44,
        minSize: 20,
        step: 2,
        maxRight: DESIGN_WIDTH - INFO_X,
    },
    lyrics: BOOKLET_LYRICS,
} as const;

/*
 * Preload（T-034）。布料照 _mockups_/r-gram/src/anim.js（v16）嘅 FLAG；logo、進度線同文字照第 18 版 preloadCard()。
 * v16 logo 平放時中心 x = 838 − 240 = 598、闊 640；第 18 版靜止畫面係 540、闊 560：
 * 用第 18 版嘅位同闊度，保留 v16 嘅 58 單位偏移（摺皺會將 logo 拉向旗杆，飄起嚟先喺中間）。
 * 錯誤同重試掣設計稿冇畫：放喺進度線嘅位，同進度線一樣置中，唔撞「R Gram」。
 */
const PRELOAD_CENTRE = DESIGN_WIDTH / 2;
/*
 * logo-full.png（640 × 525）入面英文「RubberBand」字樣嘅左右邊（T-122；設計稿第 21 版 LOGO_WORDMARK）：
 * 圖最底嗰段不透明（alpha ≥ 128）像素由第 4 列去到第 635 列。量一次寫低；flagTagline.node.test 由 PNG 再量來核對
 */
export const LOGO_PNG = { width: 640, height: 525 } as const;
/**
 * 設計稿 FLAG_WAVE.amplitude：logo 同副題上下飄 ±11 單位。播放端係 WebGL 布料（冇直接用呢個數）；
 * 版面測試用佢核對 Preload 錯誤訊息唔撞飄動緊嘅副題（B-165 ②、B-168 ①）
 */
export const FLAG_WAVE_AMPLITUDE = 11;
const WORDMARK_FROM_PX = 4;
const WORDMARK_TO_PX = 635;
const PRELOAD_BAR_Y = 1640;
const PRELOAD = {
    flag: {
        width: 1760,
        height: 2400,
        x: -240,
        y: -240,
        cols: 30,
        rows: 40,
        lightCols: 90,
        lightRows: 120,
        amp: 122,
        focal: 1500,
    },
    logo: { x: PRELOAD_CENTRE, y: 860, width: 560, drift: 58 },
    tagline: {
        size: 28,
        gap: 58,
        wordmark: { from: WORDMARK_FROM_PX / LOGO_PNG.width, to: WORDMARK_TO_PX / LOGO_PNG.width },
    },
    bar: { x: 340, y: PRELOAD_BAR_Y, width: 400, stroke: 4, trackOpacity: 0.25 },
    name: { x: PRELOAD_CENTRE, y: 1802, size: 34, spacing: 2 },
    notice: { x: PRELOAD_CENTRE, y: 1846, size: 22, spacing: 3 },
    failure: {
        message: { x: PRELOAD_CENTRE, y: 1590, size: 30, spacing: 3 },
        retry: {
            x: PRELOAD_CENTRE,
            y: 1680,
            size: 30,
            spacing: 6,
            width: 240,
            height: 76,
            stroke: 3,
            hit: 124,
        },
    },
} as const;

export const PHONE_LAYOUT: StageLayout = {
    id: 'phone',
    typography: PHONE_TYPOGRAPHY,
    disc: DISC,
    platter: { r: PLATTER_RADIUS },
    hub: { clear: 0.16, clamp: 0.118, rim: 0.972 },
    discStyles: DISC_STYLES,
    spindlePin: 16,
    weight: WEIGHT,
    // 設計稿 LOGO（logo-full.png 640 × 525 → 高闊比 0.8203）
    favouritesLogo: { width: 0.36, centreY: 0.46, aspect: 0.8203 },
    // 設計稿第 21 版補一 FAV_LABEL（同一個 logo）
    favouritesLabel: { width: 0.6, centreY: 0.63, aspect: 0.8203 },
    // 設計稿第 26 版 BLANK_LABEL、LABEL_WORD、LABEL_WRAP（T-158）：logo 同 Favourites 圓標一樣大、位置上下倒轉
    brandLabel: {
        paper: '#f4f1ea',
        dark: '#141414',
        inkBlack: '#000000',
        inkWhite: '#ffffff',
        logo: { width: 0.6, centreY: -0.63, aspect: 0.8203 },
        word: { y: 0.66, size: 0.2, spacing: 0, maxWidth: 1.05, charWidth: 0.66 },
        wrap: { minScale: 0.7, lineGap: 1.1, secondWidth: 0.85 },
    },
    arm: ARM,
    /*
     * 設計稿第 22 版補二、補三 ORBIT：碟疊每隻碟同而家隻碟一樣大（scale 1）、每隻隔 56°（全大鄰碟中心離而家隻碟
     * 2 × 1000 × sin 28° ≈ 939 ≥ 700 + 圓標 233）；字母盤開住時見到前 1 隻、後 2 隻
     */
    orbit: {
        r: 1000,
        startDeg: -48,
        stepDeg: 56,
        scale: 1,
        veil: 0.42,
        spread: 0.9,
        showBefore: 1,
        showAfter: 2,
    },
    buttons: {
        r: 44,
        ringGap: 9,
        ringWidth: 3.5,
        // 設計稿 realistic.js buttonReal()（template.html buttonClassic() 一樣）著燈柔光圈 `stroke-width="9"`（fGlow 嗰圈）
        glowHaloWidth: 9,
        iconSize: 52,
        items: [
            { id: 'booklet', x: BUTTON_COLUMN_X, y: 1380 },
            { id: 'mv', x: BUTTON_COLUMN_X, y: 1510 },
            { id: 'mode', x: BUTTON_COLUMN_X, y: 1640 },
        ],
    },
    // 旋鈕喺畫面左邊同轉盤邊嘅正中間：位置由轉盤計出嚟，唔寫死
    knob: {
        x: Math.round(circleLeftAt(DISC, PLATTER_RADIUS, KNOB_Y) / 2),
        y: KNOB_Y,
        r: KNOB_RADIUS,
        heartHitGap: 10,
        // 設計稿冇（佢用㩒一下開關）：真機拖動嘅死區，T-036 定
        turnDeadZone: 0.3,
        // D132：郁過幾多 CSS px 當開始擰（未開即刻開；同歌單拖動門檻一樣，設計稿 TURN_THRESHOLD_PX 6）
        turnThresholdPx: 6,
    },
    scale: {
        fromDeg: 185,
        toDeg: 376.25,
        inner: 92,
        outer: 104,
        long: 112,
        heart: 26,
        heartGap: 18,
    },
    dial: {
        inner: 186,
        outer: 288,
        letters: 237,
        current: 46,
        other: 28,
        // 18 格（17 張 + ♥）時一格 = 11.25°（設計稿 DIAL_CLEARANCE = DIAL.letters × rad(11.25) × 1.3）
        letterRule: { allUpTo: 18, maxLetters: 9, clearanceStepDeg: 11.25, clearanceFactor: 1.3 },
        dotR: 2.2,
        plateFrom: 0.42,
        keyFrom: 0.5,
    },
    screws: {
        // 右下角喺碟底下，見唔到，所以得三粒
        points: [
            { x: SCREW_INSET, y: SCREW_INSET },
            { x: SCREW_INSET, y: DESIGN_HEIGHT - SCREW_INSET },
            { x: DESIGN_WIDTH - SCREW_INSET, y: SCREW_INSET },
        ],
        zoneIndex: 1,
    },
    info: {
        title: {
            x: INFO_X,
            latin: { y: 192, size: 88, spacing: 1 },
            cjk: { y: 188, size: 80, spacing: 4 },
            minSize: TITLE_MIN_SIZE,
            maxRight: DESIGN_WIDTH - INFO_X,
            rightWhenHeld: MINI.x - MINI.r - MINI_TITLE_GAP,
        },
        year: { x: 74, y: 244, size: 29, spacing: 6 },
        rule: { gap: 22, y: 234, length: 98, width: 3.5 },
        song: {
            x: 128,
            y: 318,
            size: 44,
            minSize: 32,
            step: 2,
            maxRight: ARM.x - ARM.base - SONG_ARM_GAP,
            lift: 22,
            pitch: 38,
            secondRight: 470,
        },
        bars: {
            x: 74,
            step: 13,
            width: 8,
            height: 30,
            corner: 1.5,
            lift: 2,
            levels: [0.72, 1, 0.5],
            // 第 21 版 EQ.low、EQ.high（D129）
            low: 0.28,
            high: 1,
        },
        heart: { gap: 46, size: 50, rise: 0.364, stroke: 2.6, haloOpacity: 0.55 },
        track: { x: 74, y: 368, size: 22, spacing: 3 },
        // 設計稿第 26 版補一 NOTE（用戶揀 B，T-159）：簡介喺歌名下面、「第 nn 首」行向下移 pitch；字距 1、顏色 soft
        note: { x: 74, y: 368, size: 24, spacing: 1, pitch: 38 },
        // Favourites 碟：原本嗰隻碟（設計稿 infoParts() 嘅 from：歌單 y 368、字級 22、字距 2）；
        // 播緊時設計稿冇畫，放喺「第 nn 首」行下面一行（行距同歌名兩行之間嘅 38 相若）
        origin: { x: 74, y: 368, size: 22, spacing: 2, belowTrack: 36 },
        // 歌單開住（設計稿 infoParts() st.list）：框入面嗰首嘅歌號，slab 32、喺歌名第一行基線上面 2
        listNumber: { x: 74, size: 32, lift: 2 },
        version: { x: 1008, y: 118, size: 22, spacing: 3 },
        update: UPDATE_BUTTON,
    },
    miniTurntable: MINI,
    heldTracks: HELD_TRACKS,
    preload: PRELOAD,
    arc: { r: 556, stepDeg: 9.2 },
    list: ARC_LIST,
    skip: SKIP,
    skipPreview: SKIP_PREVIEW,
    booklet: BOOKLET,
    tv: PHONE_TV,
    clearance: { cd: 16, platter: 40, controlGap: 40, screwZone: 120, hitPt: 44, viewportPt: 390 },
};
