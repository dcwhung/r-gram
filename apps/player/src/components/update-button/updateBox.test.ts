import { DESIGN_WIDTH } from '../../stage/fitStage';
import { hitSizeUnits, miniHitBox } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { SQUARE } from '../../stage/layouts/square';
import { updateHitBox, updatePillBox } from './updateBox';

const { update, version } = PHONE_LAYOUT.info;
/** 量到嘅字闊（連每個字後面嘅字距，同 TextMeasure 一樣） */
const TEXT_WIDTH = 100;
/** 好短嘅字：膠囊比感應範圍窄 */
const SHORT_TEXT_WIDTH = 20;

describe('updatePillBox', () => {
    it('should hug the text with padX on both sides and keep its right edge fixed', () => {
        const box = updatePillBox(PHONE_LAYOUT, TEXT_WIDTH);
        // 最後一個字後面嘅字距唔計入膠囊（字形先係睇得見嘅闊度）
        expect(box.w).toBe(TEXT_WIDTH - version.spacing + update.padX * 2);
        expect(box.x + box.w).toBe(update.right);
        expect(box.x + box.w).toBe(1034);
    });

    it('should centre the pill a little above the version baseline', () => {
        const box = updatePillBox(PHONE_LAYOUT, TEXT_WIDTH);
        expect(box.mid).toBe(version.y + update.midDy);
        expect(box.y).toBe(box.mid - update.h / 2);
        expect(box.h).toBe(58);
        expect(box.rx).toBe(update.h / 2);
    });

    it('should end the text padX inside the right edge (the trailing spacing falls outside)', () => {
        const box = updatePillBox(PHONE_LAYOUT, TEXT_WIDTH);
        expect(box.textX).toBe(update.right - update.padX + version.spacing);
        expect(box.textY).toBe(version.y);
    });

    // T-093b：HomeView 版本掣跟版本號一齊上移（用戶 2026-12-12）：基線同版本號一樣
    it('should follow the moved version baseline of the square layout', () => {
        const box = updatePillBox(SQUARE, TEXT_WIDTH);
        const { version, update: square } = SQUARE.info;
        expect(version.y).toBe(46);
        expect(box.textY).toBe(version.y);
        expect(box.mid).toBe(version.y + square.midDy);
    });
});

describe('updateHitBox', () => {
    it('should be as tall as the mockup hit area, centred on the pill, reaching the screen edge', () => {
        const box = updatePillBox(PHONE_LAYOUT, TEXT_WIDTH);
        const hit = updateHitBox(PHONE_LAYOUT, box);
        expect(hit.h).toBe(update.hit);
        expect(hit.y + hit.h / 2).toBe(box.mid);
        expect(hit.x + hit.w).toBe(DESIGN_WIDTH);
        expect(hit.x).toBeLessThanOrEqual(box.x);
    });

    it('should stay at least 44pt wide and tall for a very short text', () => {
        const hit = updateHitBox(PHONE_LAYOUT, updatePillBox(PHONE_LAYOUT, SHORT_TEXT_WIDTH));
        expect(hit.h).toBeGreaterThanOrEqual(hitSizeUnits(PHONE_LAYOUT));
        expect(hit.w).toBeGreaterThanOrEqual(hitSizeUnits(PHONE_LAYOUT));
    });

    /*
     * T-093b：HomeView 掣貼近舞台頂（膠囊中線 37），感應範圍唔可以伸出舞台頂（bleedClearance）：
     * 高度唔變（≥ 44 CSS px），頂停喺 0；手機唔使停（頂 48）
     */
    it('should keep the touch area from reaching above the stage', () => {
        const box = updatePillBox(SQUARE, TEXT_WIDTH);
        const hit = updateHitBox(SQUARE, box);
        expect(box.mid - SQUARE.info.update.hit / 2).toBeLessThan(0);
        expect(hit.y).toBe(0);
        expect(hit.h).toBe(SQUARE.info.update.hit);
        expect(updateHitBox(PHONE_LAYOUT, updatePillBox(PHONE_LAYOUT, TEXT_WIDTH)).y).toBe(48);
    });

    it('should stay clear of the mini turntable below it', () => {
        const hit = updateHitBox(PHONE_LAYOUT, updatePillBox(PHONE_LAYOUT, TEXT_WIDTH));
        expect(hit.y).toBeGreaterThanOrEqual(0);
        expect(hit.y + hit.h).toBeLessThanOrEqual(miniHitBox(PHONE_LAYOUT).top);
    });
});
