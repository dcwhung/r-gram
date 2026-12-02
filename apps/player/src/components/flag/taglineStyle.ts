/*
 * Preload 副題嘅顏色同字體（T-122）。canvas 讀唔到 CSS 變數，所以喺度寫一份同 tokens.css 一樣嘅值；
 * 呢個檔唔用 DOM 型別，flagTagline.node.test 先 import 到嚟同 tokens.css 核對。
 */

/** 同 tokens.css `--color-flag-tagline`（設計稿第 21 版 PRELOAD.taglineFill：細字灰白） */
export const TAGLINE_GREY = '#c4c1ba';
/** 同 tokens.css `--font-cjk`（系統中文字體，Preload 唔使等下載） */
export const TAGLINE_FONT =
    "'Noto Sans HK', 'PingFang HK', 'Microsoft JhengHei', 'Noto Sans CJK TC', sans-serif";
