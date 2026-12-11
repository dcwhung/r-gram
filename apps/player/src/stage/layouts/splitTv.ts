import { DESIGN_WIDTH } from '../fitStage';
import { SPLIT, SPLIT_WIDTH_PX } from './duoSplit';
import { PHONE_LAYOUT } from './phone';
import { tvSkinK } from './skin/tv';
import { SIDE_TV_SKIN } from './skin/tvSide';
import { TV_PARTS } from './skin/tvParts';
import type { TvLayout } from './tvTypes';
import type { StageLayout } from './types';

/*
 * Duo 打開・橫嘅 MV 電視（CR-030 D220、T-091f；共用決定 #3：電視佔滿左右兩屏；W-150 用戶揀 B）：
 * 設計稿 SPLIT_TV（= LID_PANEL 嘅側板電視，H 755）：機身 1080 × 755 喺舞台 (0, 0)（TV_FIT 0, 0, 1）；
 * 冇天線同腳；控件喺右邊直板；MV 資訊喺片下面嘅黑邊。外觀喺 `skin/tvSide.ts`（預覽 px），
 * 呢度係換算咗嘅設計單位（× k）：片、旋鈕、掣嘅位置同感應範圍（44pt 用 876 px 計）
 */

const { tv: phoneTv } = PHONE_LAYOUT;
const k = tvSkinK(DESIGN_WIDTH);
const { glass, panel, knobs, buttons } = SIDE_TV_SKIN;

/** 片嗰欄（Tv 嘅 `glass`：tvPicture 取佢嘅闊、上下置中）：玻璃入面減兩邊留位 */
const PICTURE_COLUMN = {
    x: (glass.at.x + glass.picture.x) * k,
    y: glass.at.y * k,
    w: glass.picture.w * k,
    h: glass.shape.h * k,
};

/** 旋鈕縮咗：刻度盤半徑（手機 dialR + rim）= 刻度盤 × 0.72 × k；邊同手機一樣比例 */
const dialOuter = TV_PARTS.dial.r * knobs.scale * k;
const rim = (phoneTv.knobs.rim * dialOuter) / (phoneTv.knobs.dialR + phoneTv.knobs.rim);

const SIDE_TV: TvLayout = {
    ...phoneTv,
    x: 0,
    y: 0,
    w: DESIGN_WIDTH,
    h: SPLIT.height,
    // 設計稿 tvRise：translateY(1090) → 0（同手機）
    rise: phoneTv.rise,
    glass: PICTURE_COLUMN,
    knobs: {
        ...phoneTv.knobs,
        x: (panel.at.x + knobs.x) * k,
        volumeY: (panel.at.y + knobs.ys.volume) * k,
        seekY: (panel.at.y + knobs.ys.seek) * k,
        dialR: dialOuter - rim,
        rim,
        faceScale: knobs.scale,
    },
    buttons: {
        y: (panel.at.y + buttons.y) * k,
        xs: buttons.xs.map((x) => (panel.at.x + x) * k),
        faceScale: buttons.scale,
    },
};

export const SPLIT_TV: StageLayout = {
    ...PHONE_LAYOUT,
    id: 'splitTv',
    tv: SIDE_TV,
    // 44pt：舞台闊 1080 單位 = 876 px（設計稿 tvHit）
    clearance: { ...PHONE_LAYOUT.clearance, viewportPt: SPLIT_WIDTH_PX },
};
