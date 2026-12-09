/* 專輯色嘅格式 `#rrggbb`（大細楷都收）：catalog validator、顏色計算、Worker 嘅封面結果共用一個定義（audit A-014） */
const HEX_COLOUR = /^#[0-9a-f]{6}$/i;

export const isHexColour = (value: unknown): value is string =>
    typeof value === 'string' && HEX_COLOUR.test(value);
