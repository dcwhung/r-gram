import { tvLegBottom, tvPicture } from '../../components/tv/tvShapes';
import { DESIGN_HEIGHT } from '../fitStage';
import { hitSizeUnits } from '../geometry';
import { PHONE_LAYOUT } from './phone';
import { tvSkinK } from './skin/tv';
import { TV_PARTS } from './skin/tvParts';

const { tv } = PHONE_LAYOUT;
const HIT = hitSizeUnits(PHONE_LAYOUT);
/**
 * 隻腳落地嘅位最多離畫面底幾遠：第 25 版圓錐腳短咗三分一（R7），設計稿腳底喺 1899、貼地影喺 1902，
 * 即係離畫面底約 21 單位（之前長腳版企喺 1922）
 */
const FLOOR_GAP = 30;

/* T-060：設計稿「MV 電視」嘅 TV 常數同量度（Functional Spec §CR-002「MV 電視」、US-007） */
describe('TV layout', () => {
    it('should copy the TV body of the mockup', () => {
        expect(tv).toMatchObject({ x: 36, y: 928, w: 1008, h: 900, rise: 1090 });
        expect(tv.glass).toMatchObject({ x: 88, y: 86, w: 658, h: 560 });
        expect(tv.knobs).toMatchObject({ x: 885, volumeY: 300, seekY: 520, dialR: 64 });
        expect(tv.buttons).toMatchObject({ y: 800, xs: [700, 822, 944] });
    });

    // D26：▶ ❚❚ ■ 搬去機身下面，每粒 44pt 感應範圍唔重疊
    it('should give each TV button a 44 pt hit area that does not overlap the next', () => {
        const [play = 0, pause = 0, stop = 0] = tv.buttons.xs;
        expect(pause - play).toBeGreaterThanOrEqual(HIT);
        expect(stop - pause).toBeGreaterThanOrEqual(HIT);
    });

    it('should give the two knobs 44 pt hit areas that do not overlap', () => {
        const knobHit = Math.max(HIT, (tv.knobs.dialR + tv.knobs.rim) * 2);
        expect(tv.knobs.seekY - tv.knobs.volumeY).toBeGreaterThanOrEqual(knobHit);
        // 下面嗰粒旋鈕同 ▶ ❚❚ ■ 嗰排都唔重疊
        expect(tv.buttons.y - HIT / 2).toBeGreaterThanOrEqual(tv.knobs.seekY + knobHit / 2);
    });

    // 16:9 嘅片放喺 4:3 嘅螢幕入面，上下黑邊（US-007）
    it('should fit a 16:9 picture across the glass with black bands above and below', () => {
        const picture = tvPicture(tv);
        expect(picture.w).toBe(tv.glass.w);
        expect(picture.h).toBeCloseTo((tv.glass.w * 9) / 16);
        expect(picture.y).toBeGreaterThan(tv.glass.y);
        expect(picture.y + picture.h).toBeLessThan(tv.glass.y + tv.glass.h);
        expect(picture.y + picture.h / 2).toBeCloseTo(tv.glass.y + tv.glass.h / 2);
    });

    // 設計稿第 25 版：圓錐腳企喺畫面底上面少少（高身手機跟貼底組一齊向下移）
    it('should stand the TV just above the bottom of the stage', () => {
        const feet = tv.y + tvLegBottom(tv);
        expect(feet).toBeLessThanOrEqual(DESIGN_HEIGHT);
        expect(feet).toBeGreaterThan(DESIGN_HEIGHT - FLOOR_GAP);
    });

    // 升起之前成部機（天線未彈出，只計天線座）喺畫面下面
    it('should start the rise with the whole body below the stage', () => {
        const baseTop = TV_PARTS.antenna.base.top * tvSkinK(tv.w);
        expect(tv.y + tv.rise + baseTop).toBeGreaterThanOrEqual(DESIGN_HEIGHT);
    });
});
