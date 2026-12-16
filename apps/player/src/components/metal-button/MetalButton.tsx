import type { StageLayout } from '../../stage/layouts';
import { type IconName } from '../icons/Icon';
import { DEF, ref } from '../metal/defIds';
import { FocusRing } from '../FocusRing';
import { pressable } from '../pressable';
import { ButtonDisabledVeil, RealButtonFace } from './RealButtonFace';
import './metalButton.css';

interface MetalButtonProps {
    x: number;
    y: number;
    icon: IconName;
    /** 畀讀屏用嘅名（由 i18n 嚟） */
    label: string;
    /** 著燈：外圈同 icon 轉做著燈色。純外觀，讀屏唔會讀（例如播放模式掣嘅光圈 = 播緊） */
    lit?: boolean;
    /** 只有開關掣先傳：而家係咪「已按下」（出 `aria-pressed`）。唔傳 = 唔係開關掣，唔出呢個屬性 */
    pressed?: boolean;
    /** 停用：變灰、㩒唔到，但仍然 focus 得到（讀屏會講「已停用」） */
    disabled?: boolean;
    /** 俾其他嘢蓋住（歌單嘅暗層）：Tab 唔到、㩒唔到；讀屏由外面嘅 `aria-hidden` 收埋 */
    covered?: boolean;
    glow: string;
    metrics: StageLayout['buttons'];
    /** 感應範圍半徑（由 44pt 規則計出嚟，大過掣本身） */
    hitRadius: number;
    onPress: () => void;
}

/** 著燈嘅外圈：一圈實線加一圈柔光 */
const GlowRing = ({
    x,
    y,
    r,
    width,
    haloWidth,
    glow,
}: {
    x: number;
    y: number;
    r: number;
    width: number;
    haloWidth: number;
    glow: string;
}) => (
    <>
        <circle
            cx={x}
            cy={y}
            r={r}
            fill="none"
            stroke={glow}
            strokeWidth={haloWidth}
            opacity=".7"
            filter={ref(DEF.glow)}
        />
        <circle
            data-part="glow-ring"
            cx={x}
            cy={y}
            r={r}
            fill="none"
            stroke={glow}
            strokeWidth={width}
        />
    </>
);

/**
 * 圓形拉絲鋁掣（設計稿第 25 版 buttonReal()；CR-019 D172）：倒角銀圈、拉絲鋁面、凹刻 icon；
 * 著燈光圈同 icon 用專輯色（D176）
 */
export const MetalButton = (props: MetalButtonProps) => {
    const { x, y, icon, label, lit = false, disabled = false, covered = false } = props;
    const { glow, metrics, hitRadius } = props;
    const ringRadius = metrics.r + metrics.ringGap + metrics.ringWidth / 2;
    return (
        <g
            className="metal-button"
            data-icon={icon}
            aria-label={label}
            aria-pressed={props.pressed}
            aria-disabled={disabled}
            {...pressable(props.onPress, disabled || covered, !covered)}
        >
            <circle data-part="hit" cx={x} cy={y} r={hitRadius} fill="transparent" />
            {lit && (
                <GlowRing
                    x={x}
                    y={y}
                    r={ringRadius}
                    width={metrics.ringWidth}
                    haloWidth={metrics.glowHaloWidth}
                    glow={glow}
                />
            )}
            <RealButtonFace x={x} y={y} icon={icon} lit={lit} glow={glow} metrics={metrics} />
            {disabled && <ButtonDisabledVeil x={x} y={y} r={metrics.r} />}
            <FocusRing cx={x} cy={y} r={hitRadius} />
        </g>
    );
};
