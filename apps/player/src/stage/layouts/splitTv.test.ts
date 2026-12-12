import { tvPicture } from '../../components/tv/tvShapes';
import { DESIGN_WIDTH } from '../fitStage';
import { hitSizeUnits } from '../geometry';
import { SPLIT, SPLIT_WIDTH_PX } from './duoSplit';
import { PHONE_LAYOUT } from './phone';
import { tvSkinK } from './skin/tv';
import { SIDE_TV_SKIN } from './skin/tvSide';
import { SPLIT_TV } from './splitTv';

const { tv } = SPLIT_TV;
/** 設計稿 tvK()：TV.w 1080 ÷ TV_PX.w 366.2 */
const K = DESIGN_WIDTH / 366.2;
/** 44pt 喺打開・橫（876 px 闊）係幾多舞台單位 */
const HIT_UNITS = (PHONE_LAYOUT.clearance.hitPt * DESIGN_WIDTH) / SPLIT_WIDTH_PX;

/*
 * T-091f（W-150 用戶揀 B）：Duo 打開・橫嘅側板電視（設計稿 SPLIT_TV = LID_PANEL + H 755；realistic.js
 * SIDE_TV_LAYOUT、setupSideTv、tvSetRealSide）：機身 1080 × 755 佔滿兩屏（TV_FIT 0, 0, 1）；控件喺右邊直板
 */
describe('SPLIT_TV', () => {
    it('should cover the whole split stage with the TV body', () => {
        expect(SPLIT_TV.id).toBe('splitTv');
        expect(tv).toMatchObject({ x: 0, y: 0, w: DESIGN_WIDTH, h: SPLIT.height });
        expect(tvSkinK(tv.w)).toBeCloseTo(K);
    });

    // 設計稿 template.html 第 170 行 tvRise：translateY(1090) → 0；起點成部機喺舞台下面
    it('should rise from below the stage like the mockup', () => {
        expect(tv.rise).toBe(1090);
        expect(tv.y + tv.rise).toBeGreaterThanOrEqual(SPLIT.height);
    });

    // setupSideTv：玻璃 = 米色框入面；片 = 玻璃闊 − 2 × 8、16:9、上下置中
    it('should centre the 16:9 picture inside the glass with the mockup pad', () => {
        const picture = tvPicture(tv);
        expect(picture.x).toBeCloseTo((19.5 + 8) * K);
        expect(picture.w).toBeCloseTo(220 * K);
        expect(picture.h).toBeCloseTo(123.75 * K);
        expect(picture.y).toBeCloseTo((19.5 + (SIDE_TV_SKIN.glass.shape.h - 123.75) / 2) * K);
    });

    // SIDE_TV_LAYOUT.knobs：直板 (268, 13) 入面 x 31.8、y 31／79、縮 0.72
    it('should stack the two knobs in the side panel like the mockup', () => {
        expect(tv.knobs.x).toBeCloseTo((268 + 31.8) * K);
        expect(tv.knobs.volumeY).toBeCloseTo((13 + 31) * K);
        expect(tv.knobs.seekY).toBeCloseTo((13 + 79) * K);
        expect(tv.knobs.faceScale).toBe(0.72);
        expect(tv.knobs.dialR + tv.knobs.rim).toBeCloseTo(25.8 * 0.72 * K);
    });

    // SIDE_TV_LAYOUT.buttons：直板入面 x 15.5／42.5／69.5、y 212、縮 0.8
    it('should line up play, pause and stop at the bottom of the side panel', () => {
        expect(tv.buttons.y).toBeCloseTo((13 + 212) * K);
        [15.5, 42.5, 69.5].forEach((x, i) => expect(tv.buttons.xs[i]).toBeCloseTo((268 + x) * K));
        expect(tv.buttons.faceScale).toBe(0.8);
    });

    // 44pt 用 876 px 計（設計稿 tvHit）；感應範圍唔重疊
    it('should give every control a 44 pt hit area that does not overlap the next', () => {
        const hit = hitSizeUnits(SPLIT_TV);
        expect(hit).toBeCloseTo(HIT_UNITS);
        const [play = 0, pause = 0, stop = 0] = tv.buttons.xs;
        expect(pause - play).toBeGreaterThanOrEqual(hit);
        expect(stop - pause).toBeGreaterThanOrEqual(hit);
        const knobHit = Math.max(hit, (tv.knobs.dialR + tv.knobs.rim) * 2);
        expect(tv.knobs.seekY - tv.knobs.volumeY).toBeGreaterThanOrEqual(knobHit);
        expect(tv.buttons.y - hit / 2).toBeGreaterThanOrEqual(tv.knobs.seekY + knobHit / 2);
    });
});
