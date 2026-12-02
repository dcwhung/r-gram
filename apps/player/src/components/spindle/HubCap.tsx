import type { StageLayout } from '../../stage/layouts';
import { Clamp } from './Clamp';
import { HUB_KIND, type HubKind, hubKindFor, hubRadius } from './hubKind';
import { RecordWeight } from './RecordWeight';

interface HubCapProps {
    layout: StageLayout;
    hubKind?: HubKind;
}

/**
 * 唱片機中間嗰粒掣嘅身（冇 icon；設計稿第 21 版補一 hubCap()），喺碟心：黑膠 = 唱片壓碟；CD 開關 = 唱片夾。
 * 細唱片機用（佢嘅掣係成部細唱片機）
 */
export const HubCap = ({ layout, hubKind = hubKindFor() }: HubCapProps) => {
    const { disc } = layout;
    const r = hubRadius(layout, hubKind);
    const weight = hubKind === HUB_KIND.WEIGHT;
    return (
        <g data-part={weight ? 'weight' : 'clamp'} transform={`translate(${disc.x} ${disc.y})`}>
            {weight ? <RecordWeight r={r} weight={layout.weight} /> : <Clamp r={r} />}
        </g>
    );
};
