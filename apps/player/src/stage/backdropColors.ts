/**
 * 場景底色 token 同佢嘅實色（B-094 ④）。`<meta name="theme-color">` 唔食 CSS 變數，所以要實色；
 * 數值以 styles/tokens.css 做準（backdropColors.node.test 對數，改 token 唔改呢度會 fail）。
 * 獨立一個檔、唔掂 DOM，等 node 環境嘅測試可以 import。
 */
export const BACKDROP_COLORS = {
    '--color-flag-bg': '#0a0a0a',
    '--color-stage': '#f7f3ea',
    '--color-stage-dimmed': '#31312f',
    // 電腦機身外面嘅枱面（CR-033 D240）
    '--color-desk-table': '#2b2825',
} as const;

export type BackdropToken = keyof typeof BACKDROP_COLORS;
