import type { TvLayout } from '../../stage/layouts';
import { TV_SKIN, tvSkinK } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { TvAntenna } from './TvAntenna';
import { TvBezel } from './TvBezel';
import { TvBody } from './TvBody';
import { ShadowOf } from './TvEffects';
import { TvLegs } from './TvLegs';

/* 設計稿第 25 版 tvSetReal() 嘅頭半（光源右上，影落左下） */
const { ground } = TV_SKIN;

/** 機底貼地嘅影：機身中心再移 dx（跟光源反轉） */
const Ground = () => (
    <ShadowOf shadow={{ ...ground, dy: 0 }}>
        <ellipse cx={TV_SKIN.w / 2} cy={ground.cy} rx={ground.rx} ry={ground.ry} />
    </ShadowOf>
);

/**
 * 機殼（CR-019 D174）：貼地影、三節天線、圓錐機腳（喺機身後面）、拉絲暖銀機身、深凹面板、拱形邊框。
 * 喺設計稿嘅預覽 px 畫，包一層 scale(k)（k = tv.w ÷ 預覽闊）
 */
export const TvShell = ({ tv }: { tv: TvLayout }) => (
    <g data-part="tv-shell-skin" transform={`scale(${ratio(tvSkinK(tv.w))})`}>
        <Ground />
        <TvAntenna />
        <TvLegs />
        <TvBody />
        <TvBezel />
    </g>
);
