/*
 * 由設計稿抄過嚟嘅細部零件（唱頭、配重、軸心帽）：每個 SVG 元素一行資料，`<Shapes>` 照畫。
 * 數值係設計稿嘅預覽 px（零件自己嘅座標），抄嘅時候一個字都唔改，方便同設計稿逐行對
 */
interface ShapeStyle {
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    strokeOpacity?: number;
    strokeLinecap?: 'round';
    opacity?: number;
    transform?: string;
}

export type ShapeSpec = ShapeStyle &
    (
        | { tag: 'rect'; x: number; y: number; width: number; height: number; rx?: number }
        | { tag: 'circle'; cx?: number; cy?: number; r: number }
        | { tag: 'ellipse'; cx: number; cy: number; rx: number; ry: number }
        | { tag: 'path'; d: string }
    );
