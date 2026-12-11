import { tvLegBottom } from '../../components/tv/tvShapes';
import { DESIGN_WIDTH } from '../fitStage';
import { hitSizeUnits } from '../geometry';
import { TV_BOX } from './duoPane';
import { SPLIT, SPLIT_WIDTH_PX } from './duoSplit';
import { PHONE_LAYOUT } from './phone';
import { tvSkinK } from './skin/tv';
import { TV_PARTS } from './skin/tvParts';
import { SPLIT_TV, SPLIT_TV_FRAME, SPLIT_TV_FRAME_HEIGHT, SPLIT_TV_SCALE } from './splitTv';

const { tv } = SPLIT_TV;
/** 44pt 喺打開・橫（876 px 闊）係幾多舞台單位 */
const HIT_STAGE_UNITS = (PHONE_LAYOUT.clearance.hitPt * DESIGN_WIDTH) / SPLIT_WIDTH_PX;

/*
 * T-091f：Duo 打開・橫嘅 MV 電視（CR-030 D220；共用決定 #3：電視佔滿左右兩屏）。
 * 側板款電視（設計稿 SPLIT_TV）未有擬真零件：暫時用手機電視，連天線同腳縮到舞台高度，左右置中（行為同手機一樣）
 */
describe('SPLIT_TV', () => {
    it('should fit the phone TV with its antenna and legs into the split stage height', () => {
        expect(SPLIT_TV_FRAME_HEIGHT).toBe(TV_BOX.antenna + TV_BOX.body);
        expect(SPLIT_TV_SCALE).toBeCloseTo(SPLIT.height / SPLIT_TV_FRAME_HEIGHT);
        expect(SPLIT_TV_FRAME.width).toBeCloseTo(DESIGN_WIDTH * SPLIT_TV_SCALE);
        expect(SPLIT_TV_FRAME.x * 2 + SPLIT_TV_FRAME.width).toBeCloseTo(DESIGN_WIDTH);
    });

    it('should keep the phone TV and stand it under its antenna', () => {
        expect(SPLIT_TV.id).toBe('splitTv');
        expect(tv).toEqual({ ...PHONE_LAYOUT.tv, y: TV_BOX.antenna });
        const feet = tv.y + tvLegBottom(tv);
        expect(feet).toBeLessThanOrEqual(SPLIT_TV_FRAME_HEIGHT);
    });

    it('should start the rise with the whole body below the frame', () => {
        const baseTop = TV_PARTS.antenna.base.top * tvSkinK(tv.w);
        expect(tv.y + tv.rise + baseTop).toBeGreaterThanOrEqual(SPLIT_TV_FRAME_HEIGHT);
    });

    // 44pt：電視自己嘅單位縮咗 SPLIT_TV_SCALE；換返舞台單位要夠 44pt
    it('should give the TV buttons a 44 pt hit area on the 876 px wide split stage', () => {
        const hit = hitSizeUnits(SPLIT_TV);
        expect(hit * SPLIT_TV_SCALE).toBeCloseTo(HIT_STAGE_UNITS);
        const [play = 0, pause = 0, stop = 0] = tv.buttons.xs;
        expect(pause - play).toBeGreaterThanOrEqual(hit);
        expect(stop - pause).toBeGreaterThanOrEqual(hit);
    });
});
