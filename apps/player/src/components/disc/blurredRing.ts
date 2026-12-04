/*
 * 模糊咗嘅一條圈（SVG stroke + feGaussianBlur）嘅橫切面，用放射漸變畫：唔使模糊濾鏡（T-131：碟疊入面嘅碟
 * 郁嗰陣 WebKit 會每格重新模糊）。圈半徑遠大過模糊，當一維計：粗 w 嘅實心帶 × 高斯 σ =
 * α · (Φ((d + w/2) / σ) − Φ((d − w/2) / σ))，d = 離圈中線幾遠。
 */

export interface BlurredRing {
    /** 圈中線半徑、線粗、stdDeviation、不透明度（同一個單位） */
    r: number;
    width: number;
    blur: number;
    opacity: number;
}

/** 漸變色標：位置（0–1，以 `reach` 做 1）同不透明度 */
export type RingStop = readonly [offset: number, opacity: number];

/** 高斯尾巴取到幾多個 σ（之後 < 0.3 %，睇唔到） */
const TAIL_SIGMAS = 3;
/** 橫切面取幾多點（單數：中線有一點） */
const SAMPLES = 13;
/** 色標位置、不透明度嘅小數位 */
const PLACES = 10_000;

/* Abramowitz & Stegun 7.1.26：erf 近似（誤差 < 1.5e-7） */
const ERF_P = 0.3275911;
const ERF_A = [0.254829592, -0.284496736, 1.421413741, -1.453152027, 1.061405429] as const;

const erf = (x: number): number => {
    const t = 1 / (1 + ERF_P * Math.abs(x));
    const poly = ERF_A.reduceRight((sum, a) => sum * t + a, 0) * t;
    return Math.sign(x) * (1 - poly * Math.exp(-x * x));
};

/** 標準常態分佈嘅累積函數 Φ */
const normalCdf = (x: number): number => (1 + erf(x / Math.SQRT2)) / 2;

const round = (value: number) => Math.round(value * PLACES) / PLACES;

/** 離中線 d 嗰點嘅不透明度 */
export const blurredRingAlpha = ({ width, blur, opacity }: BlurredRing, d: number): number =>
    opacity * (normalCdf((d + width / 2) / blur) - normalCdf((d - width / 2) / blur));

/** 影最遠去到幾遠（中線 ± 半粗 + 3σ） */
const spread = ({ width, blur }: BlurredRing) => width / 2 + TAIL_SIGMAS * blur;

/** 漸變要畫到嘅半徑（漸變 r、圓 r） */
export const blurredRingReach = (ring: BlurredRing): number => ring.r + spread(ring);

/** 由內到外嘅色標（位置以 `blurredRingReach` 做 1）；內外兩端 ≈ 0 */
export const blurredRingStops = (ring: BlurredRing): readonly RingStop[] => {
    const reach = blurredRingReach(ring);
    const half = spread(ring);
    return Array.from({ length: SAMPLES }, (_, i) => {
        const d = -half + (2 * half * i) / (SAMPLES - 1);
        return [round((ring.r + d) / reach), round(blurredRingAlpha(ring, d))] as const;
    });
};
