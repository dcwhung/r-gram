/*
 * 單位換算同固定協定數值（A-015）：以前喺歌詞、旗幟、歌書、轉向提示、金屬零件、Service Worker 設定各自定一份。
 * 呢個檔會俾 vite.config.ts（Node）經 `pwa/catalogCaching.ts`、`styles/fontSource.ts` 讀到：唔好 import 瀏覽器嘢。
 */

/** 一秒幾多毫秒 */
export const MS_PER_SECOND = 1000;

/** CSS box-shadow 嘅 blur 係 SVG feGaussianBlur stdDeviation 嘅兩倍 */
export const BLUR_PER_DEVIATION = 2;

/** HTTP 200 OK：Service Worker 只 cache 呢個 status */
export const HTTP_OK = 200;
