import { type ReactNode, useMemo } from 'react';
import { foldLineY } from '../../stage/foldLine';
import { OpenPortraitFold } from '../../app/OpenPortraitFold';
import { bleedSpan, DESIGN_WIDTH } from '../../stage/fitStage';
import { DUO_LID, LID_HEIGHT } from '../../stage/layouts/duoLid';
import { DUO_OPEN_PORTRAIT } from '../../stage/layouts/duoOpenPortrait';
import { lidFit } from '../../stage/LidFrame';
import { StageContext, useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { StageGradient } from '../metal/StageGradient';
import { useSvgId } from '../svgId';
import { StageGrain } from '../textures/StageGrain';
import { Tv, type TvLayerProps } from './Tv';

const { fold } = DUO_OPEN_PORTRAIT;

/** 同舞台畫布一樣嘅座標（連上下延伸，StageCanvas）：純畫面，唔接觸控、唔讀出 */
const LayerSvg = ({ part, children }: { part: string; children: ReactNode }) => {
    const span = bleedSpan(useStageFitContext());
    return (
        <svg
            className="stage-svg lid-tv-layer"
            data-part={part}
            viewBox={`0 ${span.y} ${DESIGN_WIDTH} ${span.height}`}
            preserveAspectRatio="xMidYMin meet"
            aria-hidden="true"
        >
            {children}
        </svg>
    );
};

/**
 * 機蓋底色（設計稿機蓋 splitPanel() 嘅 stageBg()：漸層排喺機蓋 1080 × 773 上面）：由螢幕頂畫到摺位，
 * 電視一出即刻蓋住機蓋原本嘅字；電視升起、收埋期間見到
 */
const LidBackdrop = () => {
    const fit = useStageFitContext();
    const id = useSvgId('lid-tv-stage');
    const top = bleedSpan(fit).y;
    const height = foldLineY(fit, fold.y) - top;
    return (
        <LayerSvg part="lid-tv-backdrop">
            <StageGradient id={id} height={LID_HEIGHT} />
            <rect y={top} width={DESIGN_WIDTH} height={height} fill={`url(#${id})`} />
            <StageGrain y={top} height={height} />
        </LayerSvg>
    );
};

/** 機蓋貼頂：電視唔跟貼底組向下移（`--stage-extra` 同 lidFit 一樣係 0） */
const LID_EXTRA = cssVars({ '--stage-extra': 0 });

/**
 * Duo 打開・直機蓋電視（T-167f；設計稿 openPortraitInner() MV 分支、LID_PANEL 側板電視、splitPanel()、lidLook()）：
 * 機蓋底色 → 側板電視（DUO_LID：1080 × 773 貼實機蓋四角，用機蓋座標 lidFit；冇模糊層，唱盤嗰半唔模糊；
 * 機身喺摺位裁走：由摺位升起、收返落去）→ 摺位（S-928：畫喺電視上面）。
 * 升起、開機、熄機、收埋、掣、旋鈕、Esc、㩒電視以外 = ■ 同手機一樣（Tv）
 */
export const LidTv = ({ tv, handlers, measure, risen }: TvLayerProps) => {
    const stage = useStageFitContext();
    const fit = useMemo(() => lidFit(stage, fold.y), [stage]);
    return (
        <div className="lid-tv" data-part="lid-tv" style={LID_EXTRA}>
            <LidBackdrop />
            <StageContext.Provider value={fit}>
                <Tv
                    {...{ tv, handlers, measure, risen }}
                    layout={DUO_LID}
                    variant="side"
                    veil={false}
                    clipBottom={foldLineY(stage, fold.y)}
                />
            </StageContext.Provider>
            <LayerSvg part="lid-tv-fold">
                <OpenPortraitFold fold={fold} />
            </LayerSvg>
        </div>
    );
};
