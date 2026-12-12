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
     * T-093b：HomeView 掣貼近舞台頂（膠囊中線 37）：感應範圍伸出舞台頂嗰截切走（bleedClearance），
     * 剩返嘅（設計稿量度約 y 0–98）仍然 ≥ 44 CSS px；手機唔使切（頂 48）
     */
    it('should cut the touch area at the stage top and keep it at least 44 CSS px tall', () => {
        const box = updatePillBox(SQUARE, TEXT_WIDTH);
        const hit = updateHitBox(SQUARE, box);
        expect(box.mid - SQUARE.info.update.hit / 2).toBeLessThan(0);
        expect(hit.y).toBe(0);
        expect(hit.h).toBe(box.mid + SQUARE.info.update.hit / 2);
        expect(hit.h).toBe(98);
        expect(hit.h).toBeGreaterThanOrEqual(hitSizeUnits(SQUARE));
        expect(updateHitBox(PHONE_LAYOUT, updatePillBox(PHONE_LAYOUT, TEXT_WIDTH)).y).toBe(48);
    });

    // 用戶 2026-12-12：掣跟版本號上移之後，感應範圍同細唱片機嘅感應範圍唔重疊（設計稿量度相隔 52）
    it('should leave the 52-unit gap of the mockup above the square mini turntable', () => {
        const hit = updateHitBox(SQUARE, updatePillBox(SQUARE, TEXT_WIDTH));
        expect(miniHitBox(SQUARE).top - (hit.y + hit.h)).toBe(52);
    });

    /*
     * 明文例外（S-959）：感應範圍向右伸到畫面邊（x 1080），蓋住右上角螺絲 (1040, 40)。螺絲係裝飾、唔係掣；
     * 用戶 2026-12-12 決定掣同版本號一樣高。膠囊本身照離螺絲 13（square.test）
     */
    it('should cover the decorative top-right screw of square only with its touch area (accepted exception)', () => {
        const box = updatePillBox(SQUARE, TEXT_WIDTH);
        const hit = updateHitBox(SQUARE, box);
        const [, screw] = SQUARE.screws.points;
        expect(screw).toEqual({ x: 1040, y: 40 });
        const covers = (s: { x: number; y: number }) =>
            s.x >= hit.x && s.x <= hit.x + hit.w && s.y >= hit.y && s.y <= hit.y + hit.h;
        expect(screw && covers(screw)).toBe(true);
        expect(box.x + box.w).toBe(1016);
    });

    it('should stay clear of the mini turntable below it', () => {
        const hit = updateHitBox(PHONE_LAYOUT, updatePillBox(PHONE_LAYOUT, TEXT_WIDTH));
        expect(hit.y).toBeGreaterThanOrEqual(0);
        expect(hit.y + hit.h).toBeLessThanOrEqual(miniHitBox(PHONE_LAYOUT).top);
    });
});
