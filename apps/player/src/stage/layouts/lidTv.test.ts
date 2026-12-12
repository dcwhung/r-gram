import { tvPicture } from '../../components/tv/tvShapes';
import { DESIGN_WIDTH } from '../fitStage';
import { hitSizeUnits } from '../geometry';
import { DUO_LID, LID_HEIGHT } from './duoLid';
import { OPEN_PORTRAIT_WIDTH_PX } from './duoOpenPortrait';
import { SPLIT } from './duoSplit';
import { PHONE_LAYOUT } from './phone';
import { TV_SKIN } from './skin/tv';
import { SIDE_TV_SKIN, sideTvSkin } from './skin/tvSide';
import { SPLIT_TV, sideTvLayout } from './splitTv';

const { tv } = DUO_LID;
/** 設計稿 tvK()：TV.w 1080 ÷ TV_PX.w 366.2 */
const K = DESIGN_WIDTH / 366.2;
/** 44pt 喺打開・直（612 px 闊）係幾多舞台單位 */
const HIT_UNITS = (PHONE_LAYOUT.clearance.hitPt * DESIGN_WIDTH) / OPEN_PORTRAIT_WIDTH_PX;
/** setupSideTv：玻璃高 = 機身高 − 2 × 8 − 2 × (13 − 8) − 2 × 6.5 */
const GLASS_LESS = 39;

/*
 * T-167a：打開・直機蓋嘅側板電視（設計稿 LID_PANEL：TV_STYLE 'side'、TV_ASPECT = FOLD_Y ÷ W、TV_FIT (0, 0, 1)；
 * realistic.js setupSideTv：TV_PX.h = TV_PX.w × TV_ASPECT）：機身 1080 × 773 貼實機蓋四角；
 * 同打開・橫（SPLIT_TV，755）同一個做法，按高度生成
 */
describe('side tv by height', () => {
    it('should build the split stage skin and tv exactly as before', () => {
        expect(sideTvSkin(SPLIT.height)).toEqual(SIDE_TV_SKIN);
        expect(sideTvLayout(SPLIT.height)).toEqual(SPLIT_TV.tv);
    });

    it('should stretch the lid skin to the lid aspect', () => {
        const skin = sideTvSkin(LID_HEIGHT);
        const h = (TV_SKIN.w * LID_HEIGHT) / DESIGN_WIDTH;
        expect(skin.w).toBe(TV_SKIN.w);
        expect(skin.h).toBeCloseTo(h);
        expect(skin.glass.shape.h).toBeCloseTo(h - GLASS_LESS);
        expect(skin.panel.h).toBeCloseTo(h - 26);
        expect(skin.panel.at).toEqual(SIDE_TV_SKIN.panel.at);
    });
});

describe('DUO_LID tv', () => {
    it('should cover the whole lid with the tv body', () => {
        expect(tv).toMatchObject({ x: 0, y: 0, w: DESIGN_WIDTH, h: LID_HEIGHT });
        expect(tv.rise).toBe(SPLIT_TV.tv.rise);
    });

    // setupSideTv：片 = 玻璃闊 − 2 × 8、16:9、喺玻璃入面上下置中（玻璃高跟機蓋）
    it('should centre the 16:9 picture in the taller glass', () => {
        const picture = tvPicture(tv);
        const glassH = (TV_SKIN.w * LID_HEIGHT) / DESIGN_WIDTH - GLASS_LESS;
        expect(picture.x).toBeCloseTo((19.5 + 8) * K);
        expect(picture.w).toBeCloseTo(220 * K);
        expect(picture.h).toBeCloseTo(123.75 * K);
        expect(picture.y).toBeCloseTo((19.5 + (glassH - 123.75) / 2) * K);
    });

    // 直板入面嘅旋鈕同掣唔跟高度：同打開・橫一樣
    it('should keep the side panel controls of the split tv', () => {
        expect(tv.knobs).toEqual(SPLIT_TV.tv.knobs);
        expect(tv.buttons).toEqual(SPLIT_TV.tv.buttons);
    });

    // 44pt 用 612 px 計；感應範圍唔重疊、喺機蓋入面
    it('should give every control a 44 pt hit area inside the lid', () => {
        const hit = hitSizeUnits(DUO_LID);
        expect(hit).toBeCloseTo(HIT_UNITS);
        const [play = 0, pause = 0, stop = 0] = tv.buttons.xs;
        expect(pause - play).toBeGreaterThanOrEqual(hit);
        expect(stop - pause).toBeGreaterThanOrEqual(hit);
        const knobHit = Math.max(hit, (tv.knobs.dialR + tv.knobs.rim) * 2);
        expect(tv.knobs.seekY - tv.knobs.volumeY).toBeGreaterThanOrEqual(knobHit);
        expect(tv.buttons.y - hit / 2).toBeGreaterThanOrEqual(tv.knobs.seekY + knobHit / 2);
        expect(tv.buttons.y + hit / 2).toBeLessThanOrEqual(LID_HEIGHT);
        expect(stop + hit / 2).toBeLessThanOrEqual(DESIGN_WIDTH);
    });
});
