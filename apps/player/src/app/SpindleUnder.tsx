import { SpindleArt } from '../components/spindle/Spindle';
import type { StageLayout } from '../stage/layouts';
import type { HomeView } from './homeView';

/**
 * 壓碟喺所有碟下面（新嘅碟滑緊去轉盤，T-118；字母盤開住，D125）：壓碟嘅樣畫喺轉盤層、全部碟下面（淨係睇）；
 * 碟停定、字母盤收起就返去而家隻碟上面（Hub）。字母盤開住時淡出（`faded`）
 */
export const SpindleUnder = ({
    layout,
    view,
    faded,
}: {
    layout: StageLayout;
    view: HomeView;
    faded: boolean;
}) => (
    <g
        data-part="spindle-under"
        className="spindle-under"
        data-faded={faded || undefined}
        aria-hidden="true"
        pointerEvents="none"
    >
        <SpindleArt
            layout={layout}
            mode={view.spindle}
            progress={view.progress}
            accent={view.accent}
        />
    </g>
);
