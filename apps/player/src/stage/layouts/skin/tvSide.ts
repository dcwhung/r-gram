/*
 * Duo 打開・橫嘅側板電視（CR-030 D220、T-091f；W-150 用戶揀 B）嘅擬真外觀：設計稿 _mockups_/iphone-duo 嘅
 * realistic.js `SIDE_TV_LAYOUT`、`setupSideTv`、`tvSetRealSide`、`tvSidePanel`、`tvScreenInfo`、`tvGlassRealHv`。
 * 規則同手機電視（`tv.ts`）一樣：預覽 px（原點 = 機身左上），元件包 scale(k)，k = tv.w ÷ w；
 * 落影 dx 寫正數（畫嘅時候 shadowX 反轉）。同手機一樣嘅數直接由 `TV_SKIN`、`TV_PARTS` 攞
 */
import { ratio } from '../../../components/svgNumber';
import type { InsetSpec } from '../../../components/textures/realFilters';
import { DESIGN_WIDTH } from '../../fitStage';
import { SPLIT } from '../duoSplit';
import { type BarrelSpec, TV_SKIN } from './tv';
import { TV_PARTS } from './tvParts';

/**
 * 機身：闊同手機（預覽 px），高跟所在舞台比例（設計稿 TV_ASPECT：打開・橫 SPLIT.H ÷ UNIT_W；
 * 打開・直機蓋 FOLD_Y ÷ UNIT_W，T-167a）。高度唔同嘅只係玻璃、米色框、直板嘅高（setupSideTv）
 */
const W = TV_SKIN.w;
/** 黑色面板縮入；米色框外邊（左上）同右邊界；米色框闊（手機 12） */
const FRONT_INSET = 8;
const SCREEN = { x: 13, y: 13, right: 262 };
const BEZEL_WIDTH = 6.5;
/** 畫面同玻璃左右留位（設計稿 TV_PICTURE_PAD） */
const PICTURE_PAD = 8;
const PICTURE_ASPECT = 9 / 16;

const screenW = SCREEN.right - SCREEN.x;
/** 米色框外邊嘅高（機身高 h，預覽 px） */
const screenHOf = (h: number) => h - FRONT_INSET * 2 - (SCREEN.y - FRONT_INSET) * 2;

const barrelOf = (w: number, h: number, rest: readonly [number, number, number, number]) => {
    const [bulgeX, bulgeY, corner, cornerH] = rest;
    return { w, h, bulgeX, bulgeY, corner, cornerH } satisfies BarrelSpec;
};

const glassShapeOf = (screenH: number) =>
    barrelOf(screenW - BEZEL_WIDTH * 2, screenH - BEZEL_WIDTH * 2, [2.4, 5.5, 24, 22]);

type Picture = { x: number; y: number; w: number; h: number };

/** 片（玻璃座標）：玻璃闊 − 兩邊留位、16:9、上下置中 */
const pictureOf = (glassShape: BarrelSpec): Picture => {
    const pictureW = glassShape.w - PICTURE_PAD * 2;
    return {
        x: PICTURE_PAD,
        y: (glassShape.h - pictureW * PICTURE_ASPECT) / 2,
        w: pictureW,
        h: pictureW * PICTURE_ASPECT,
    };
};

/** 米色框、光邊、內斜面、玻璃底（同手機 TV_SKIN.bezel 一樣嘅結構；光邊幼啲、玻璃底線幼啲） */
const bezelOf = (screenH: number) => ({
    ...TV_SKIN.bezel,
    at: { x: SCREEN.x, y: SCREEN.y },
    shape: barrelOf(screenW, screenH, [1.4, 3, 22, 21]),
    edge: {
        ...TV_SKIN.bezel.edge,
        shape: barrelOf(screenW - 2, screenH - 2, [1.4, 3, 21.5, 20.5]),
        width: 1.2,
    },
    lip: {
        ...TV_SKIN.bezel.lip,
        shape: barrelOf(screenW - BEZEL_WIDTH, screenH - BEZEL_WIDTH, [2, 4.5, 23, 21]),
        at: { x: BEZEL_WIDTH / 2, y: BEZEL_WIDTH / 2 },
    },
    back: { ...TV_SKIN.bezel.back, width: 2 },
});

/** 畫面四邊微彎嘅遮罩（tvGlassRealHv：跟片計） */
const edgeMasks = (picture: Picture) => {
    const [x0, x1] = [picture.x - 1.7, picture.x + picture.w + 1.3];
    const [y0, y1] = [picture.y - 3.3, picture.y + picture.h + 3.5];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const r = ratio;
    return [
        {
            d: `M${r(x0)} ${r(y0)}H${r(x1)}V${r(y0 + 7.4)}Q${r(cx)} ${r(y0)} ${r(x0)} ${r(y0 + 7.4)}z`,
            fill: '#0c0c0d',
        },
        {
            d: `M${r(x0)} ${r(y1)}H${r(x1)}V${r(y1 - 7.6)}Q${r(cx)} ${r(y1 - 0.2)} ${r(x0)} ${r(y1 - 7.6)}z`,
            fill: '#0a0a0b',
        },
        {
            d: `M${r(x0)} ${r(y0)}H${r(x0 + 4.2)}Q${r(x0 + 0.4)} ${r(cy)} ${r(x0 + 4.2)} ${r(y1 - 0.2)}H${r(x0)}z`,
            fill: '#0b0b0c',
        },
        {
            d: `M${r(x1)} ${r(y0)}H${r(x1 - 4.2)}Q${r(x1 - 0.4)} ${r(cy)} ${r(x1 - 4.2)} ${r(y1 - 0.2)}H${r(x1)}z`,
            fill: '#0b0b0c',
        },
    ];
};

/** 柔光同反光線跟玻璃闊高拉長（手機玻璃 249 × 218.3）：頂兩條、底一條（貼玻璃底）、左邊一條 */
const glassOf = (screenH: number) => {
    const glassShape = glassShapeOf(screenH);
    const picture = pictureOf(glassShape);
    const wide = `scale(${ratio(glassShape.w / TV_SKIN.glass.shape.w)} 1)`;
    const tall = `scale(1 ${ratio(glassShape.h / TV_SKIN.glass.shape.h)})`;
    const bottomGleam = `translate(0 ${ratio(glassShape.h - TV_SKIN.glass.shape.h)}) ${wide}`;
    const gleamTransforms = [wide, wide, bottomGleam, tall];
    return {
        ...TV_SKIN.glass,
        at: { x: SCREEN.x + BEZEL_WIDTH, y: SCREEN.y + BEZEL_WIDTH },
        shape: glassShape,
        picture,
        edgeMasks: edgeMasks(picture),
        spec: { ...TV_SKIN.glass.spec, transform: wide },
        gleams: TV_SKIN.glass.gleams.map((gleam, i) => ({
            ...gleam,
            transform: gleamTransforms[i],
        })),
    };
};

/** 右邊直板（tvSidePanel）：落影、黑框、光邊、內光暗同手機控制板一樣；上面旋鈕凹板，中間喇叭柵 */
const PANEL_AT = { x: 268, y: SCREEN.y };
const PANEL_CORNER = 8;
const GRILLE = { top: 114, bottom: 192, pitch: 5.5 };
const PANEL_PAD = 9;
const PANEL_W = 353 - PANEL_AT.x;
const PLATE_GROW = 4;

/** 直板（高 = 機身高 − 上下留位，見 `sideTvSkin`） */
const PANEL = {
    at: PANEL_AT,
    w: PANEL_W,
    corner: PANEL_CORNER,
    shadow: TV_PARTS.panel.shadow,
    frames: TV_PARTS.panel.frames.map((frame) => ({ ...frame, corner: PANEL_CORNER + frame.grow })),
    insets: TV_PARTS.panel.insets,
    plate: {
        x: PANEL_PAD - PLATE_GROW,
        y: 6,
        w: PANEL_W - PANEL_PAD * 2 + PLATE_GROW * 2,
        h: 98,
        r: 5,
        fill: '#121315',
        inset: { dx: 0, dy: 1.6, blur: 2, color: '#000000', opacity: 0.7 } satisfies InsetSpec,
        stroke: { color: 'rgba(255,255,255,.18)', width: 0.6 },
    },
    grille: {
        x: PANEL_PAD,
        w: PANEL_W - PANEL_PAD * 2,
        slots: Array.from(
            { length: Math.ceil((GRILLE.bottom - GRILLE.top) / GRILLE.pitch) },
            (_, i) => GRILLE.top + i * GRILLE.pitch,
        ),
        slot: TV_PARTS.panel.grille.slot,
        shine: TV_PARTS.panel.grille.shine,
        shineOpacity: TV_PARTS.panel.grilleShineOpacity,
    },
};

/** 唔跟高度嘅部分 */
const SIDE_TV_FIXED = {
    w: W,
    /** 機身圓角（= 實機畫面圓角 26 px 換算） */
    corner: 15.6,
    /** 外殼：內光暗、外邊同手機一樣；一條內線（縮入 3.2、圓角 − 2.5） */
    shell: {
        insets: TV_SKIN.shell.insets,
        edge: TV_SKIN.shell.edge,
        line: { inset: 3.2, cornerLess: 2.5, color: 'rgba(255,255,255,.85)', width: 0.7 },
    },
    /** 黑色面板（成部機，四角跟機身） */
    front: {
        inset: FRONT_INSET,
        corner: 10,
        edge: { color: '#000', width: 0.7 },
        insets: [
            { dx: 0, dy: 3.4, blur: 5, color: '#000000', opacity: 1 },
            { dx: 2.4, dy: 0, blur: 4, color: '#000000', opacity: 0.8 },
            { dx: 0, dy: -1.2, blur: 0, color: '#ffffff', opacity: 0.09 },
        ] satisfies readonly InsetSpec[],
    },
    /** 兩粒旋鈕（直板座標）：上下疊、縮 0.72 */
    knobs: { x: 31.8, ys: { volume: 31, seek: 79 }, scale: 0.72 },
    /** 旋鈕右邊嘅 icon（直板座標相對旋鈕中心；向上 dy）、縮 0.85、顏色 */
    knobIcon: { dx: 23, dy: { volume: 6, seek: 4 }, scale: 0.85, color: '#d9d6cc' },
    /** ▶ ❚❚ ■（直板座標）一行冇底色，掣再縮 0.8 */
    buttons: { xs: [15.5, 42.5, 69.5], y: 212, scale: 0.8 },
    /** MV 資訊（tvScreenInfo）：片下面嘅黑邊，由片底向下量；字細過手機 25% */
    info: {
        inset: 14,
        rowDown: 9,
        titleDown: 23,
        lineDown: 30,
        size: { mv: 7.5, title: 11.25, time: 6.75 },
        /** 字嘅基線 = 行中心 + 字級 × 0.36 */
        baseline: 0.36,
        led: 2,
        ledHalo: { grow: 1.2, opacity: 0.6, std: 1.5 },
        ledGap: 4,
        mv: { color: '#e6efe0', opacity: 0.85 },
        time: { color: '#e6efe0', opacity: 0.7, spacing: 0.8 },
        title: { color: '#f4f8ef', opacity: 0.92 },
        line: { h: 1.2, rx: 0.6, track: '#ffffff', trackOpacity: 0.18 },
    },
} as const;

/** 側板電視嘅外觀，按所在舞台嘅高度（設計單位：打開・橫 755、打開・直機蓋 773）生成 */
export const sideTvSkin = (stageHeight: number) => {
    const h = (W * stageHeight) / DESIGN_WIDTH;
    const screenH = screenHOf(h);
    return {
        ...SIDE_TV_FIXED,
        h,
        bezel: bezelOf(screenH),
        glass: glassOf(screenH),
        panel: { ...PANEL, h: h - PANEL_AT.y * 2 },
    };
};

export type SideTvSkin = ReturnType<typeof sideTvSkin>;

/** 打開・橫（1080 × 755）嘅側板電視（T-091f） */
export const SIDE_TV_SKIN = sideTvSkin(SPLIT.height);

const SKINS = new Map<number, SideTvSkin>([[SPLIT.height, SIDE_TV_SKIN]]);

/**
 * 一部側板電視嘅外觀（T-167f）：機身高（設計單位，`TvLayout.h` = 所在舞台高）決定玻璃、米色框、直板嘅高：
 * 打開・橫 755 = SIDE_TV_SKIN，打開・直機蓋 773。同一個高度只生成一次
 */
export const sideSkinOf = ({ h }: { h: number }): SideTvSkin => {
    const known = SKINS.get(h);
    if (known) return known;
    const skin = sideTvSkin(h);
    SKINS.set(h, skin);
    return skin;
};
