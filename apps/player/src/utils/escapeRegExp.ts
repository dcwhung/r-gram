/** 將文字變做 RegExp 入面照字面配對嘅樣（Workbox 嘅網址規則用；vite.config.ts 喺 Node 都用到） */
export const escapeRegExp = (text: string): string => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
