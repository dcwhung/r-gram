import type { AnimationEvent, ReactNode } from 'react';
import { DESIGN_WIDTH } from '../../stage/fitStage';
import { useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import { TvScreen } from './TvScreen';
import type { TvSet, TvSetProps } from './TvSets';

/** 同舞台一樣嘅畫布（闊 1080、高跟手機）：機身一層、片上面嘅玻璃一層 */
const TvSvg = ({ className, children }: { className: string; children: ReactNode }) => {
    const { heightUnits } = useStageFitContext();
    return (
        <svg
            className={className}
            viewBox={`0 0 ${DESIGN_WIDTH} ${heightUnits}`}
            width="100%"
            height="100%"
            preserveAspectRatio="xMidYMin meet"
        >
            {children}
        </svg>
    );
};

interface TvMotionProps {
    set: TvSet;
    parts: TvSetProps;
    /** 成部電視喺舞台嘅 transform（tvPlacement） */
    place: string;
    onAnimationEnd: (event: AnimationEvent<HTMLDivElement>) => void;
}

/** 升起／收埋嗰層：機身、螢幕（HTML `<video>`）、片上面嘅玻璃 */
export const TvMotion = ({ set: { Body, Over }, parts, place, onAnimationEnd }: TvMotionProps) => (
    <div className="tv-motion" onAnimationEnd={onAnimationEnd}>
        <TvSvg className="tv-svg">
            <g data-part="tv-set" transform={place}>
                <Body {...parts} />
            </g>
        </TvSvg>
        <TvScreen layout={parts.layout} video={parts.view.video} failed={parts.view.failed} />
        <TvSvg className="tv-svg tv-svg--over">
            <g transform={place}>
                <Over {...parts} />
            </g>
        </TvSvg>
    </div>
);

/** 機身升起／收埋嗰層：有 `bottom` 就喺嗰條線裁走（唔裁 = 原樣，手機 markup 不變） */
export const TvClip = ({ bottom, children }: { bottom?: number; children: ReactNode }) =>
    bottom === undefined ? (
        <>{children}</>
    ) : (
        <div
            className="tv-clip"
            data-part="tv-clip"
            style={cssVars({ '--tv-clip-bottom': bottom })}
        >
            {children}
        </div>
    );
