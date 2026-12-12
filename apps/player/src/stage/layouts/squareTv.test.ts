import { tvPicture } from '../../components/tv/tvShapes';
import { tvHitUnits } from '../../components/tv/tvPlacement';
import { DESIGN_WIDTH } from '../fitStage';
import { hitSizeUnits } from '../geometry';
import { PHONE_LAYOUT } from './phone';
import { PHONE_TV } from './phoneTv';
import { tvSkinK } from './skin/tv';
import { SQUARE, SQUARE_DESIGN_HEIGHT, SQUARE_WIDTH_PX } from './square';
import { SQUARE_TV } from './squareTv';

const { tv } = SQUARE;
/** 設計稿 tvK()：TV.w 1080 ÷ TV_PX.w 366.2 */
const K = DESIGN_WIDTH / 366.2;
/** 設計稿 HIT = 44 CSS px ÷ (544 ÷ 1080) */
const HIT_UNITS = (44 * DESIGN_WIDTH) / SQUARE_WIDTH_PX;
/** 設計稿 HV_TV_LAYOUT：凹板中心 y = plate.y + plate.h ÷ 2；旋鈕 × 0.8；刻度盤半徑 25.8 */
const PLATE_MID = 300 + 54 / 2;
const DIAL_R = 25.8;

/*
 * T-093f（CR-031 D229）：HomeView 正面控制板款 MV 電視（設計稿 template.html HV_TV_BODY = { w 1080, y 0, bare }、
 * realistic.js HV_TV_LAYOUT）：機身 1080 × 1080 填滿正方形舞台（tvFit 0, 0, 1）
 */
describe('SQUARE_TV', () => {
    it('should fill the square stage with the TV body', () => {
        expect(SQUARE.tv).toBe(SQUARE_TV);
        expect(tv).toMatchObject({ x: 0, y: 0, w: DESIGN_WIDTH, h: SQUARE_DESIGN_HEIGHT });
        expect(SQUARE.tvFit).toEqual({ x: 0, y: 0, scale: 1 });
        expect(tvSkinK(tv.w)).toBeCloseTo(K);
    });

    // template.html tvRise：translateY(1090) → 0；起點成部機喺舞台下面
    it('should rise from below the stage like the mockup', () => {
        expect(tv.rise).toBe(1090);
        expect(tv.y + tv.rise).toBeGreaterThanOrEqual(SQUARE_DESIGN_HEIGHT);
    });

    // layoutTvHomeView：畫面 = 玻璃 (27.1, 23.7) 入面 x 4.7、闊 239 + 63.4、16:9、上下置中（玻璃高 218.3 + 3.6）
    it('should centre the widened 16:9 picture in the glass', () => {
        const picture = tvPicture(tv);
        const w = 239 + 63.4;
        expect(picture.x).toBeCloseTo((27.1 + 4.7) * K);
        expect(picture.w).toBeCloseTo(w * K);
        expect(picture.h).toBeCloseTo(((w * 9) / 16) * K);
        expect(picture.y).toBeCloseTo((23.7 + (218.3 + 3.6 - (w * 9) / 16) / 2) * K);
    });

    // HV_TV_LAYOUT.knobs：x 46、124，凹板中心 y；縮 0.8
    it('should put the two knobs side by side on the plate', () => {
        expect(tv.knobs.x).toBeCloseTo(46 * K);
        expect(tv.knobs.seekX).toBeCloseTo(124 * K);
        expect(tv.knobs.volumeY).toBeCloseTo(PLATE_MID * K);
        expect(tv.knobs.seekY).toBeCloseTo(PLATE_MID * K);
        expect(tv.knobs.faceScale).toBe(0.8);
        expect(tv.knobs.dialR + tv.knobs.rim).toBeCloseTo(DIAL_R * 0.8 * K);
    });

    // HV_TV_LAYOUT.buttonX、tvButtonReal r 14.5（唔縮）
    it('should line up play, pause and stop at the right of the plate', () => {
        expect(tv.buttons.y).toBeCloseTo(PLATE_MID * K);
        [246, 285, 324].forEach((x, i) => expect(tv.buttons.xs[i]).toBeCloseTo(x * K));
        expect(tv.buttons.faceScale ?? 1).toBe(1);
    });

    // HV_TV_LAYOUT.strip：進度線、LED（cx 31）+ MV（40.7）+ 歌名（64.5）+ 時間；字基線 rowY + 4.9
    it('should copy the strip rows of the mockup', () => {
        const { strip } = tv;
        expect(strip.lineX).toBeCloseTo(25.4 * K);
        expect(strip.lineY).toBeCloseTo(268 * K);
        expect(strip.lineW).toBeCloseTo(316 * K);
        expect(strip.textY).toBeCloseTo((285 + 4.9) * K);
        expect(strip.led.x).toBeCloseTo(31 * K);
        expect(strip.textY + strip.led.dy).toBeCloseTo(285 * K);
        expect(strip.mv.x).toBeCloseTo(40.7 * K);
        expect(strip.mv.size).toBeCloseTo(12.6 * K);
        expect(strip.title.x).toBeCloseTo(64.5 * K);
        expect(strip.title.size).toBeCloseTo(14 * K);
        expect(strip.time.size).toBeCloseTo(10.6 * K);
        expect(strip.time.spacing).toBeCloseTo(1.3 * K);
    });

    // ≥ 44 CSS px（544 px 闊舞台）；感應範圍唔重疊、唔出舞台
    it('should give every control a 44 px hit area that does not overlap the next', () => {
        const hit = tvHitUnits(SQUARE);
        expect(hitSizeUnits(SQUARE)).toBeCloseTo(HIT_UNITS);
        expect(hit).toBeCloseTo(HIT_UNITS);
        const [play = 0, pause = 0, stop = 0] = tv.buttons.xs;
        expect(pause - play).toBeGreaterThanOrEqual(hit);
        expect(stop - pause).toBeGreaterThanOrEqual(hit);
        expect(stop + hit / 2).toBeLessThanOrEqual(DESIGN_WIDTH);
        expect(tv.buttons.y + hit / 2).toBeLessThanOrEqual(SQUARE_DESIGN_HEIGHT);
        const knobHalf = Math.max(hit / 2, tv.knobs.dialR + tv.knobs.rim);
        const seekX = tv.knobs.seekX ?? 0;
        expect(seekX - tv.knobs.x).toBeGreaterThanOrEqual(knobHalf * 2);
        expect(play - hit / 2).toBeGreaterThanOrEqual(seekX + knobHalf);
        expect(tv.knobs.x - knobHalf).toBeGreaterThanOrEqual(0);
        expect(tv.knobs.volumeY + knobHalf).toBeLessThanOrEqual(SQUARE_DESIGN_HEIGHT);
    });

    // 手機電視零改變（T-093f）
    it('should leave the phone TV alone', () => {
        expect(PHONE_LAYOUT.tv).toBe(PHONE_TV);
        expect(PHONE_TV.knobs.seekX).toBeUndefined();
    });
});
