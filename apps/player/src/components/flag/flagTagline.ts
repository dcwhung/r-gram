/*
 * Preload 副題「來自香港的樂隊」（T-122；Functional Spec D133；Technical Spec「CR-012 → Preload 副題」；
 * 設計稿第 21 版 preloadCard()）：細字灰白，喺 logo 下面，總闊度 = logo 入面英文「RubberBand」字樣嘅闊度。
 * 設計稿用 SVG textLength + lengthAdjust="spacing"（只調字之間嘅距離）；canvas 冇呢個（`letterSpacing` iOS 未必有），
 * 所以逐個字畫：量每個字嘅闊度，剩低嘅闊度平均分去字與字之間。量同畫用同一款字，換咗後備字體總闊度都唔變。
 * 畫喺布料圖（flagCloth.ts）上面，WebGL 版同 logo 一齊飄，2D 靜止一格都有。
 */
import { PHONE_TYPOGRAPHY } from '../../stage/layouts/typography';
import type { FlagScene } from './flagScene';
import { TAGLINE_FONT, TAGLINE_GREY } from './taglineStyle';

/** 設計稿副題冇設字重 = 正常 */
const TAGLINE_WEIGHT = PHONE_TYPOGRAPHY.weights.regular;
const HALF = 2;

export interface TaglineBox {
    /** 第一個字嘅左邊（布料設計單位） */
    left: number;
    /** 第一個字左邊到最後一個字右邊 */
    width: number;
    baseline: number;
}

/** 副題喺布料上嘅位置：跟 logo（中心、闊度）同 logo 畫出嚟嘅高度計 */
export const taglineBox = (scene: FlagScene, logoHeight: number): TaglineBox => {
    const { logo, tagline } = scene;
    const logoLeft = logo.x - logo.width / HALF;
    return {
        left: logoLeft + logo.width * tagline.wordmark.from,
        width: logo.width * (tagline.wordmark.to - tagline.wordmark.from),
        baseline: logo.y + logoHeight / HALF + tagline.gap,
    };
};

/**
 * 每個字嘅左邊（由 0 計）：字之間平均分剩低嘅闊度，第一個字由 0 起、最後一個字嘅右邊 = `width`。
 * 得一個字就由 0 起（冇字距可以調）
 */
export const spreadOffsets = (advances: readonly number[], width: number): number[] => {
    const gaps = advances.length - 1;
    const used = advances.reduce((sum, advance) => sum + advance, 0);
    const gap = gaps > 0 ? (width - used) / gaps : 0;
    let x = 0;
    return advances.map((advance) => {
        const at = x;
        x += advance + gap;
        return at;
    });
};

/** 喺 logo（畫出嚟高 `logoHeight`）下面逐個字畫副題 */
export const paintTagline = (
    ctx: CanvasRenderingContext2D,
    scene: FlagScene,
    logoHeight: number,
): void => {
    const box = taglineBox(scene, logoHeight);
    ctx.font = `${TAGLINE_WEIGHT} ${scene.tagline.size}px ${TAGLINE_FONT}`;
    ctx.fillStyle = TAGLINE_GREY;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const chars = Array.from(scene.tagline.text);
    const offsets = spreadOffsets(
        chars.map((char) => ctx.measureText(char).width),
        box.width,
    );
    chars.forEach((char, i) => ctx.fillText(char, box.left + (offsets[i] ?? 0), box.baseline));
};
