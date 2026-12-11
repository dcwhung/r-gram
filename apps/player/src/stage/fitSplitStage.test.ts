import { SPLIT_DESIGN_HEIGHT, fitSplitStage } from './fitSplitStage';
import { DESIGN_WIDTH } from './fitStage';

/* T-091a（CR-030）：Duo 打開・橫舞台 1080 × 755（設計稿 `SPLIT`），按視窗縮放、上下左右置中 */
describe('fitSplitStage', () => {
    it('should keep the Duo open-landscape design height', () => {
        expect(SPLIT_DESIGN_HEIGHT).toBe(755);
    });

    it('should use the design size as is at 1080 × 755', () => {
        expect(fitSplitStage(DESIGN_WIDTH, SPLIT_DESIGN_HEIGHT)).toEqual({
            unit: 1,
            heightUnits: SPLIT_DESIGN_HEIGHT,
            extraUnits: 0,
            offsetX: 0,
            offsetY: 0,
            bleedTop: 0,
            bleedBottom: 0,
        });
    });

    it('should fit an open iPhone Duo (876 × 612) by its height', () => {
        const stage = fitSplitStage(876, 612);
        const unit = 612 / SPLIT_DESIGN_HEIGHT;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.heightUnits).toBe(SPLIT_DESIGN_HEIGHT);
        expect(stage.extraUnits).toBe(0);
        expect(stage.offsetX).toBeCloseTo((876 - DESIGN_WIDTH * unit) / 2);
        expect(stage.offsetY).toBeCloseTo(0);
    });

    it('should centre the stage horizontally on a wide desktop window', () => {
        const stage = fitSplitStage(1920, 1080);
        const unit = 1080 / SPLIT_DESIGN_HEIGHT;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.offsetX).toBeCloseTo((1920 - DESIGN_WIDTH * unit) / 2);
        expect(stage.offsetY).toBeCloseTo(0);
    });

    it('should centre the stage vertically and bleed to the edges when the window is taller than the stage', () => {
        // 1080 × 700（比例 1.54）：高度決定縮放；755.5 高：闊度決定，上下各剩 0.25
        const stage = fitSplitStage(1080, 700);
        expect(stage.unit).toBeCloseTo(700 / SPLIT_DESIGN_HEIGHT);
        const tall = fitSplitStage(1080, 755.5);
        expect(tall.unit).toBeCloseTo(1);
        expect(tall.offsetY).toBeCloseTo(0.25);
        expect(tall.bleedTop).toBeCloseTo(0.25);
        expect(tall.bleedBottom).toBeCloseTo(0.25);
        const { bleedTop, heightUnits, bleedBottom, unit } = tall;
        expect((bleedTop + heightUnits + bleedBottom) * unit).toBeCloseTo(755.5);
    });

    it('should fit inside the safe area and bleed through the insets', () => {
        const stage = fitSplitStage(876, 612, { top: 20, bottom: 20 });
        const unit = (612 - 40) / SPLIT_DESIGN_HEIGHT;
        expect(stage.unit).toBeCloseTo(unit);
        expect(stage.offsetY).toBeCloseTo(20);
        expect(stage.bleedTop).toBeCloseTo(20 / unit);
        expect(stage.bleedBottom).toBeCloseTo(20 / unit);
    });

    it.each([
        [0, 0],
        [-1, 100],
        [Number.NaN, 612],
    ])('should fall back to the design size for a viewport of %d × %d', (width, height) => {
        expect(fitSplitStage(width, height)).toMatchObject({
            unit: 1,
            heightUnits: SPLIT_DESIGN_HEIGHT,
            offsetX: 0,
            offsetY: 0,
        });
    });
});
