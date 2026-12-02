import type { WeightLayout } from '../../stage/layouts';
import { px } from '../svgNumber';
import type { SpindleMode } from './spindleMode';
import { PauseBars, PlayGlyph, ProgressArc } from './SpindleGlyphs';
import { WEIGHT_SHAPE } from './weightShape';

interface WeightFaceProps {
    /** 壓碟半徑（設計單位） */
    r: number;
    weight: WeightLayout;
    mode: SpindleMode;
    progress: number;
    accent: string;
}

/** 進度圈：黑色底圈 + 專輯色弧，喺車床面上（嵌片外面） */
const WeightProgress = ({ r, weight, progress, accent }: Omit<WeightFaceProps, 'mode'>) => {
    const ringR = r * weight.ring;
    const width = px(r * weight.ringWidth);
    return (
        <>
            <circle
                data-part="progress-track"
                r={px(ringR)}
                fill="none"
                stroke="#000"
                strokeOpacity={WEIGHT_SHAPE.track.opacity}
                strokeWidth={width}
            />
            <ProgressArc r={ringR} width={width} progress={progress} accent={accent} />
        </>
    );
};

/**
 * 壓碟上面嘅 icon 同進度圈（設計稿第 21 版補一 weightFace()；D124）：未揀歌 = play；歌單 = 白圈 + play；
 * 播緊 = 進度圈 + pause；暫停 = 進度圈 + play。icon 喺黑色嵌片上，唔使壓暗底
 */
export const WeightFace = (props: WeightFaceProps) => {
    const { r, weight, mode } = props;
    const { listRing, play, pause } = WEIGHT_SHAPE;
    const icon = r * weight.inlay;
    if (mode === 'list') {
        return (
            <>
                <circle
                    data-part="list-ring"
                    r={px(r + listRing.gap)}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={listRing.width}
                />
                <PlayGlyph size={icon * play.list} />
            </>
        );
    }
    const turning = mode === 'playing' || mode === 'paused';
    return (
        <>
            {turning && <WeightProgress {...props} />}
            {mode === 'playing' ? (
                <PauseBars width={icon * pause.width} height={icon * pause.height} />
            ) : (
                <PlayGlyph size={icon * play.other} />
            )}
        </>
    );
};
