/*
 * HomeView 正面控制板款 MV 電視（CR-031 D229、T-093f）嘅擬真外觀：設計稿 _mockups_/home-view 嘅 realistic.js
 * `HV_TV_LAYOUT`、`layoutTvHomeView`、`tvSetReal`、`tvGlassReal`、`tvControlPlate`（第 4–7 稿；用戶 2026-12-10
 * 「要似附圖」、「將右邊 control 同下面 control 合併」）。規則同手機電視（`tv.ts`）一樣：預覽 px（原點 = 機身左上），
 * 元件包 scale(k)，k = tv.w ÷ w；落影 dx 寫正數（畫嘅時候 shadowX 反轉）。同手機一樣嘅數直接由 `TV_SKIN`、`TV_PARTS` 攞
 */
import { type BarrelSpec, TV_SKIN, type TvBodySkin, type TvShadow } from './tv';
import { stretchedGlass } from './tvGlassStretch';
import { TV_PARTS } from './tvParts';

/** 機身正方形（366.2 × 366.2；× ≈ 2.95 = 1080）；四角貼實螢幕（第 7 稿 corner 0） */
const SIZE = TV_SKIN.w;
const CORNER = 0;
/** 黑色部份加高（第 7 稿：236 → 250.6），銀色部份收窄 */
const FRONT = { x: 9.8, y: 9.4, w: 347, h: 250.6 };
/** 顯像管（邊框、玻璃）闊高加幾多：闊到成個面板，高跟面板 */
const SCREEN_GROW = { w: 63.4, h: 3.6 };
/** 手機電視嘅畫面（TV_SCREEN.picture，玻璃座標）：x、闊 */
const PHONE_PICTURE = { x: 4.7, w: 239 };
const PICTURE_ASPECT = 9 / 16;
/** 第三行深色凹板 */
const PLATE = { x: 20, y: 300, w: 326, h: 54, r: 9 };
const PLATE_MID = PLATE.y + PLATE.h / 2;
/** 喇叭柵：x 起、闊、幾多條、離凹板上下 */
const GRILLE = { x: 182, w: 30, slats: 6, pad: 10 };

const grow = (shape: BarrelSpec): BarrelSpec => ({
    ...shape,
    w: shape.w + SCREEN_GROW.w,
    h: shape.h + SCREEN_GROW.h,
});

const { bezel, glass } = TV_SKIN;

/** 玻璃：闊高加 screenGrow；畫面闊 + screenGrow.w、16:9、上下置中 */
const squareGlass = () => {
    const shape = grow(glass.shape);
    const w = PHONE_PICTURE.w + SCREEN_GROW.w;
    const h = w * PICTURE_ASPECT;
    const picture = { x: PHONE_PICTURE.x, y: (shape.h - h) / 2, w, h };
    return stretchedGlass({ at: glass.at, shape, picture });
};

const BODY: TvBodySkin = {
    w: SIZE,
    h: SIZE,
    corner: CORNER,
    shell: {
        ...TV_SKIN.shell,
        // 內線圓角 = max(0, 機身圓角 − 縮入 × 0.8 …)：機身冇圓角，內線都冇
        lines: TV_SKIN.shell.lines.map((line) => ({ ...line, corner: CORNER })),
    },
    front: { ...TV_SKIN.front, box: { ...FRONT, corner: TV_SKIN.front.box.corner } },
};

export const SQUARE_TV_SKIN = {
    ...BODY,
    bezel: {
        ...bezel,
        shape: grow(bezel.shape),
        edge: { ...bezel.edge, shape: grow(bezel.edge.shape) },
        lip: { ...bezel.lip, shape: grow(bezel.lip.shape) },
    },
    glass: squareGlass(),
    /** 第一行進度線；第二行 LED（cx）+ MV + 歌名 + 時間（右邊 timeX），字基線 = rowY + baselineDy */
    strip: {
        lineX: 25.4,
        lineW: 316,
        lineY: 268,
        rowY: 285,
        timeX: 341,
        ledX: 31,
        baselineDy: 4.9,
        mv: { x: 40.7, size: 12.6 },
        title: { x: 64.5, size: 14 },
        time: { size: 10.6, spacing: 1.3 },
    },
    /** 第三行深色凹板（同手機旋鈕板一樣嘅材質）：落影淺啲 */
    plate: {
        box: PLATE,
        shadow: { dx: 1.5, dy: 3, std: 2, color: 'rgba(0,0,0,.6)' } satisfies TvShadow,
        frames: TV_PARTS.panel.frames,
        insets: TV_PARTS.panel.insets,
    },
    /** 兩粒旋鈕（音量、快轉／倒轉）喺凹板左邊並排，縮 0.8 */
    knobs: { xs: [46, 124], y: PLATE_MID, scale: 0.8 },
    /** 旋鈕右邊嘅 icon：右 dx、向上 dy，唔縮 */
    knobIcon: { dx: 27, dy: { volume: 4, seek: 4 }, scale: 1, color: '#d9d6cc' },
    /** 喇叭柵：直坑（黑）+ 右邊一條光線 */
    grille: {
        xs: Array.from(
            { length: GRILLE.slats },
            (_, i) => GRILLE.x + (i * GRILLE.w) / (GRILLE.slats - 1),
        ),
        y: PLATE.y + GRILLE.pad,
        h: PLATE.h - GRILLE.pad * 2,
        slat: TV_PARTS.panel.grille.slot,
        shine: TV_PARTS.panel.grille.shine,
        shineOpacity: TV_PARTS.panel.grilleShineOpacity,
    },
    /** ▶ ❚❚ ■ 喺凹板右邊（唔縮） */
    buttons: { xs: [246, 285, 324], y: PLATE_MID },
} as const;

export type SquareTvSkin = typeof SQUARE_TV_SKIN;
