/*
 * 擬真唱臂嘅座標換算（設計稿第 25 版 tonearmReal）。零件全部用設計稿嘅預覽 px 畫，外面包一層 transform：
 * x 同闊度 × PREVIEW_TO_DESIGN；y 以軸心做原點（相對位移）。
 */
import type { Point } from '../../stage/layouts';
import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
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

/** 落影喺畫面方向嘅位移（設計單位；CSS transform）：唱針升起時移遠 */
export const shadowOffset = (lifted: boolean): string => {
    const { x, y } = lifted ? shadow.lifted : shadow.down;
    return `translate(${px(x * PREVIEW_TO_DESIGN)}px, ${px(y * PREVIEW_TO_DESIGN)}px)`;
};

/** CSS 轉動（度） */
export const turn = (deg: number): string => `rotate(${deg}deg)`;
