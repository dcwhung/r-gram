import { t } from '../../i18n/t';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { DUO_PANE, DUO_PANE_HEIGHT } from '../../stage/layouts/duoPane';
import { SQUARE, SQUARE_DESIGN_HEIGHT } from '../../stage/layouts/square';
import { flagSceneFor } from './flagScene';

const { preload } = PHONE_LAYOUT;

describe('flagSceneFor', () => {
    // v16：logo 喺布料上面 (838, 1130)、闊 640；第 18 版靜止畫面嘅 logo 中心 (540, 860)、闊 560
    it('should place the logo on the cloth so that it sits at the mockup place on a 9:16 screen', () => {
        const scene = flagSceneFor(preload, 0);
        expect(scene.cloth).toEqual(preload.flag);
        expect(scene.logo).toEqual({ x: 838, y: 1100, width: 560 });
        expect(scene.screen).toEqual({ width: 1080, height: 1920 });
    });

    // 高身手機：布料伸長蓋住成個畫面，logo 留喺畫面中間嗰段（底部文字由 Preload 嘅 SVG 貼底）
    it('should stretch the cloth and keep the logo in the middle on a tall phone', () => {
        const extra = 420;
        const scene = flagSceneFor(preload, extra);
        expect(scene.cloth.height).toBe(preload.flag.height + extra);
        expect(scene.cloth.y).toBe(preload.flag.y);
        expect(scene.logo.y).toBe(1100 + extra / 2);
        expect(scene.screen.height).toBe(1920 + extra);
    });

    /*
     * T-166b：Duo 闔上・直舞台高 1552（唔係 1920）：畫面同透視中心跟舞台高度；布料（頂 −240、高 2400）照樣蓋晒，
     * logo 喺布料上嘅位置跟版面（設計稿 DUO_CLOSED.PRELOAD.logoY 676）
     */
    it('should size the screen to the design height of the stage it is on', () => {
        const extra = 300;
        const { preload: pane } = DUO_PANE;
        const scene = flagSceneFor(pane, extra, DUO_PANE_HEIGHT);
        expect(scene.screen).toEqual({ width: 1080, height: 1552 + extra });
        expect(scene.logo.y).toBe(676 + extra / 2 - pane.flag.y);
        expect(scene.cloth.y + scene.cloth.height).toBeGreaterThanOrEqual(scene.screen.height);
    });

    // T-093b：HomeView 舞台高 1080（設計稿 H）：布料照樣蓋晒，logo 喺 HV_PRELOAD.logoY 420
    it('should size the screen to the square stage of HomeView', () => {
        const extra = 60;
        const { preload: square } = SQUARE;
        const scene = flagSceneFor(square, extra, SQUARE_DESIGN_HEIGHT);
        expect(scene.screen).toEqual({ width: 1080, height: 1080 + extra });
        expect(scene.logo.y).toBe(420 + extra / 2 - square.flag.y);
        expect(scene.cloth.y + scene.cloth.height).toBeGreaterThanOrEqual(scene.screen.height);
    });

    // T-122（D133）：副題印喺同一塊布上，跟 logo 一齊飄；文字經語言檔
    it('should carry the tagline from the language file with the layout of the mockup', () => {
        const scene = flagSceneFor(preload, 0);
        expect(scene.tagline).toEqual({ text: t('preload.tagline'), ...preload.tagline });
    });
});
