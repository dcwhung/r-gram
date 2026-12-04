import type { StageLayout } from '../../stage/layouts';
import { KNOB_REAL } from '../../stage/layouts/skin/metalParts';
import { px } from '../svgNumber';
import { knobK } from './KnobBody';

interface PointerProps extends Pick<StageLayout, 'knob'> {
    angle: number;
    accent: string;
    live: boolean;
    respread: boolean;
}

/** 指針嘅線：刻坑（白色錯位喺下面）+ 專輯色（D171；設計稿第 25 版 knobReal） */
const PointerLines = ({ knob, accent }: Pick<PointerProps, 'knob' | 'accent'>) => {
    const { from, to, width, highlight } = KNOB_REAL.pointer;
    const k = knobK(knob);
    const d = (dy: number) => `M${px(from * k)} ${px(dy)}H${px(to * k)}`;
    const common = { strokeWidth: px(width * k), strokeLinecap: 'round' as const };
    return (
        <>
            <path
                data-part="pointer-highlight"
                d={d(highlight.dy * k)}
                stroke={highlight.color}
                strokeOpacity={highlight.opacity}
                {...common}
            />
            <path data-part="pointer-line" d={d(0)} stroke={accent} {...common} />
        </>
    );
};

/**
 * 指針（專輯色）：轉去而家嗰格嘅角度（CSS 過場：鬆手吸附、Esc 滑返開始嗰隻碟）；
 * `live` = 擰緊，指針即時跟手指（冇過場，D131）；`respread` = 刻度重新分佈緊（scaleRespread 過場，D141）
 */
export const KnobPointer = ({ knob, angle, accent, live, respread }: PointerProps) => {
    const modifiers = [respread && 'knob-move--respread', live && 'knob-move--live'];
    return (
        <g
            data-part="knob-pointer"
            className={['knob-move', ...modifiers].filter(Boolean).join(' ')}
            style={{ transform: `translate(${knob.x}px, ${knob.y}px) rotate(${px(angle)}deg)` }}
        >
            <PointerLines knob={knob} accent={accent} />
        </g>
    );
};
