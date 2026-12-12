import { TV_PARTS } from './tvParts';
import { TV_SKIN } from './tv';
import { SQUARE_TV_SKIN } from './tvSquare';

/**
 * 設計稿 _mockups_/home-view/src/realistic.js HV_TV_LAYOUT（第 4–7 稿；用戶 2026-12-10「要似附圖」、
 * 「將右邊 control 同下面 control 合併」）同 layoutTvHomeView()、tvSetReal()、tvControlPlate()。期望值由設計稿抄，唔抄 app
 */
const MOCKUP = {
    size: 366.2,
    corner: 0,
    front: { x: 9.8, y: 9.4, w: 347, h: 250.6 },
    screenGrow: [63.4, 3.6],
    /** 手機電視：TV_SHAPES、TV_SCREEN.picture（未加 screenGrow） */
    phone: {
        glass: [249, 218.3],
        bezel: [273, 237.7],
        bezelEdge: [271, 235.7],
        lip: [260.4, 227.7],
        picture: { x: 4.7, w: 239 },
    },
    strip: { lineX: 25.4, lineW: 316, lineY: 268, rowY: 285, timeX: 341 },
    plate: { x: 20, y: 300, w: 326, h: 54, r: 9 },
    knobs: { xs: [46, 124], scale: 0.8, iconDx: 27, iconUp: 4, iconColor: '#d9d6cc' },
    grille: { x: 182, w: 30, slats: 6, pad: 10, slat: 2.3, shine: 0.45, shineOpacity: 0.16 },
    buttonX: [246, 285, 324],
} as const;

const [growW, growH] = MOCKUP.screenGrow;

/*
 * T-093f（CR-031 D229）：HomeView 正面控制板款電視嘅擬真外觀（預覽 px，同手機一樣乘 k = tv.w ÷ 366.2）
 */
describe('SQUARE_TV_SKIN', () => {
    it('should be a square body with square corners and a taller front panel', () => {
        expect(SQUARE_TV_SKIN.w).toBe(TV_SKIN.w);
        expect(SQUARE_TV_SKIN.h).toBe(MOCKUP.size);
        expect(SQUARE_TV_SKIN.corner).toBe(MOCKUP.corner);
        SQUARE_TV_SKIN.shell.lines.forEach((line) => expect(line.corner).toBe(0));
        expect(SQUARE_TV_SKIN.front.box).toEqual({ ...MOCKUP.front, corner: 10 });
        // 外殼、面板嘅光暗同手機一樣
        expect(SQUARE_TV_SKIN.shell.insets).toEqual(TV_SKIN.shell.insets);
        expect(SQUARE_TV_SKIN.front.insets).toEqual(TV_SKIN.front.insets);
    });

    // layoutTvHomeView：TV_SHAPES 每個形狀闊高加 screenGrow；位置不變
    it('should grow the bezel, edge, lip and glass by screenGrow', () => {
        const { bezel, glass } = SQUARE_TV_SKIN;
        const { phone } = MOCKUP;
        expect(bezel.at).toEqual(TV_SKIN.bezel.at);
        expect(bezel.shape.w).toBeCloseTo(phone.bezel[0] + growW);
        expect(bezel.shape.h).toBeCloseTo(phone.bezel[1] + growH);
        expect(bezel.edge.shape.w).toBeCloseTo(phone.bezelEdge[0] + growW);
        expect(bezel.edge.shape.h).toBeCloseTo(phone.bezelEdge[1] + growH);
        expect(bezel.lip.shape.w).toBeCloseTo(phone.lip[0] + growW);
        expect(bezel.lip.shape.h).toBeCloseTo(phone.lip[1] + growH);
        expect(glass.at).toEqual(TV_SKIN.glass.at);
        expect(glass.shape.w).toBeCloseTo(phone.glass[0] + growW);
        expect(glass.shape.h).toBeCloseTo(phone.glass[1] + growH);
        // 顯像管闊到成個黑色面板（唔出面板）
        expect(bezel.at.x + bezel.shape.w).toBeLessThan(MOCKUP.front.x + MOCKUP.front.w);
    });

    // layoutTvHomeView：畫面闊 + growW、16:9、喺玻璃入面上下置中
    it('should widen the 16:9 picture and centre it in the glass', () => {
        const { picture, shape } = SQUARE_TV_SKIN.glass;
        const w = MOCKUP.phone.picture.w + growW;
        expect(picture.x).toBe(MOCKUP.phone.picture.x);
        expect(picture.w).toBeCloseTo(w);
        expect(picture.h).toBeCloseTo((w * 9) / 16);
        expect(picture.y).toBeCloseTo((shape.h - (w * 9) / 16) / 2);
    });

    // tvGlassReal：反光線同柔光跟玻璃闊高拉長（手機玻璃 249 × 218.3）
    it('should stretch the gleams with the glass', () => {
        const { glass } = SQUARE_TV_SKIN;
        const sx = (MOCKUP.phone.glass[0] + growW) / MOCKUP.phone.glass[0];
        expect(glass.spec.transform).toBe(`scale(${Number(sx.toFixed(4))} 1)`);
        expect(glass.gleams).toHaveLength(TV_SKIN.glass.gleams.length);
        expect(glass.gleams[2]?.transform).toMatch(/^translate\(0 3\.6\) scale\(/);
    });

    it('should place the strip, the plate, the knobs, the grille and the buttons like the mockup', () => {
        const { strip, plate, knobs, knobIcon, grille, buttons } = SQUARE_TV_SKIN;
        expect(strip).toMatchObject(MOCKUP.strip);
        expect(plate.box).toEqual(MOCKUP.plate);
        expect(plate.frames).toEqual(TV_PARTS.panel.frames);
        expect(plate.insets).toEqual(TV_PARTS.panel.insets);
        expect(knobs).toEqual({ xs: MOCKUP.knobs.xs, y: 327, scale: MOCKUP.knobs.scale });
        expect(knobIcon).toMatchObject({
            dx: MOCKUP.knobs.iconDx,
            dy: { volume: MOCKUP.knobs.iconUp, seek: MOCKUP.knobs.iconUp },
            scale: 1,
            color: MOCKUP.knobs.iconColor,
        });
        expect(grille.xs).toEqual([182, 188, 194, 200, 206, 212]);
        expect(grille).toMatchObject({ y: 310, h: 34, slat: 2.3, shine: 0.45, shineOpacity: 0.16 });
        expect(buttons).toEqual({ xs: MOCKUP.buttonX, y: 327 });
    });
});
