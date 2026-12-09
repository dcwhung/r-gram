/* 管理端介面文字：`t(key, params)`；key 同參數名打錯 = 編譯錯（共用 @r-gram/catalog 嘅 createTranslator，audit A-006） */
import { createTranslator } from '@r-gram/catalog';
import { zhHant } from './zh-Hant';

export const t = createTranslator(zhHant);
