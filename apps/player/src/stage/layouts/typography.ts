import type { TypographyLayout } from './types';

/*
 * 字重表（A-016）：設計稿 _mockups_/home-turntable/src/template.html 各 <text> 嘅 font-weight
 * （300 = slab light 時間、400 = 正常、500 = 歌單欄歌名同歌詞、700 = 歌名同標題、900 = 中文碟名）。
 * 手機版面（`phone.ts`）同電視（`phoneTv.ts`）共用；字重係字體本身嘅事，唔跟裝置變。
 * 只係俾量字（canvas measureText、估算）用：SVG 上面嘅字重喺 CSS，兩邊數值要一致。
 * 呢度唔 import 版面嘅值，phone.ts 同 phoneTv.ts 都可以 import 而唔會循環。
 */
export const PHONE_TYPOGRAPHY: TypographyLayout = {
    weights: {
        light: 300,
        regular: 400,
        medium: 500,
        bold: 700,
        black: 900,
    },
};
