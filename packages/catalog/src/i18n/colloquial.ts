/*
 * 介面文字一律書面語（Functional Spec FR-037）：廣東話口語字表，播放端、管理端、Worker 嘅 writtenChinese.test 共用（audit A-006）。
 * 只用嚟掃語言檔：歌名、歌詞係資料，可以有口語字。兩個字先算口語嘅詞（例如「而家」）另外列
 */
export const COLLOQUIAL =
    /[嘅咗唔喺嚟啲佢冇睇嗰咁啱俾畀嘢揾搵乜咩撳㩒㗎囉嘞噉哋諗攞]|而家|點解|幾時|邊度/u;

/** 語言檔每一句連路徑（`zhHant.a.b`），畀守衛測試逐句檢查 */
export const messageEntries = (value: unknown, path: string): [string, string][] => {
    if (typeof value === 'string') return [[path, value]];
    if (value && typeof value === 'object')
        return Object.entries(value).flatMap(([key, child]) =>
            messageEntries(child, `${path}.${key}`),
        );
    return [];
};
