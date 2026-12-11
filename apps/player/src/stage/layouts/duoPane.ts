import { DESIGN_WIDTH } from '../fitStage';
import { circleLeftAt } from '../geometry';
import { PHONE_LAYOUT, SCREW_INSET } from './phone';
import type { ButtonId, PreloadLayout, StageLayout } from './types';

/*
 * iPhone Duo 闔上・直（CR-030 D220）。數值以已確認嘅設計稿 _mockups_/iphone-duo/src/template.html 嘅 DUO_CLOSED 做準
 *（426 × 612 px → 1080 × 1552 單位）；冇列出嘅數字同手機一樣（設計稿 makeEngine() 用手機預設值），所以由 PHONE_LAYOUT 展開。
 * 唱片機（碟、轉盤、唱臂、碟疊）跟畫面高度縮 MACHINE_K；旋鈕、細掣、字唔縮（感應範圍 ≥ 44pt）。
 * 打開・橫兩屏（`duoSplit.ts`）由共用嘅底 PANE_BASE 出發。改數值之前先改設計稿並取得確認
 */

/** 闔上・直畫面高度（設計單位；闊度固定 1080；B-140） */
export const DUO_PANE_HEIGHT = 1552;
/** 闔上・直畫面闊（CSS px；設計稿 DUO_PX.closed）：用嚟換算 44pt 感應範圍 */
export const PANE_WIDTH_PX = 426;
/** 唱片機縮放：1552 ÷ 1920 ≈ 0.81 */
export const MACHINE_K = 0.81;

const DISC = { x: 967, y: 966, r: 567 };
const PLATTER_RADIUS = 580;
const KNOB_Y = 1416;
/** 唱臂：軸心上移咗，泊位 176 → 170（唱臂短咗，唱頭會撞歌名後面嘅心形） */
const ARM = { x: 935, y: 265, base: 75, parkDeg: 170 } as const;
/** 碟名（縮字）停喺唱臂底座左邊幾遠（設計稿 TITLE_RIGHT = ARM.x − base − 60；真字型比估計闊） */
const TITLE_ARM_GAP = 60;
/** 三粒細掣（中心距照舊 130）：最底嗰粒離旋鈕刻度 ≥ CONTROL_GAP、離左下螺絲 ≥ SCREW_ZONE */
const BUTTON_Y = { booklet: 1056, mv: 1186, mode: 1316 } as const satisfies Record<
    ButtonId,
    number
>;

const phone = PHONE_LAYOUT;
const phoneMini = phone.miniTurntable;
/** 拎住另一隻碟時碟名停喺細唱片機左邊幾遠（同手機：MINI.x − MINI.r − 20） */
const MINI_TITLE_GAP = phoneMini.x - phoneMini.r - phone.info.title.rightWhenHeld;

/** 細唱片機縮細兼上移（用戶揀 A）：唔疊手上嗰隻碟；唱臂軸心 = 手機 (668, −684) 相對碟心 × MACHINE_K */
const MINI = {
    ...phoneMini,
    x: 908,
    y: 292,
    r: 90,
    label: { ...phoneMini.label, dy: -32 },
    title: { ...phoneMini.title, dy: 16 },
    arm: { ...phoneMini.arm, pivot: { x: 1508, y: 412 } },
};

/** 電視（連天線同腳）縮放：0.92 時 ▶ ❚❚ ■ 嘅感應範圍約 44pt（設計稿 TV_SCALE） */
export const TV_SCALE = 0.92;
/** 手機電視原本大細（設計稿 TV_BOX）：機身 900 + 腳 92；天線最高 340 */
export const TV_BOX = { body: 992, antenna: 340 } as const;
/** 縮放後嘅電視喺畫面正中（左右） */
export const TV_LEFT = (DESIGN_WIDTH - DESIGN_WIDTH * TV_SCALE) / 2;

/** Preload 擺位（設計稿 PRELOAD）：logo 中心高度同闊度；進度線、App 名、說明由畫面底向上量 */
export interface PreloadPlace {
    logoY: number;
    logoWidth: number;
    barUp: number;
    nameUp: number;
    noticeUp: number;
}

/** 由手機 Preload 換位；錯誤訊息同重試掣設計稿冇畫，跟手機同進度線嘅相對位置 */
export const preloadFrom = (height: number, place: PreloadPlace): PreloadLayout => {
    const { preload } = phone;
    const barY = height - place.barUp;
    const fromBar = (phoneY: number) => barY + phoneY - preload.bar.y;
    return {
        ...preload,
        logo: { ...preload.logo, y: place.logoY, width: place.logoWidth },
        bar: { ...preload.bar, y: barY },
        name: { ...preload.name, y: height - place.nameUp },
        notice: { ...preload.notice, y: height - place.noticeUp },
        failure: {
            message: { ...preload.failure.message, y: fromBar(preload.failure.message.y) },
            retry: { ...preload.failure.retry, y: fromBar(preload.failure.retry.y) },
        },
    };
};

/**
 * 闔上・直同打開・橫兩屏（`duoSplit.ts`）共用嘅底：設計稿 DUO_CLOSED 列明嘅數。
 * 打開・橫由呢度展開（同設計稿 SPLIT_* 由 DUO_CLOSED 展開一樣）
 */
export const PANE_BASE: StageLayout = {
    ...phone,
    id: 'duoPane',
    disc: DISC,
    platter: { r: PLATTER_RADIUS },
    // 唱臂形狀跟唱片機縮（設計稿 realistic.js ARM_RS = RS × MACHINE_K）；播放角度同手機
    arm: { ...phone.arm, ...ARM, scale: MACHINE_K },
    orbit: { ...phone.orbit, r: 810 },
    buttons: {
        ...phone.buttons,
        items: phone.buttons.items.map((item) => ({ ...item, y: BUTTON_Y[item.id] })),
    },
    // 同手機一樣：旋鈕喺畫面左邊同轉盤邊嘅正中間（離底都係 136）
    knob: {
        ...phone.knob,
        x: Math.round(circleLeftAt(DISC, PLATTER_RADIUS, KNOB_Y) / 2),
        y: KNOB_Y,
    },
    // 右下角喺碟底下，見唔到，所以得三粒（設計稿 SCREWS 預設）
    screws: {
        points: [
            { x: SCREW_INSET, y: SCREW_INSET },
            { x: SCREW_INSET, y: DUO_PANE_HEIGHT - SCREW_INSET },
            { x: DESIGN_WIDTH - SCREW_INSET, y: SCREW_INSET },
        ],
        zoneIndex: 1,
    },
    // 歌名（設計稿 SONG_FIT.right 772）同手機一樣：唱臂縮細咗，用手機公式會令歌名伸入唱臂底下
    info: {
        ...phone.info,
        title: {
            ...phone.info.title,
            maxRight: ARM.x - ARM.base - TITLE_ARM_GAP,
            rightWhenHeld: MINI.x - MINI.r - MINI_TITLE_GAP,
        },
    },
    miniTurntable: MINI,
    // 歌單欄底跟細掣上移：第一粒細掣上面 90；旋鈕上面 314
    heldTracks: { ...phone.heldTracks, bottomIdle: 966, bottomOpen: 1102 },
    preload: preloadFrom(DUO_PANE_HEIGHT, {
        logoY: 676,
        logoWidth: phone.preload.logo.width,
        barUp: 280,
        nameUp: 118,
        noticeUp: 74,
    }),
    // 弧線歌單同歌書：半徑 = 碟半徑 × 0.794（同手機 556 ÷ 700），每行角度加大，行距同手機一樣（約 89）
    arc: { r: 450, stepDeg: 11.4 },
    booklet: {
        ...phone.booklet,
        lyrics: {
            ...phone.booklet.lyrics,
            plain: { ...phone.booklet.lyrics.plain, bottom: 1282 },
        },
    },
    // 電視貼底，同手機一樣（設計稿 TV_FIT）
    tvFit: { x: TV_LEFT, y: DUO_PANE_HEIGHT - TV_BOX.body * TV_SCALE, scale: TV_SCALE },
    clearance: { ...phone.clearance, viewportPt: PANE_WIDTH_PX },
};

/*
 * 闔上・直自己嘅補充（T-166b；打開・橫冇唱臂喺左屏、歌書另有一份表，唔用；碟名下限打開・橫左屏同歌書另外用，S-905）：
 * - 碟名縮字下限：設計稿 info() 冇下限，最長碟名六格（LONGEST_ALBUM_TITLES）「We Are RubberBand (Greatest Hits)」
 *   縮到 38.6 仍然成個顯示；手機 48 會截短
 * - 歌名第二行：設計稿用手機預設 470，但唱臂軸心上移、泊位 170 之後，第二行去到 470 時心形會疊住泊位嘅臂管
 *  （「歌名好長 + 唱臂喺泊位」話唔會遮住）；按淨空規則（clearance.test）收到 400
 * - 歌書弧線：設計稿 booklet() 冇 LYRIC_ROWS，上下各 3 行（LYRICS 7 行、LYRIC_NOW 3）；手機 6 行會出畫面右邊、撞曲詞編監
 */
/** 碟名縮字下限（打開・橫左屏同歌書都用，S-905） */
export const PANE_TITLE_MIN_SIZE = 38;
const SONG_SECOND_RIGHT = 400;
const LYRIC_ROWS_EACH_SIDE = 3;

const { info, booklet } = PANE_BASE;

export const DUO_PANE: StageLayout = {
    ...PANE_BASE,
    info: {
        ...info,
        title: { ...info.title, minSize: PANE_TITLE_MIN_SIZE },
        song: { ...info.song, secondRight: SONG_SECOND_RIGHT },
    },
    booklet: {
        ...booklet,
        lyrics: {
            ...booklet.lyrics,
            roll: { ...booklet.lyrics.roll, visibleSteps: LYRIC_ROWS_EACH_SIDE },
        },
    },
};
