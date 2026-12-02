import type { Ref } from 'react';
import { t, type MessageKey } from '../../i18n/t';
import { spindleHitRadius } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Shadow } from '../metal/Metal';
import { pressable } from '../pressable';
import { px } from '../svgNumber';
import { Clamp } from './Clamp';
import './spindle.css';
import { PauseGlyph, PlayBackdrop, PlayGlyph, ProgressRing } from './SpindleGlyphs';
import { SPINDLE_SHAPE } from './spindleShape';

const { play, listRing } = SPINDLE_SHAPE;

/** 未揀歌（play：播第一首）｜歌單入面｜播緊｜暫停（包括熄電視之後） */
export type SpindleMode = 'idle' | 'list' | 'playing' | 'paused';

/** 㩒落去會做乜，亦即係畀讀屏嘅名（未揀歌 = 播第一首有音檔嘅歌，B-086 ③） */
const LABEL: Readonly<Record<SpindleMode, MessageKey & `playback.${string}`>> = {
    idle: 'playback.play',
    list: 'playback.play',
    playing: 'playback.pause',
    paused: 'playback.play',
};

interface SpindleProps {
    layout: StageLayout;
    mode: SpindleMode;
    /** 播放進度 0–1 */
    progress: number;
    accent: string;
    /**
     * 停用：㩒唔到但 focus 得到（讀屏講「已停用」）：電視開住時（唱片夾喺電視後面）、
     * 字母盤開住時（B-086 ④）
     */
    disabled?: boolean;
    /**
     * 碟滑緊（T-118）：呢個唱片夾嘅樣收埋（轉盤層有一份喺全部碟下面，`SpindleArt`），但照㩒得、
     * focus 同 focus 框照留（同一個元素，唔使重新 mount）
     */
    concealed?: boolean;
    onPress: () => void;
    /** 收返歌單之後 focus 返呢度（S-074） */
    ref?: Ref<SVGGElement>;
}

const Face = ({
    r,
    mode,
    progress,
    accent,
}: { r: number } & Omit<SpindleProps, 'layout' | 'disabled' | 'onPress' | 'ref'>) => (
    <>
        <Clamp r={r} />
        {mode === 'idle' && (
            <g data-part="play-backdrop">
                <PlayBackdrop r={r} />
                <PlayGlyph size={r * play.pausedSize} />
            </g>
        )}
        {mode === 'list' && (
            <>
                <circle
                    data-part="list-ring"
                    r={px(r)}
                    fill="none"
                    stroke="#fff"
                    strokeWidth={listRing.width}
                />
                <PlayGlyph size={r * play.listSize} />
            </>
        )}
        {(mode === 'playing' || mode === 'paused') && (
            <ProgressRing r={r} progress={progress} accent={accent} />
        )}
        {mode === 'playing' && <PauseGlyph r={r} />}
        {mode === 'paused' && <PlayGlyph size={r * play.pausedSize} />}
    </>
);

type SpindleArtProps = Pick<SpindleProps, 'layout' | 'mode' | 'progress' | 'accent'>;

/** 唱片夾嘅樣（陰影 + 夾面）：真嘅唱片夾同碟滑緊時轉盤層嗰份（T-118）共用 */
export const SpindleArt = ({ layout, mode, progress, accent }: SpindleArtProps) => {
    const { disc, hub } = layout;
    const r = disc.r * hub.clamp;
    return (
        <>
            <Shadow cx={disc.x} cy={disc.y} r={r} {...SPINDLE_SHAPE.shadow} />
            <g data-part="clamp" transform={`translate(${disc.x} ${disc.y})`}>
                <Face r={r} mode={mode} progress={progress} accent={accent} />
            </g>
        </>
    );
};

/**
 * 唱片機中軸嘅唱片夾：固定喺轉盤正中，唔跟碟郁；play / pause 喺佢上面
 *（Functional Spec CR-002「唱片夾同碟」；設計稿 spindle()）。
 */
export const Spindle = (props: SpindleProps) => {
    const { layout, mode, disabled = false, concealed = false, onPress, ref } = props;
    return (
        <g
            ref={ref}
            className="spindle"
            aria-label={t(LABEL[mode])}
            // 平時唔出呢啲屬性（同設計稿移植嘅 markup 一致）
            aria-disabled={disabled || undefined}
            data-concealed={concealed || undefined}
            {...pressable(onPress, disabled)}
        >
            <circle
                data-part="hit"
                cx={layout.disc.x}
                cy={layout.disc.y}
                r={px(spindleHitRadius(layout))}
                fill="transparent"
            />
            <SpindleArt {...props} />
        </g>
    );
};
