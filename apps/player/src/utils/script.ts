/*
 * 文字系統（純函數；A-015）：設計稿 textWidth()／isWordChar() 嘅「中日韓字由 U+2E80 起」
 * （_mockups_/home-turntable/src/template.html）。斷行、字闊估算、圓標字共用，改界線只改呢度。
 */

/** 中日韓字嘅第一個 code point */
export const CJK_FROM = 0x2e80;

/** 一個字元（一個 code point）係咪中日韓字；空字串唔係 */
export const isCjk = (char: string): boolean => (char.codePointAt(0) ?? 0) >= CJK_FROM;
