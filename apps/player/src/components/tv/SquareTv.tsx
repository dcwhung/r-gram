import { Tv, type TvLayerProps } from './Tv';

/**
 * HomeView 嘅 MV 電視（CR-031 D229、T-093f；設計稿 home-view「MV 電視」）：正面控制板款，1080 × 1080 佔成個正方形舞台
 *（`SQUARE.tv`、`tvFit` 0, 0, 1）。行為同手機電視一樣（同一個 Tv：升起、開機、熄機、收埋、失敗、掣、旋鈕、模糊層、Esc、
 * 㩒薄紗），零件換成正面控制板款（TvSets `square`）。T-093g 經 HomeScene 嘅 `TvLayer` 接入
 */
export const SquareTv = (props: TvLayerProps) => <Tv {...props} variant="square" />;
