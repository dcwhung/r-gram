/**
 * 鍵盤 focus 圈（B-026）：畫喺零件上面（唔會俾零件遮一半），平時冇線（樣式由各零件 CSS 喺 `:focus-visible` 加）。
 * `non-scaling-stroke`：線粗以螢幕像素計，唔跟舞台縮放（3 個舞台單位喺 390pt 手機上只有約 1px）。
 * 唔收 pointer：㩒嘅仍然係下面嘅感應圓
 */
export const FocusRing = ({ cx, cy, r }: { cx: number; cy: number; r: number | string }) => (
    <circle
        data-part="focus-ring"
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        pointerEvents="none"
        vectorEffect="non-scaling-stroke"
    />
);
