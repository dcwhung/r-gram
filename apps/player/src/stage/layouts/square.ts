import { DEG_TO_RAD, RAD_TO_DEG } from '../../utils/math';
import { DESIGN_WIDTH } from '../fitStage';
import { preloadFrom } from './duoPane';
import { PHONE_LAYOUT } from './phone';
import { SQUARE_TV } from './squareTv';
import type {
    ButtonId,
    InfoLayout,
    MiniTurntableLayout,
    PreloadLayout,
    StageLayout,
} from './types';

/*
 * HomeView 正方形（CR-031 D225–D228；P-7）。數值以已確認嘅設計稿 _mockups_/home-view/src/template.html script 頂嘅
 * HV_* 常數做準（1080 × 1080 單位，螢幕 544 × 544 CSS px）。字級用 HV_TYPE「建議」一欄（遠距離，D226），行距、弧線每行
 * 角度同上下見幾多行照設計稿 applyType() 嘅公式計（比例照手機）。冇列出嘅數字同手機一樣，所以由 PHONE_LAYOUT 展開。
 * 歌書曲詞編監右下（T-093e）；電視（T-093f）= 正面控制板款（`squareTv.ts`），佔成個舞台。
 * 改數值之前先改設計稿並取得確認
 */

/** 正方形舞台高度（設計單位；設計稿 W／H，P-7 共用決定 #2；S-953） */
export const SQUARE_DESIGN_HEIGHT = 1080;
/** 螢幕闊（CSS px；設計稿 HV_SCREEN_PX，R-11 模擬器量度值，未經真機驗證）：用嚟換算 44 CSS px 感應範圍 */
export const SQUARE_WIDTH_PX = 544;

/** 遠距離字級（設計稿 HV_TYPE「建議」一欄；碟名照手機） */
const FAR_TYPE = {
    sub: 34,
    song: 52,
    songMin: 40,
    meta: 30,
    note: 30,
    panel: 28,
    miniLabel: 28,
    miniTitle: 40,
    listFocus: 36,
    listRest: 26,
    lyricNow: 36,
    lyricOther: 26,
    plain: 26,
    creditLabel: 21,
    creditValue: 24,
    dialCurrent: 52,
    dialOther: 34,
    version: 28,
    appName: 40,
    tagline: 32,
} as const;

const phone = PHONE_LAYOUT;
const { info: phoneInfo, booklet: phoneBooklet } = phone;

/** 碟、轉盤（設計稿 HV_DISC、HV_PLATTER_R）：碟喺左邊控件同右邊唱臂中間 */
const DISC = { x: 575, y: 640, r: 350 };
const PLATTER_RADIUS = 358;
/** 碟、細唱片機唱臂對手機版嘅比例（設計稿 HV_SCALE = 350 / 700） */
const MACHINE_SCALE = DISC.r / phone.disc.r;
/** 唱臂（設計稿 HV_ARM；P-7 共用決定 #6）：J 頭向左、軸心右上；泊位喺畫面上垂直向下；唱臂 × 0.6 比碟長 */
const ARM = {
    x: 980,
    y: 330,
    base: 55,
    parkDeg: 131.5,
    playDeg: 99.2,
    side: 'left',
    turnDeg: 39.2,
    scale: 0.6,
} as const;
const ORBIT_RADIUS = 500;
/** 旋鈕喺左下角、細掣下面（HV_KNOB）；刻度由左上經頂去到右下（HV_SCALE_ARC：左邊同下面冇位） */
const KNOB = { x: 140, y: 950 } as const;
const SCALE_ARC = { fromDeg: 245, toDeg: 380 } as const;
/** 三粒細掣（HV_COLUMN_X、HV_BUTTON_Y） */
const BUTTON_X = 100;
const BUTTON_Y = { booklet: 460, mv: 580, mode: 700 } as const satisfies Record<ButtonId, number>;
/** 螺絲離畫面邊（HV_SCREW_INSET）：左上、右上、右下；左下角係旋鈕 */
const SCREW_INSET = 40;
const SCREW_FAR = DESIGN_WIDTH - SCREW_INSET;
/**
 * 冇螺絲同控件共用一角：淨空規則（screwZone）驗離控件最近嗰粒（左上，喺細掣一列上面）；
 * 其他兩粒更遠（square.test 逐粒驗）
 */
const NEAREST_SCREW = 0;

/** 左上資訊（連版本號）整組上移（HV_INFO_DY）；歌名連心形右界（HV_SONG_RIGHT：唱臂底座左邊） */
const INFO_DY = -72;
const SONG_RIGHT = 900;
/** 版本掣右邊（HV_UPDATE_PILL_RIGHT；手機 1034）：上移之後同右上螺絲一樣高，收入螺絲左邊 */
const UPDATE_PILL_RIGHT = 1016;
/** 碟名縮字下限：設計稿冇下限，最長碟名拎住另一隻碟時縮到約 37.7（S-905 做法；手機 48 會截短） */
const TITLE_MIN_SIZE = 37;
/** 拎住另一隻碟時碟名停喺細唱片機左邊幾遠（設計稿 info()：MINI.x − MINI.r − 20） */
const MINI_TITLE_GAP = 20;

/** 歌單欄（HV_PANEL）：喺細掣右邊；字母盤開住時停喺字母盤上面；位置條喺歌號左邊 22（HV_PANEL_BAR_GAP） */
const PANEL = { x: 200, right: 500, top: 258, bottomOpen: 650, bottomIdle: 800 } as const;
const PANEL_BAR_GAP = 22;
const PANEL_BAR_X = PANEL.x - PANEL_BAR_GAP;

/** 弧線歌單、歌書歌詞（HV_ARC）：半徑；弧線最高去到 topY（左上資訊下面），見幾多行由佢計 */
const ARC_RADIUS = 378;
const ARC_TOP_Y = 340;
/** 設計稿 applyType() 嘅角度同行數取一個小數位 */
const TENTHS = 10;
/** 直身一欄（HV_PLAIN）同唱片夾窿之間（HV_PLAIN_HUB_GAP；手機 20） */
const PLAIN = { x: 185, top: 330, bottom: 1040 } as const;
const PLAIN_HUB_GAP = 12;
/**
 * 歌書曲詞編監（HV_CREDITS；CR-031 D227）：一欄靠右下，最長嗰行右邊、最後一行基線都離邊 pad（同左上碟名 x 70 一樣）
 */
const CREDITS_PAD = 70;
/**
 * 名太長（設計稿冇畫）：標籤左邊最遠去到邊。見得到嘅最低一列弧線歌詞（離中心 4.8 格，y ≈ 940）右邊 ≈ 634，
 * 再留 clearance.controlGap 40 ≈ 674，取 685 留少少餘地（bookletClearance.test 用最長嘅名驗 ≥ controlGap）
 */
const CREDITS_MIN_LEFT = 685;

/** 上下撥預覽（HV_SWIPE_WASH；T-093d，D228）：弧線最左喺碟外面（淺色底），所以成個舞台壓暗（手機淨係碟面 0.45） */
const SWIPE_WASH = 0.62;

/** Preload（HV_PRELOAD）：logo、進度線、App 名同「歌迷自製 非官方」喺正方形入面重新排 */
const PRELOAD = { logoW: 460, logoY: 420, barY: 830, nameY: 930, noteY: 978 } as const;

const roundTenth = (value: number) => Math.round(value * TENTHS) / TENTHS;
const shift = (y: number) => y + INFO_DY;

/** 行距 ÷ 字級照手機（設計稿 HV_TYPE_PITCH、HV_SONG_TWO_LINES：歌名兩行 38/32、22/32、50/32；簡介 38/24；歌單欄 66/28） */
const PER_SIZE = {
    songPitch: phoneInfo.song.pitch / phoneInfo.song.minSize,
    songLift: phoneInfo.song.lift / phoneInfo.song.minSize,
    metaGap: (phoneInfo.track.y - phoneInfo.song.y) / phoneInfo.song.minSize,
    note: phoneInfo.note.pitch / phoneInfo.note.size,
    origin: phoneInfo.origin.belowTrack / phoneInfo.track.size,
    panel: phone.heldTracks.pitch / phone.heldTracks.size,
    /** 弧線沿弧行距 ÷ 字級（HV_ARC.pitchPerSize：手機 556 × 9.2° ÷ 32） */
    arc: (phone.arc.r * phone.arc.stepDeg * DEG_TO_RAD) / phone.list.restSize,
} as const;

/** 弧線每行角度（行距跟其他行字級）同上下最多見幾多行（唔疊左上資訊；設計稿 applyType()） */
const ARC_STEP = roundTenth(((PER_SIZE.arc * FAR_TYPE.listRest) / ARC_RADIUS) * RAD_TO_DEG);
const ARC_ROWS = roundTenth((Math.asin((DISC.y - ARC_TOP_Y) / ARC_RADIUS) * RAD_TO_DEG) / ARC_STEP);

/** 「第 nn 首」行、簡介、原本嗰隻碟（設計稿 NOTE.y = SONG_FIT.y + round(songMin × metaGap)，再上移） */
const TRACK_Y = shift(phoneInfo.song.y + Math.round(FAR_TYPE.songMin * PER_SIZE.metaGap));

const phoneMini = phone.miniTurntable;
/** 細唱片機（HV_MINI）；反向唱臂軸心 = 手機相對碟心嘅位移 × HV_SCALE + HomeView 碟心（P-7 #5） */
const MINI: MiniTurntableLayout = {
    ...phoneMini,
    x: 900,
    y: 250,
    r: 100,
    label: { ...phoneMini.label, size: FAR_TYPE.miniLabel },
    title: { ...phoneMini.title, size: FAR_TYPE.miniTitle, minSize: FAR_TYPE.miniLabel },
    arm: {
        ...phoneMini.arm,
        // W-175：設計稿 miniArm() 嘅 armScale = HV_SCALE（唔係大唱臂 0.6）
        scale: MACHINE_SCALE,
        pivot: {
            x: DISC.x + (phoneMini.arm.pivot.x - phone.disc.x) * MACHINE_SCALE,
            y: DISC.y + (phoneMini.arm.pivot.y - phone.disc.y) * MACHINE_SCALE,
        },
    },
};

const { title, song } = phoneInfo;

/** 左上資訊：歌名兩行、歌號行跟遠距離字級；版本號同版本掣跟住上移（用戶 2026-12-12） */
const INFO: InfoLayout = {
    ...phoneInfo,
    title: {
        ...title,
        latin: { ...title.latin, y: shift(title.latin.y) },
        cjk: { ...title.cjk, y: shift(title.cjk.y) },
        minSize: TITLE_MIN_SIZE,
        rightWhenHeld: MINI.x - MINI.r - MINI_TITLE_GAP,
    },
    year: { ...phoneInfo.year, y: shift(phoneInfo.year.y), size: FAR_TYPE.sub },
    rule: { ...phoneInfo.rule, y: shift(phoneInfo.rule.y) },
    song: {
        ...song,
        y: shift(song.y),
        size: FAR_TYPE.song,
        minSize: FAR_TYPE.songMin,
        maxRight: SONG_RIGHT,
        lift: Math.round(FAR_TYPE.songMin * PER_SIZE.songLift),
        pitch: Math.round(FAR_TYPE.songMin * PER_SIZE.songPitch),
    },
    track: { ...phoneInfo.track, y: TRACK_Y, size: FAR_TYPE.meta },
    note: {
        ...phoneInfo.note,
        y: TRACK_Y,
        size: FAR_TYPE.note,
        pitch: Math.round(FAR_TYPE.note * PER_SIZE.note),
    },
    // 設計稿冇畫播緊時原本嗰隻碟：行距跟字級按手機比例
    origin: {
        ...phoneInfo.origin,
        y: TRACK_Y,
        size: FAR_TYPE.meta,
        belowTrack: Math.round(FAR_TYPE.meta * PER_SIZE.origin),
    },
    listNumber: { ...phoneInfo.listNumber, size: FAR_TYPE.songMin },
    version: { ...phoneInfo.version, y: shift(phoneInfo.version.y), size: FAR_TYPE.version },
    update: { ...phoneInfo.update, right: UPDATE_PILL_RIGHT },
};

/**
 * Preload 失敗（設計稿冇畫；D230 跟手機排法：提示 + 重試掣）：進度線去 App 名得 100 單位（手機 162），照手機離進度線嘅
 * 距離重試掣會壓住「R Gram」（T-093g）。所以重試掣喺進度線嘅位，提示喺佢上面 80 單位（離重試掣外框 42，同手機 52 相近）；
 * 感應範圍照手機 124 單位（544 px 螢幕 ≈ 62 CSS px ≥ 44）
 */
const FAILURE_MESSAGE_ABOVE_BAR = 80;

/** Preload：位置跟 HV_PRELOAD；字用遠距離字級 */
const preloadBase = preloadFrom(SQUARE_DESIGN_HEIGHT, {
    logoY: PRELOAD.logoY,
    logoWidth: PRELOAD.logoW,
    barUp: SQUARE_DESIGN_HEIGHT - PRELOAD.barY,
    nameUp: SQUARE_DESIGN_HEIGHT - PRELOAD.nameY,
    noticeUp: SQUARE_DESIGN_HEIGHT - PRELOAD.noteY,
});
const PRELOAD_LAYOUT: PreloadLayout = {
    ...preloadBase,
    tagline: { ...preloadBase.tagline, size: FAR_TYPE.tagline },
    name: { ...preloadBase.name, size: FAR_TYPE.appName },
    notice: { ...preloadBase.notice, size: FAR_TYPE.meta },
    failure: {
        message: { ...preloadBase.failure.message, y: PRELOAD.barY - FAILURE_MESSAGE_ABOVE_BAR },
        retry: { ...preloadBase.failure.retry, y: PRELOAD.barY },
    },
};

const { lyrics, credits: phoneCredits } = phoneBooklet;
/** 曲詞編監行距、名離標籤、縮字下限跟字級按手機比例（設計稿 HV_TYPE_PITCH.credit 48 / 26、labelGapPerSize 44 / 24） */
const CREDITS = {
    ...phoneCredits,
    x: DESIGN_WIDTH - CREDITS_PAD,
    y: SQUARE_DESIGN_HEIGHT - CREDITS_PAD,
    label: FAR_TYPE.creditLabel,
    value: FAR_TYPE.creditValue,
    pitch: Math.round((FAR_TYPE.creditValue * phoneCredits.pitch) / phoneCredits.value),
    valueDx: Math.round((FAR_TYPE.creditLabel * phoneCredits.valueDx) / phoneCredits.label),
    minSize: Math.round((FAR_TYPE.creditValue * phoneCredits.minSize) / phoneCredits.value),
    bottomRight: { minLeft: CREDITS_MIN_LEFT },
};
/**
 * 弧線歌詞上下見幾多格（同歌單一樣由 topY 計，設計稿 ROLL.visibleSteps 4.8）。W-176（用戶 2026-12-12「按情況決定」）：
 * 有單曲簡介（D201）「第 nn 首」行移低一行，4.8 嘅零碎格捲動時會掂到，上面淨見整數格；CR-031 D231：左上四行
 *（Favourites 單曲有簡介，D203）上面再少一行（同 Duo 打開・橫歌書 aboveLowered 一樣做法）
 */
const ROLL_ROWS = {
    above: ARC_ROWS,
    below: ARC_ROWS,
    aboveNote: Math.floor(ARC_ROWS),
    aboveLowered: Math.floor(ARC_ROWS) - 1,
};
/** 直身一欄頂跟左上資訊移低（W-176 第 2 點）：簡介 =「第 nn 首」行移低嘅簡介行距；原本嗰隻碟 = 佢喺「第 nn 首」行下面嘅距離 */
const PLAIN_INFO_DROP = { note: INFO.note.pitch, origin: INFO.origin.belowTrack };

export const SQUARE: StageLayout = {
    ...phone,
    id: 'square',
    disc: DISC,
    platter: { r: PLATTER_RADIUS },
    arm: ARM,
    orbit: { ...phone.orbit, r: ORBIT_RADIUS },
    buttons: {
        ...phone.buttons,
        items: phone.buttons.items.map((item) => ({ ...item, x: BUTTON_X, y: BUTTON_Y[item.id] })),
    },
    knob: { ...phone.knob, ...KNOB },
    scale: { ...phone.scale, ...SCALE_ARC },
    dial: { ...phone.dial, current: FAR_TYPE.dialCurrent, other: FAR_TYPE.dialOther },
    screws: {
        points: [
            { x: SCREW_INSET, y: SCREW_INSET },
            { x: SCREW_FAR, y: SCREW_INSET },
            { x: SCREW_FAR, y: SQUARE_DESIGN_HEIGHT - SCREW_INSET },
        ],
        zoneIndex: NEAREST_SCREW,
    },
    info: INFO,
    miniTurntable: MINI,
    heldTracks: {
        ...phone.heldTracks,
        ...PANEL,
        size: FAR_TYPE.panel,
        pitch: Math.round(FAR_TYPE.panel * PER_SIZE.panel),
        bar: { ...phone.heldTracks.bar, x: PANEL_BAR_X },
        // 設計稿 W-107：每行透明範圍由位置條起，唔遮左邊三粒細掣（T-093c）
        hitLeft: PANEL_BAR_X,
    },
    preload: PRELOAD_LAYOUT,
    arc: { r: ARC_RADIUS, stepDeg: ARC_STEP },
    list: {
        ...phone.list,
        focusSize: FAR_TYPE.listFocus,
        restSize: FAR_TYPE.listRest,
        visible: Math.min(phone.list.visible, ARC_ROWS),
    },
    skipPreview: { ...phone.skipPreview, wash: SWIPE_WASH, washScope: 'stage' },
    booklet: {
        ...phoneBooklet,
        credits: CREDITS,
        lyrics: {
            ...lyrics,
            hubGap: PLAIN_HUB_GAP,
            arc: { ...lyrics.arc, now: FAR_TYPE.lyricNow, other: FAR_TYPE.lyricOther },
            plain: { ...lyrics.plain, ...PLAIN, size: FAR_TYPE.plain, infoDrop: PLAIN_INFO_DROP },
            roll: {
                ...lyrics.roll,
                visibleSteps: Math.min(lyrics.roll.visibleSteps, ARC_ROWS),
                rows: ROLL_ROWS,
            },
        },
    },
    // 正面控制板款電視（T-093f；HV_TV_BODY）：1080 × 1080 佔成個舞台
    tv: SQUARE_TV,
    tvFit: { x: 0, y: 0, scale: 1 },
    clearance: { ...phone.clearance, viewportPt: SQUARE_WIDTH_PX },
};
