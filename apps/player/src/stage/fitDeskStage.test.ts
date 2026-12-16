import { fitDeskStage } from './fitDeskStage';
import { DESIGN_WIDTH } from './fitStage';
import { DESK } from './layouts/desk';
import { SPLIT_SIZE } from './layouts/splitSize';

/*
 * CR-033 D239、D240（T-172；設計稿 _mockups_/iphone-duo `deskFit`）：機身 = 1080 × 755 舞台，
 * 同視窗邊留短邊 × 4%，喺餘下範圍盡量大、置中；唔延伸到螢幕邊
 */
describe('fitDeskStage', () => {
    it('should leave a margin of 4% of the short side and fit the height on a 1440 × 900 window', () => {
        const fit = fitDeskStage(1440, 900);
        expect(fit.offsetY).toBeCloseTo(36, 6);
        expect(DESIGN_WIDTH * fit.unit).toBeCloseTo(1184.4, 1);
        expect(SPLIT_SIZE.height * fit.unit).toBeCloseTo(828, 6);
        expect(fit.offsetX).toBeCloseTo((1440 - 1184.4) / 2, 1);
    });

    it('should centre the body on a 1920 × 1080 window', () => {
        const fit = fitDeskStage(1920, 1080);
        const height = SPLIT_SIZE.height * fit.unit;
        expect(fit.offsetY).toBeCloseTo((1080 - height) / 2, 6);
        expect(fit.offsetX).toBeCloseTo((1920 - DESIGN_WIDTH * fit.unit) / 2, 6);
    });

    it('should fit the width when the window is very wide but short of width after the margin', () => {
        const fit = fitDeskStage(1300, 1200);
        expect(fit.offsetX).toBeCloseTo(1200 * 0.04, 6);
        expect(DESIGN_WIDTH * fit.unit).toBeCloseTo(1300 - 2 * 1200 * 0.04, 6);
    });

    it('should not bleed above or below the body', () => {
        const fit = fitDeskStage(1440, 900);
        expect(fit.bleedTop).toBe(0);
        expect(fit.bleedBottom).toBe(0);
        expect(fit.heightUnits).toBe(SPLIT_SIZE.height);
        expect(fit.extraUnits).toBe(0);
    });

    it('should fall back to the design size for an unusable viewport', () => {
        expect(fitDeskStage(0, 900).unit).toBe(1);
        expect(fitDeskStage(Number.NaN, 900).heightUnits).toBe(SPLIT_SIZE.height);
    });
});

/*
 * D239：圓角跟 MV 電視機身（側板電視 corner 15.6 ÷ 電視闊 366.2，乘機身闊）。
 * stage.css 用 `--u × --desk-corner-units`（DESK.cornerUnits），所以 CSS px = cornerUnits × unit
 */
describe('desktop body corners', () => {
    it.each([
        [1440, 900, 50.5],
        [1920, 1080, 60.6],
    ])('should round the body corners like the TV on %i × %i (about %f px)', (w, h, corner) => {
        expect(DESK.cornerUnits * fitDeskStage(w, h).unit).toBeCloseTo(corner, 0);
    });
});
