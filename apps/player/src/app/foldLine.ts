import type { StageFit } from '../stage/fitStage';

/** 置中：上下兩邊各一半 */
const HALF = 2;

/**
 * Duo 打開・直摺位線嘅 y（舞台單位；開放問題 v1.37 ④ PM 建議）：機蓋貼頂、唱盤貼底，比設計比例高時多出嚟嘅
 * 高度平均分落摺位上下；安全區唔對稱時對螢幕（連上下延伸）正中，但唔會比設計稿 `foldY` 更貼近機蓋
 *（下限 foldY）或者唱盤（上限 foldY + extraUnits）。真機量咗（U-39）再調
 */
export const foldLineY = (fit: StageFit, foldY: number): number => {
    const screenCentre = (fit.heightUnits + fit.bleedBottom - fit.bleedTop) / HALF;
    return Math.min(foldY + fit.extraUnits, Math.max(foldY, screenCentre));
};
