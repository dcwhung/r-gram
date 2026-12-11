import { fitSplitStage } from './fitSplitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';
import { PANE_SCALE, SPLIT } from './layouts/duoSplit';
import { paneFit } from './paneFit';

/** iPhone Duo 打開・橫（876 × 612 px），上下各留少少安全區 */
const STAGE = fitSplitStage(876, 612, { top: 8, bottom: 6 });

/*
 * T-091c（CR-030）：兩屏各用自己嘅 1080 × 1552 座標（設計稿 pane()：viewBox 0 0 1080 1552，
 * 縮 PANE_SCALE 擺喺 SPLIT.left／SPLIT.right）。屏入面嘅元件讀屏自己嘅縮放同高度
 */
describe('paneFit', () => {
    it('should shrink one design unit of the pane by PANE_SCALE', () => {
        expect(paneFit(STAGE, 'right').unit).toBeCloseTo(STAGE.unit * PANE_SCALE, 10);
    });

    it('should give the pane the closed-portrait height with no extra height', () => {
        const pane = paneFit(STAGE, 'left');
        expect(pane.heightUnits).toBe(DUO_PANE_HEIGHT);
        expect(pane.extraUnits).toBe(0);
    });

    it.each(['left', 'right'] as const)(
        'should start the %s pane at its x on the stage',
        (side) => {
            const pane = paneFit(STAGE, side);
            expect(pane.offsetX).toBeCloseTo(STAGE.offsetX + SPLIT[side].x * STAGE.unit, 10);
            expect(pane.offsetY).toBe(STAGE.offsetY);
        },
    );

    // 暗層、模糊層要蓋到螢幕邊：舞台嘅延伸（連屏底同舞台底之間嗰少少）換算做屏嘅單位
    it('should carry the stage bleed over into pane units', () => {
        const pane = paneFit(STAGE, 'right');
        expect(pane.bleedTop).toBeCloseTo(STAGE.bleedTop / PANE_SCALE, 10);
        expect(pane.bleedBottom).toBeCloseTo(
            (STAGE.bleedBottom + SPLIT.height - SPLIT.pane.height) / PANE_SCALE,
            10,
        );
    });
});
