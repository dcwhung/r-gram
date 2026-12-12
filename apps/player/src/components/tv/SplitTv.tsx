import type { TvView } from '../../app/tvView';
import { SPLIT_TV } from '../../stage/layouts/splitTv';
import type { TextMeasure } from '../../utils/textMeasure';
import { Tv, type TvHandlers } from './Tv';

interface SplitTvProps {
    tv: TvView;
    handlers: TvHandlers;
    measure?: TextMeasure;
    /** 轉機時電視已經開住：一出就係升完嘅樣（S-866） */
    risen?: boolean;
}

/**
 * Duo 打開・橫嘅 MV 電視（T-091f；共用決定 #3；W-150 用戶揀 B）：設計稿 SPLIT_TV 嘅側板電視，
 * 1080 × 755 佔滿左右兩屏。行為同手機電視一樣（同一個 Tv：升起、開機、熄機、失敗、掣、旋鈕、模糊層、Esc、
 * 㩒薄紗），零件換成側板款（TvSets `side`）
 */
export const SplitTv = (props: SplitTvProps) => <Tv layout={SPLIT_TV} variant="side" {...props} />;
