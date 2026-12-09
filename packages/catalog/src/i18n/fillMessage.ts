/*
 * 語言檔句子嘅參數：`{name}` 換做 params[name]；冇對應參數嘅佔位保持原樣（畫面上見得到漏咗）。
 * 播放端、管理端嘅 `t()`（createTranslator）同 Worker 嘅句子共用（audit A-006）
 */
const PLACEHOLDER = /\{(\w+)\}/g;

export type MessageParams = Readonly<Record<string, string | number>>;

export const fillMessage = (template: string, params: MessageParams = {}): string =>
    template.replace(PLACEHOLDER, (placeholder, name: string) =>
        Object.hasOwn(params, name) ? String(params[name]) : placeholder,
    );
