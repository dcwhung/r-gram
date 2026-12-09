/* 播放端介面文字：`t(key, params)`；key 同參數名打錯 = 編譯錯（共用 @r-gram/catalog 嘅 createTranslator，audit A-006） */
import { createTranslator, type LeafKeys } from '@r-gram/catalog';
import { zhHant } from './zh-Hant';

export type MessageKey = LeafKeys<typeof zhHant>;

export const t = createTranslator(zhHant);
