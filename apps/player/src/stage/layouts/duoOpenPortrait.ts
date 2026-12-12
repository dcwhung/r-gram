import { DESIGN_WIDTH } from '../fitStage';
import { PANE_BASE, PANE_TITLE_MIN_SIZE, preloadFrom, TV_BOX, TV_LEFT, TV_SCALE } from './duoPane';
import { SCREW_INSET } from './phone';
import type { DuoOpenPortraitLayout } from './splitTypes';
import type { ButtonId, NowCardLayout, StageLayout } from './types';

/*
 * Duo 打開・直（CR-030 D220；設計稿 _mockups_/iphone-duo/src/template.html 嘅 DUO_OPEN_PORTRAIT、nowCard()、
 * LID_FADE、lidLook()）：612 × 876 px → 1080 × 1546 單位，一塊畫布：摺位（FOLD_Y）上面係機蓋（碟名、歌名、
 * 分欄歌單欄、細唱片機、版本號、播緊時嘅歌資訊卡），下面係唱盤（碟、唱臂、旋鈕、三粒細掣）。唱片機縮 0.42。
 * 冇列出嘅數字同闔上・直一樣（設計稿 `...DUO_CLOSED`），所以由 PANE_BASE 展開（同 `duoSplit.ts` 一樣做法）。
 * 歌書同 MV 電視喺機蓋表（`duoLid.ts`）。改數值之前先改設計稿並取得確認
 */

/** 打開・直設計舞台高度（設計單位；設計稿 DUO_OPEN_PORTRAIT.H） */
export const DUO_OPEN_PORTRAIT_HEIGHT = 1546;
/** 打開・直闊（CSS px；設計稿 DUO_PX.openPortrait）：用嚟換算 44pt 感應範圍 */
export const OPEN_PORTRAIT_WIDTH_PX = 612;
/** 摺位（設計稿 OPEN_FOLD_Y = 1546 ÷ 2）：上機蓋、下唱盤 */
export const DUO_OPEN_FOLD_Y = DUO_OPEN_PORTRAIT_HEIGHT / 2;

/** 唱盤（唱片機縮 0.42）：組件向下移，上下空位平均（轉盤底離畫面底 81） */
const DISC = { x: 630, y: 1164, r: 294 };
const PLATTER_RADIUS = 301;
/** 唱臂跟 HomeView：軸心按碟縮、左右反轉再轉 39.2°（J 頭向左）；比碟長（× 0.504）；泊位畫面上垂直靠右 */
const ARM = {
    x: 970,
    y: 904,
    base: 46,
    parkDeg: 131.5,
    playDeg: 99.2,
    side: 'left',
    turnDeg: 39.2,
    scale: 0.504,
} as const;
/** 碟疊弧線圓心喺碟正下面（放平，半徑 800），前後嘅碟喺兩邊、唔會過摺位 */
const ORBIT = { r: 800, startDeg: -90, stepDeg: 28.5 } as const;
/** 旋鈕固定喺左下（用戶：善用空間；左下螺絲周圍 ≥ SCREW_ZONE）；刻度由左邊經頂去到右下 */
const KNOB = { x: 215, y: 1360 } as const;
const SCALE_ARC = { fromDeg: 225, toDeg: 382 } as const;
/** 三粒細掣：最底一粒離旋鈕刻度 ≥ CONTROL_GAP；最頂一粒（連光圈）離摺位 76 */
const BUTTON_Y = { booklet: 905, mv: 1035, mode: 1165 } as const satisfies Record<ButtonId, number>;
const SCREW_RIGHT_X = DESIGN_WIDTH - SCREW_INSET;
const SCREW_BOTTOM_Y = DUO_OPEN_PORTRAIT_HEIGHT - SCREW_INSET;
/** 左下（四粒入面第三粒）周圍唔放控件 */
const BOTTOM_LEFT_SCREW = 2;

const paneMini = PANE_BASE.miniTurntable;
/** 細唱片機：頂 203 喺碟名底線下面、底 353 喺拎住碟時嘅歌單欄（360）上面；兩行字照手機高度 260、308 */
const MINI = {
    ...paneMini,
    x: 908,
    y: 278,
    r: 75,
    label: { ...paneMini.label, dy: -18 },
    title: { ...paneMini.title, dy: 30 },
    // 手機 (1608, 512) 相對碟心 (668, −684) × 0.42
    arm: { ...paneMini.arm, pivot: { x: 911, y: 877 } },
};
/** 拎住另一隻碟時碟名停喺細唱片機左邊幾遠（設計稿 info()：MINI.x − MINI.r − 20） */
const MINI_TITLE_GAP = 20;
/** 唱臂喺唱盤：碟名用返全闊（W − 70，同手機）、歌名去到右邊（SONG_FIT.right） */
const TITLE_MARGIN = 70;
const SONG_RIGHT = 1000;

/** 機蓋入面嘅分欄歌單欄：8 行 × 最多 4 欄；欄底離摺位 33；拎住另一隻碟時欄頂讓位畀細唱片機 */
const COLUMN_TOP = 290;
const COLUMN_FOLD_GAP = 33;
const GRID_COLS = 4;

/*
 * 播緊時機蓋嘅歌資訊卡（設計稿 NOW_CARD、nowCard()；跟手機橫向提示頁 CR-025）。NOW_CARD 嘅 label*（碟名・年份細字，
 * 已拎走）同 progress（示範進度）冇用；nowCard() 寫死嘅數：落影 translate(−8 18)、0.28、fShadowL 26；
 * 音量條 rx 2；歌名每次縮 2；meta 字距 1；進度線底 0.07
 */
const NOW_CARD: NowCardLayout = {
    x: 74,
    right: 1006,
    centreY: 480,
    cover: { size: 280, corner: 6, art: 0.72, shadow: { dx: -8, dy: 18, opacity: 0.28, blur: 26 } },
    gap: 44,
    blockUp: 52,
    songGap: 86,
    song: { size: 66, minSize: 44, step: 2 },
    bars: { width: 10, step: 16, height: 44, gap: 18, corner: 2 },
    heart: { gap: 46, room: 80 },
    meta: { gap: 54, size: 28, spacing: 1 },
    progress: { gap: 40, height: 5, trackOpacity: 0.07 },
};

/** 歌書暗底（設計稿 LID_FADE）：頂到機蓋中間 0.8，之後緩出咁淡走，摺位下面 200 先完全冇 */
const LID_FADE = {
    below: 200,
    stops: [
        [0, 0.8],
        [0.4, 0.8],
        [0.55, 0.7],
        [0.7, 0.5],
        [0.85, 0.24],
        [0.95, 0.07],
        [1, 0],
    ],
} as const;

const { info, heldTracks, knob, scale } = PANE_BASE;

/**
 * 打開・直同機蓋（`duoLid.ts`）共用嘅底：設計稿 DUO_OPEN_PORTRAIT 列明嘅數（機蓋由呢度展開，同設計稿 LID_PANEL
 * 由 DUO_OPEN_PORTRAIT 展開一樣；摺位、歌資訊卡、暗底漸變只屬打開・直畫布，唔帶入機蓋）
 */
export const OPEN_PORTRAIT_BASE: StageLayout = {
    ...PANE_BASE,
    id: 'duoOpenPortrait',
    disc: DISC,
    platter: { r: PLATTER_RADIUS },
    arm: ARM,
    orbit: { ...PANE_BASE.orbit, ...ORBIT },
    buttons: {
        ...PANE_BASE.buttons,
        items: PANE_BASE.buttons.items.map((item) => ({ ...item, y: BUTTON_Y[item.id] })),
    },
    knob: { ...knob, ...KNOB },
    scale: { ...scale, ...SCALE_ARC },
    // 四粒：左下放返（用戶），右下照留
    screws: {
        points: [
            { x: SCREW_INSET, y: SCREW_INSET },
            { x: SCREW_RIGHT_X, y: SCREW_INSET },
            { x: SCREW_INSET, y: SCREW_BOTTOM_Y },
            { x: SCREW_RIGHT_X, y: SCREW_BOTTOM_Y },
        ],
        zoneIndex: BOTTOM_LEFT_SCREW,
    },
    info: {
        ...info,
        title: {
            ...info.title,
            maxRight: DESIGN_WIDTH - TITLE_MARGIN,
            rightWhenHeld: MINI.x - MINI.r - MINI_TITLE_GAP,
            // S-905 做法：設計稿碟名縮字冇下限，最長碟名拎住另一隻碟時縮到約 39.4
            minSize: PANE_TITLE_MIN_SIZE,
        },
        song: { ...info.song, maxRight: SONG_RIGHT },
    },
    miniTurntable: MINI,
    // trackGrid()：widthCols 冇 = gridCols；solidHaloFrom 冇 = 全部欄漸變（= 由第 4 欄起，即係冇），歌號冇白邊；
    // 冇 topSong：播緊時機蓋係歌資訊卡，欄只喺字母盤開住或者未揀歌時出，照用 top
    heldTracks: {
        ...heldTracks,
        x: 74,
        right: 1006,
        top: COLUMN_TOP,
        topAway: 360,
        bottomIdle: DUO_OPEN_FOLD_Y - COLUMN_FOLD_GAP,
        bottomOpen: DUO_OPEN_FOLD_Y - COLUMN_FOLD_GAP,
        size: 24,
        pitch: 46,
        number: { ...heldTracks.number, width: 46 },
        grid: {
            rows: 8,
            cols: GRID_COLS,
            widthCols: GRID_COLS,
            colGap: 16,
            solidHaloFrom: GRID_COLS,
            numberHalo: false,
            topSong: COLUMN_TOP,
            // 設計稿淨 floatTop（打開・橫）先飄：欄頂 290 ↔ 360 即時跳（S-938）
            floatTop: false,
        },
    },
    // 弧線歌單（全畫面，用戶揀）：沿唱盤嘅碟排，弧線比碟闊少少；行距同手機一樣（約 89）
    arc: { r: 330, stepDeg: 15.5 },
    preload: preloadFrom(DUO_OPEN_PORTRAIT_HEIGHT, {
        logoY: 673,
        logoWidth: PANE_BASE.preload.logo.width,
        barUp: 280,
        nameUp: 118,
        noticeUp: 74,
    }),
    tvFit: {
        x: TV_LEFT,
        y: DUO_OPEN_PORTRAIT_HEIGHT - TV_BOX.body * TV_SCALE,
        scale: TV_SCALE,
    },
    clearance: { ...PANE_BASE.clearance, viewportPt: OPEN_PORTRAIT_WIDTH_PX },
};

export const DUO_OPEN_PORTRAIT: DuoOpenPortraitLayout = {
    ...OPEN_PORTRAIT_BASE,
    fold: {
        y: DUO_OPEN_FOLD_Y,
        shade: { height: 28, opacity: 0.1 },
        line: { width: 2, opacity: 0.14 },
    },
    nowCard: NOW_CARD,
    lidFade: LID_FADE,
};
