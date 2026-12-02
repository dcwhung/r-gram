import type { StageLayout } from '../../stage/layouts';
import { DEF, ref } from '../metal/defIds';
import { Metal, Shadow } from '../metal/Metal';
import { KNOB_SHAPE } from './knobShape';

const { outline, knurl, face } = KNOB_SHAPE;

/** 旋鈕身（設計稿 knob()）：落影、圓柱、滾花邊、車床面 */
export const KnobBody = ({ knob }: Pick<StageLayout, 'knob'>) => (
    <>
        <Shadow cx={knob.x} cy={knob.y} r={knob.r} {...KNOB_SHAPE.shadow} />
        <circle
            cx={knob.x}
            cy={knob.y}
            r={knob.r}
            fill={ref(DEF.cylinder)}
            stroke={outline.color}
            strokeWidth={outline.width}
        />
        <circle
            cx={knob.x}
            cy={knob.y}
            r={knob.r - knurl.inset}
            fill="none"
            stroke={knurl.color}
            strokeOpacity={knurl.opacity}
            strokeWidth={knurl.width}
            strokeDasharray={knurl.dash}
        />
        <Metal
            cx={knob.x}
            cy={knob.y}
            r={knob.r - face.inset}
            rot={face.rot}
            bevel={face.bevel}
            shadow={false}
        />
    </>
);
