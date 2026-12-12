import type { TvLayout } from '../../stage/layouts';
import { TV_SKIN, type TvBodySkin, tvSkinK } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { TvAntenna } from './TvAntenna';
import { type BezelSkin, TvBezel } from './TvBezel';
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

/** 唔同款嘅機殼（HomeView 正面控制板款，T-093f）：機身、邊框、玻璃底；`bare` = 冇落地陰影、天線、腳 */
export interface TvShellLook {
    body: TvBodySkin;
    bezel: BezelSkin;
    glass: Parameters<typeof TvBezel>[0]['glass'];
    bare: boolean;
}

interface TvShellProps {
    tv: TvLayout;
    /** 冇 = 手機（TV_SKIN，連天線同腳） */
    look?: TvShellLook;
}

/**
 * 機殼（CR-019 D174）：貼地影、三節天線、圓錐機腳（喺機身後面）、拉絲暖銀機身、深凹面板、拱形邊框。
 * 喺設計稿嘅預覽 px 畫，包一層 scale(k)（k = tv.w ÷ 預覽闊）。HomeView（`look`，設計稿 HV_TV_BODY.bare）：
 * 機身填滿畫面，冇貼地影、天線、腳
 */
export const TvShell = ({ tv, look }: TvShellProps) => (
    <g data-part="tv-shell-skin" transform={`scale(${ratio(tvSkinK(tv.w))})`}>
        {!look?.bare && (
            <>
                <Ground />
                <TvAntenna />
                <TvLegs />
            </>
        )}
        <TvBody skin={look?.body} />
        <TvBezel bezel={look?.bezel} glass={look?.glass} />
    </g>
);
