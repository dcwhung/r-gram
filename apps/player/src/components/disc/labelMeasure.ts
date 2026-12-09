/*
 * 圓標下面嘅字用嘅量字函數（T-158）：App 有 `useTextMeasure()`（字體載入完會換新嘅），經 context 畀碟面，
 * 唔使由轉碟、細唱片機、拎住嘅碟逐層傳。冇 provider（測試）= null → 用設計稿嘅估算
 */
import { createContext, useContext } from 'react';
import type { TextMeasure } from '../../utils/textMeasure';

export const LabelMeasureContext = createContext<TextMeasure | null>(null);

export const useLabelMeasure = (): TextMeasure | null => useContext(LabelMeasureContext);
