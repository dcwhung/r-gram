import { designFit, fitPaneStage, type StageFit } from '../stage/fitStage';
import { DUO_OPEN_FOLD_Y, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { foldLineY } from './foldLine';

/** 打開・直舞台：比設計高 `extra` 單位，上下延伸 `bleed` */
const tallFit = (extra: number, bleedTop = 0, bleedBottom = 0): StageFit => ({
    ...designFit(DUO_OPEN_PORTRAIT_HEIGHT),
    heightUnits: DUO_OPEN_PORTRAIT_HEIGHT + extra,
    extraUnits: extra,
    bleedTop,
    bleedBottom,
});

/*
 * T-167b（開放問題 v1.37 ④ PM 建議）：Duo 打開・直摺位線對螢幕正中。機蓋貼頂、唱盤貼底，比例啱嘅時候多出嚟嘅
 * 高度平均分落摺位上下；安全區唔對稱時對螢幕（連延伸）正中，但唔會比設計稿更貼近機蓋或者唱盤
 */
describe('foldLineY', () => {
    it('should keep the fold of the mockup when the screen has the design ratio', () => {
        expect(foldLineY(designFit(DUO_OPEN_PORTRAIT_HEIGHT), DUO_OPEN_FOLD_Y)).toBe(773);
        expect(foldLineY(fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT), DUO_OPEN_FOLD_Y)).toBe(
            773,
        );
    });

    it('should split the extra height evenly above and below the fold', () => {
        expect(foldLineY(tallFit(200), DUO_OPEN_FOLD_Y)).toBe(873);
        expect(foldLineY(tallFit(200, 30, 30), DUO_OPEN_FOLD_Y)).toBe(873);
    });

    it('should centre the fold on the whole screen when the safe areas differ', () => {
        // 螢幕由 −60 去到 1746 + 20：正中 = (1746 + 20 − 60) ÷ 2
        expect(foldLineY(tallFit(200, 60, 20), DUO_OPEN_FOLD_Y)).toBe(853);
    });

    it('should never bring the fold closer to the lid or the turntable than the mockup', () => {
        expect(foldLineY(tallFit(100, 300, 0), DUO_OPEN_FOLD_Y)).toBe(773);
        expect(foldLineY(tallFit(100, 0, 300), DUO_OPEN_FOLD_Y)).toBe(873);
        expect(foldLineY({ ...designFit(1546), bleedTop: 40 }, DUO_OPEN_FOLD_Y)).toBe(773);
    });
});
