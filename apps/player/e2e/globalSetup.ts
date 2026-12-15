/*
 * 成個 run 開始之前行一次（review C-007）：截圖要同基準用同一個 Chromium（fixtures/browser.ts）同
 * 同一隻系統字體（fixtures/fonts.ts）。唔啱就即刻停，唔好等到每格截圖差幾千點先知。
 */
import { assertChromiumVersion } from './fixtures/browser';
import { assertTestFonts } from './fixtures/fonts';

const globalSetup = async () => {
    assertTestFonts();
    await assertChromiumVersion();
};

export default globalSetup;
