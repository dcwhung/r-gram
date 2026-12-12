import { DESIGN_WIDTH } from '../fitStage';
import { PHONE_TV } from './phoneTv';
import { tvSkinK } from './skin/tv';
import { SQUARE_TV_SKIN } from './skin/tvSquare';
import { TV_PARTS } from './skin/tvParts';
import type { TvLayout } from './tvTypes';

/*
 * HomeView 正面控制板款 MV 電視（CR-031 D229、T-093f；設計稿 template.html HV_TV_BODY = { w 1080, y 0, bare }、
 * realistic.js HV_TV_LAYOUT）：機身 1080 × 1080 填滿正方形舞台（tvFit 0, 0, 1）；冇右邊旋鈕板，顯像管闊到成個黑色面板；
 * 下面銀色部份：進度線、LED + MV + 歌名 + 時間、深色凹板（兩粒旋鈕並排、喇叭柵、▶ ❚❚ ■）。
 * 外觀喺 `skin/tvSquare.ts`（預覽 px），呢度係換算咗嘅設計單位（× k）；44 CSS px 用 544 px 計（SQUARE.clearance）
 */

const k = tvSkinK(DESIGN_WIDTH);
const { glass, strip, knobs, buttons } = SQUARE_TV_SKIN;

/** 片嗰欄（Tv 嘅 `glass`：tvPicture 取佢嘅闊、上下置中）：玻璃入面嘅片 */
const PICTURE_COLUMN = {
    x: (glass.at.x + glass.picture.x) * k,
    y: glass.at.y * k,
    w: glass.picture.w * k,
    h: glass.shape.h * k,
};

/** 旋鈕縮咗：刻度盤半徑（dialR + rim）= 刻度盤 × 0.8 × k；邊同手機一樣比例 */
const dialOuter = TV_PARTS.dial.r * knobs.scale * k;
const rim = (PHONE_TV.knobs.rim * dialOuter) / (PHONE_TV.knobs.dialR + PHONE_TV.knobs.rim);
const [volumeX = 0, seekX = 0] = knobs.xs;

/** 字基線（設計稿 rowY + 4.9）；LED 喺行中心 */
const textY = (strip.rowY + strip.baselineDy) * k;

export const SQUARE_TV: TvLayout = {
    ...PHONE_TV,
    x: 0,
    y: 0,
    w: DESIGN_WIDTH,
    h: DESIGN_WIDTH,
    // 設計稿 tvRise：translateY(1090) → 0（同手機）
    rise: PHONE_TV.rise,
    glass: PICTURE_COLUMN,
    knobs: {
        ...PHONE_TV.knobs,
        x: volumeX * k,
        seekX: seekX * k,
        volumeY: knobs.y * k,
        seekY: knobs.y * k,
        dialR: dialOuter - rim,
        rim,
        faceScale: knobs.scale,
    },
    strip: {
        lineX: strip.lineX * k,
        lineY: strip.lineY * k,
        lineW: strip.lineW * k,
        textY,
        led: { x: strip.ledX * k, dy: -strip.baselineDy * k },
        mv: { x: strip.mv.x * k, size: strip.mv.size * k },
        title: { ...PHONE_TV.strip.title, x: strip.title.x * k, size: strip.title.size * k },
        time: { size: strip.time.size * k, spacing: strip.time.spacing * k },
    },
    buttons: { y: buttons.y * k, xs: buttons.xs.map((x) => x * k) },
};
