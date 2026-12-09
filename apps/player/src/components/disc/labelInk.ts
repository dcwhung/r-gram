/*
 * 圓標上 logo 同字嘅墨色（Functional Spec D199；設計稿第 26 版 luminance()、inkOn()）：錄音室專輯封面載入失敗時，
 * 圓標 = 專輯色，logo 同字揀對專輯色對比度較高嘅純黑或者純白（WCAG 2.x 相對亮度；打和用黑，同設計稿一樣）。
 * 輸入 `#rrggbb`（catalog `accent` 已驗證格式）。純函數
 */

export const LABEL_INK = {
    BLACK: 'black',
    WHITE: 'white',
} as const;

export type LabelInk = (typeof LABEL_INK)[keyof typeof LABEL_INK];

/** WCAG 2.x sRGB 線性化：0.03928 以下直線（÷ 12.92），以上 ((c + 0.055) ÷ 1.055)^2.4 */
const SRGB = { knee: 0.03928, slope: 12.92, offset: 0.055, scale: 1.055, gamma: 2.4 } as const;
/** WCAG 相對亮度嘅 R、G、B 權重 */
const WEIGHTS = [0.2126, 0.7152, 0.0722] as const;
/** 對比度公式 (L1 + 0.05) ÷ (L2 + 0.05) 嘅 0.05 */
const FLARE = 0.05;
const CHANNEL_MAX = 255;
const HEX = 16;
/** `#rrggbb` 每個顏色喺字串嘅開始位置 */
const CHANNEL_AT = [1, 3, 5] as const;
const CHANNEL_LENGTH = 2;

const linear = (channel: number): number =>
    channel <= SRGB.knee
        ? channel / SRGB.slope
        : ((channel + SRGB.offset) / SRGB.scale) ** SRGB.gamma;

/** WCAG 相對亮度（0 = 黑，1 = 白） */
export const relativeLuminance = (hex: string): number =>
    CHANNEL_AT.reduce((sum, at, index) => {
        const channel = parseInt(hex.slice(at, at + CHANNEL_LENGTH), HEX) / CHANNEL_MAX;
        return sum + (WEIGHTS[index] ?? 0) * linear(channel);
    }, 0);

/** 黑字對比 ≥ 白字對比 → 黑；否則白（白嘅相對亮度 = 1） */
export const inkOn = (hex: string): LabelInk => {
    const luminance = relativeLuminance(hex);
    const onBlack = (luminance + FLARE) / FLARE;
    const onWhite = (1 + FLARE) / (luminance + FLARE);
    return onBlack >= onWhite ? LABEL_INK.BLACK : LABEL_INK.WHITE;
};
