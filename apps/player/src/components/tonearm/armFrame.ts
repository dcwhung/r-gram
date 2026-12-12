/*
 * 擬真唱臂嘅座標換算（設計稿第 25 版 tonearmReal）。零件全部用設計稿嘅預覽 px 畫，外面包一層 transform：
 * x 同闊度 × PREVIEW_TO_DESIGN；y 以軸心做原點（相對位移）。
 */
import type { ArmSide, Point, SideArmLayout, StageLayout } from '../../stage/layouts';
import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
import { DEG_TO_RAD } from '../../utils/math';
import { px, ratio } from '../svgNumber';
import { PREVIEW_TO_DESIGN } from '../textures/stops';

const SCALE = ratio(PREVIEW_TO_DESIGN);
const { pivot, head, counterweightDeg, shadow } = ARM_SKIN;
const toPivot = `translate(${-pivot.x} ${-pivot.y})`;

/** 唔跟唱臂轉嘅部分（底座、螺絲）：預覽座標 → 設計單位，軸心放喺 `arm` */
export const screenFrame = ({ x, y }: Point): string =>
    `translate(${x} ${y}) scale(${SCALE}) ${toPivot}`;

/**
 * 跟唱臂轉嘅部分：喺轉動組（原點 = 軸心、已經轉咗角度）入面先轉返 −playDeg，
 * 所以播放角度時同設計稿預覽一模一樣，泊位 = 同一隻唱臂轉去泊位角度
 */
export const armFrame = (playDeg: number): string =>
    `scale(${SCALE}) rotate(${-playDeg}) ${toPivot}`;

/** 配重組同軸心帽喺唱臂座標嘅位置 */
export const COUNTERWEIGHT_AT = `translate(${pivot.x} ${pivot.y}) rotate(${counterweightDeg})`;
export const PIVOT_AT = `translate(${pivot.x} ${pivot.y})`;

/** 唱頭座標（唱頭零件同小燈） */
export const HEAD_AT = `translate(${head.x} ${head.y}) rotate(${head.deg})`;

/** 唱臂外層（CR-026 D214）：方向同反轉之後再轉幾多度 */
export interface ArmTurn {
    side: ArmSide;
    turnDeg: number;
}

/** 反向唱臂（D211）：形狀、播放角度跟主畫面 `arm`，軸心、泊位（同有就連縮放）用 `side` 版面嘅 */
export const sideArm = (
    arm: StageLayout['arm'],
    { pivot, parkDeg, scale }: SideArmLayout,
): StageLayout['arm'] => ({
    ...arm,
    x: pivot.x,
    y: pivot.y,
    parkDeg,
    // W-175：HomeView 細唱片機唱臂跟碟嘅比例（設計稿 miniArm() 嘅 HV_SCALE），唔跟大唱臂 0.6
    scale: scale ?? arm.scale,
});

/** 主畫面嘅唱臂：冇外層 */
export const RIGHT_TURN: ArmTurn = { side: 'right', turnDeg: 0 };

const MIRROR: Record<ArmSide, number> = { right: 1, left: -1 };

/** 唱臂形狀冇縮放（手機、細唱片機、橫向提示頁） */
const FULL_SIZE = 1;

/**
 * 外層 transform：軸心、轉 turnDeg、左邊左右反轉，再按 `scale` 縮放唱臂形狀（Duo 版面 `arm.scale`，
 * 設計稿 realistic.js ARM_RS = RS × ARM_SCALE）；主畫面（右、冇轉、冇縮放）= null，DOM 同之前一樣
 */
export const sideFrame = (
    { x, y }: Point,
    { side, turnDeg }: ArmTurn,
    scale = FULL_SIZE,
): string | null =>
    side === 'right' && turnDeg === 0 && scale === FULL_SIZE
        ? null
        : `translate(${x} ${y}) rotate(${turnDeg}) scale(${MIRROR[side] * scale} ${scale})`;

/**
 * 畫面方向嘅位移換算返外層入面嘅方向（D213）：先轉返 −turnDeg，再按方向反轉 x，
 * 咁經過外層之後喺畫面上返到原本嘅位移（落影照舊向左下）
 */
export const sideOffset = ({ x, y }: Point, { side, turnDeg }: ArmTurn): Point => {
    const rad = -turnDeg * DEG_TO_RAD;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return { x: MIRROR[side] * (x * cos - y * sin), y: x * sin + y * cos };
};

/** 落影喺畫面方向嘅位移（設計單位；CSS transform）：唱針升起時移遠；反向唱臂換算返外層入面（D213） */
export const shadowOffset = (lifted: boolean, armTurn: ArmTurn = RIGHT_TURN): string => {
    const { x, y } = sideOffset(lifted ? shadow.lifted : shadow.down, armTurn);
    return `translate(${px(x * PREVIEW_TO_DESIGN)}px, ${px(y * PREVIEW_TO_DESIGN)}px)`;
};

/** CSS 轉動（度） */
export const turn = (deg: number): string => `rotate(${deg}deg)`;
