import { ratio } from '../../../components/svgNumber';
import { TV_PARTS } from './tvParts';
import { TV_SKIN } from './tv';
import { LID_HEIGHT } from '../duoLid';
import { SPLIT } from '../duoSplit';
import { SIDE_TV_SKIN, sideSkinOf, sideTvSkin } from './tvSide';

/** 設計稿 TV_ASPECT = SPLIT.H ÷ UNIT_W */
const ASPECT = 755 / 1080;

/*
 * T-091f（W-150 用戶揀 B）：側板電視嘅擬真外觀（realistic.js SIDE_TV_LAYOUT、setupSideTv、tvSetRealSide、
 * tvSidePanel、tvScreenInfo、tvGlassRealHv）。預覽 px，同手機一樣乘 k = tv.w ÷ 366.2
 */
describe('SIDE_TV_SKIN', () => {
    it('should be the phone preview width at the split stage aspect with the Duo corners', () => {
        expect(SIDE_TV_SKIN.w).toBe(TV_SKIN.w);
        expect(SIDE_TV_SKIN.h).toBeCloseTo(TV_SKIN.w * ASPECT);
        expect(SIDE_TV_SKIN.corner).toBe(15.6);
        expect(SIDE_TV_SKIN.front).toMatchObject({ inset: 8, corner: 10 });
    });

    // setupSideTv：sw = 262 − 13；sh = (h − 16) − 2 × (13 − 8)；米色框闊 6.5
    it('should size the bezel, lip and glass from the screen box like setupSideTv', () => {
        const sw = 249;
        const sh = SIDE_TV_SKIN.h - 26;
        const { bezel, glass } = SIDE_TV_SKIN;
        expect(bezel.at).toEqual({ x: 13, y: 13 });
        expect(bezel.shape).toMatchObject({ bulgeX: 1.4, bulgeY: 3, corner: 22, cornerH: 21 });
        expect(bezel.shape.w).toBe(sw);
        expect(bezel.shape.h).toBeCloseTo(sh);
        expect(bezel.edge.shape.w).toBe(sw - 2);
        expect(bezel.edge.width).toBe(1.2);
        expect(bezel.lip.shape.w).toBeCloseTo(sw - 6.5);
        expect(bezel.lip.at).toEqual({ x: 3.25, y: 3.25 });
        expect(bezel.back.width).toBe(2);
        expect(glass.at).toEqual({ x: 19.5, y: 19.5 });
        expect(glass.shape).toMatchObject({ bulgeX: 2.4, bulgeY: 5.5, corner: 24, cornerH: 22 });
        expect(glass.shape.w).toBe(236);
        expect(glass.shape.h).toBeCloseTo(sh - 13);
    });

    // tvGlassRealHv：畫面四邊嘅弧形遮罩跟片計；反光線跟玻璃闊高拉長（手機玻璃 249 × 218.3）
    it('should bend the picture edges and stretch the gleams to the glass', () => {
        const { glass } = SIDE_TV_SKIN;
        expect(glass.edgeMasks).toHaveLength(4);
        expect(glass.edgeMasks[0]?.d.startsWith('M6.3 ')).toBe(true);
        const sx = glass.shape.w / TV_SKIN.glass.shape.w;
        expect(glass.spec.transform).toBe(`scale(${ratio(sx)} 1)`);
        expect(glass.gleams).toHaveLength(TV_SKIN.glass.gleams.length);
    });

    // tvSidePanel：直板 (268, 13)、闊 85、高 = h − 26；旋鈕凹板；喇叭柵 114–192 每 5.5
    it('should lay out the side panel, the knob plate and the grille', () => {
        const { panel } = SIDE_TV_SKIN;
        expect(panel.at).toEqual({ x: 268, y: 13 });
        expect(panel.w).toBe(85);
        expect(panel.h).toBeCloseTo(SIDE_TV_SKIN.h - 26);
        expect(panel.shadow).toEqual(TV_PARTS.panel.shadow);
        expect(panel.frames.map(({ corner }) => corner)).toEqual([9.7, 8.8]);
        expect(panel.plate).toMatchObject({ x: 5, y: 6, w: 75, h: 98, r: 5 });
        expect(panel.grille.slots).toHaveLength(15);
        expect(panel.grille).toMatchObject({ x: 9, w: 67 });
    });

    it('should carry the knob icons and the MV info inside the picture', () => {
        expect(SIDE_TV_SKIN.knobIcon).toMatchObject({
            dx: 23,
            scale: 0.85,
            dy: { volume: 6, seek: 4 },
        });
        expect(SIDE_TV_SKIN.info).toMatchObject({
            inset: 14,
            rowDown: 9,
            titleDown: 23,
            lineDown: 30,
            size: { mv: 7.5, title: 11.25, time: 6.75 },
            led: 2,
        });
    });
});

/*
 * T-167f：側板電視嘅零件跟機身高（設計單位，= 所在舞台高）攞外觀：打開・橫 755 仍然係 SIDE_TV_SKIN，
 * 打開・直機蓋 773 係按機蓋高生成嗰份（T-167a）；同一個高度只生成一次（每次 render 唔使再計）
 */
describe('sideSkinOf', () => {
    it('should keep the open-landscape skin for the 755 tall side TV', () => {
        expect(sideSkinOf({ h: SPLIT.height })).toBe(SIDE_TV_SKIN);
    });

    it('should build the lid skin once for the 773 tall lid TV', () => {
        const lid = sideSkinOf({ h: LID_HEIGHT });
        expect(lid).toEqual(sideTvSkin(LID_HEIGHT));
        expect(sideSkinOf({ h: LID_HEIGHT })).toBe(lid);
        expect(lid.glass.picture.y).toBeGreaterThan(SIDE_TV_SKIN.glass.picture.y);
    });
});
