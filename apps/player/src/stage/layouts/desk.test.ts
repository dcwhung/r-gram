import { DESIGN_WIDTH } from '../fitStage';
import { DESK } from './desk';
import { TV_SKIN } from './skin/tv';
import { SIDE_TV_SKIN } from './skin/tvSide';

/* CR-033（T-172；設計稿 _mockups_/iphone-duo 嘅 DESK 常數） */
describe('DESK', () => {
    it('should keep the mockup numbers', () => {
        expect(DESK.marginRatio).toBe(0.04);
        expect(DESK.edge.widthPx).toBe(1.5);
        expect(DESK.shadow).toEqual({ dyPx: 18, blurPx: 28, opacity: 0.55 });
    });

    // D239：唔抄數字，由兩個電視常數計（15.6 ÷ 366.2）
    it('should take the corner from the side TV body', () => {
        expect(DESK.cornerRatio).toBe(SIDE_TV_SKIN.corner / TV_SKIN.w);
        expect(DESK.cornerRatio).toBeCloseTo(15.6 / 366.2, 10);
        expect(DESK.cornerUnits).toBeCloseTo(DESIGN_WIDTH * DESK.cornerRatio, 10);
    });

    // D245：用戶睇截圖先定；跟設計稿（冇幼紋）做預設
    it('should follow the mockup and leave the grain off by default', () => {
        expect(DESK.grain).toBe(false);
    });
});
