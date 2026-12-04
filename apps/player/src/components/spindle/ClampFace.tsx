import { Clamp } from './Clamp';
import { PauseGlyph, PlayBackdrop, PlayGlyph, ProgressRing } from './SpindleGlyphs';
import type { SpindleMode } from './spindleMode';
import { SPINDLE_SHAPE } from './spindleShape';

const { play } = SPINDLE_SHAPE;

interface ClampFaceProps {
    /** 唱片夾半徑 */
    r: number;
    mode: SpindleMode;
    progress: number;
    accent: string;
}

/** CD 開關嘅唱片夾（第 20 版，設計稿 spindle() 嘅 CD 分支）：夾面 + 四個狀態嘅 icon 同進度圈 */
export const ClampFace = ({ r, mode, progress, accent }: ClampFaceProps) => (
    <>
        <Clamp r={r} />
        {mode === 'idle' && (
            <g data-part="play-backdrop">
                <PlayBackdrop r={r} />
                <PlayGlyph size={r * play.pausedSize} />
            </g>
        )}
        {/* 第 23 版補四：歌單開住時冇白圈，淨係 ▶ */}
        {mode === 'list' && <PlayGlyph size={r * play.listSize} />}
        {(mode === 'playing' || mode === 'paused') && (
            <ProgressRing r={r} progress={progress} accent={accent} />
        )}
        {mode === 'playing' && <PauseGlyph r={r} />}
        {mode === 'paused' && <PlayGlyph size={r * play.pausedSize} />}
    </>
);
