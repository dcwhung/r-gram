/* 回應入面嘅檢查結果（Functional Spec D77）：D1 存嘅碼同參數，加 Worker 按語言檔砌好嘅書面語句子 */
import type { Check } from '../sync/checks';

export interface CheckItem extends Check {
    message: string;
}
