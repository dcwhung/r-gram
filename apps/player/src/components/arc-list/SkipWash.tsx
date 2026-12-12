import { bleedSpan } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import { ringPath } from '../disc/ringPath';
import { dimHoleRadius, hubKindFor } from '../spindle/hubKind';
import { veilPath } from './veilPath';

/** 成個舞台（連上下延伸；貼底組座標，同弧線歌單暗層一樣）減唱片壓碟個窿 */
const StageWashPath = ({ layout, hole }: { layout: StageLayout; hole: number }) => {
    const fit = useStageFitContext();
    const span = bleedSpan(fit, fit.extraUnits);
    return (
        <path
            data-skip="wash"
            className="skip-wash"
            fillRule="evenodd"
            d={veilPath(layout, hole, { top: span.y, height: span.height, left: 0 })}
            fillOpacity={0}
        />
    );
};

/**
 * 撥嘅預覽壓暗（透明度由 applySkipPreview 每格改 fill-opacity）：手機、Duo 淨係碟面（設計稿第 24 版 SWIPE_ARC.wash）；
 * HomeView 成個舞台（T-093d；D228，設計稿 HV_SWIPE_WASH washPath）。兩款都喺唱片壓碟留窿
 */
export const SkipWash = ({ layout }: { layout: StageLayout }) => {
    const { disc } = layout;
    const hole = dimHoleRadius(layout, hubKindFor());
    if (layout.skipPreview.washScope === 'stage')
        return <StageWashPath layout={layout} hole={hole} />;
    return (
        <path
            data-skip="wash"
            className="skip-wash"
            fillRule="evenodd"
            d={ringPath(disc.r, hole)}
            transform={`translate(${disc.x} ${disc.y})`}
            fillOpacity={0}
        />
    );
};
