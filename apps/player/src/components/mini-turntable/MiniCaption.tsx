import type { MiniView } from '../../app/miniView';
import { t } from '../../i18n/t';
import { miniLabelX, miniTitleMaxWidth } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { fitText } from '../../utils/fitText';
import type { TextMeasure } from '../../utils/textMeasure';
import { MiniStateIcon } from './MiniStateIcon';

/** 「播放中」／「已暫停」／「已播完」同成粒掣嘅名 */
export const captionKeys = ({ paused, ended, failed }: MiniView) => {
    if (ended) return { label: 'miniTurntable.ended', back: 'miniTurntable.backEnded' } as const;
    // S-242：載入失敗用同左上一樣嘅字（US-004），唔寫「已暫停」
    if (failed) return { label: 'track.failed', back: 'miniTurntable.backFailed' } as const;
    if (paused) return { label: 'miniTurntable.paused', back: 'miniTurntable.backPaused' } as const;
    return { label: 'miniTurntable.playing', back: 'miniTurntable.backPlaying' } as const;
};

interface MiniCaptionProps {
    layout: StageLayout;
    mini: MiniView;
    /** 量文字闊度（歌名放唔落就縮字；icon 擺喺「播放中」左邊） */
    measure: TextMeasure;
}

/** 「播放中」前面嘅 icon（T-124）：右邊 = 字嘅左邊再隔 gap；中心比 baseline 高 label × rise */
const LabelIcon = ({ layout, mini, measure, label }: MiniCaptionProps & { label: string }) => {
    const { miniTurntable: shape } = layout;
    if (!mini.icon) return null;
    const font = {
        family: 'cjk',
        size: shape.label.size,
        weight: layout.typography.weights.regular,
        spacing: shape.label.spacing,
    } as const;
    const baseline = shape.y + shape.label.dy;
    return (
        <MiniStateIcon
            icon={mini.icon}
            shape={shape.icon}
            right={miniLabelX(layout) - measure(label, font) - shape.icon.gap}
            centreY={baseline - shape.label.size * shape.icon.rise}
            colour={mini.iconColour}
        />
    );
};

/**
 * 兩行字靠右對齊喺碟左邊、歌單第一行上面：「播放中」／「已暫停」（前面有狀態 icon，D139），下面係歌名。
 * 歌名向左用到 `title.left`（W-045，B-083 ④），放唔落就縮字，再唔得先「…」；完整歌名喺掣嘅無障礙名
 */
export const MiniCaption = ({ layout, mini, measure }: MiniCaptionProps) => {
    const { miniTurntable: shape } = layout;
    const x = miniLabelX(layout);
    const label = t(captionKeys(mini).label);
    const fitted = fitText(mini.title, {
        size: shape.title.size,
        minSize: shape.title.minSize,
        step: shape.title.step,
        maxWidth: miniTitleMaxWidth(layout),
        measure: (text, size) =>
            measure(text, {
                family: 'cjk',
                size,
                weight: layout.typography.weights.bold,
                spacing: 0,
            }),
    });
    return (
        <>
            <LabelIcon layout={layout} mini={mini} measure={measure} label={label} />
            <text
                data-part="mini-label"
                className="mini-label"
                x={x}
                y={shape.y + shape.label.dy}
                textAnchor="end"
                fontSize={shape.label.size}
                letterSpacing={shape.label.spacing}
            >
                {label}
            </text>
            <text
                data-part="mini-title"
                className="mini-title"
                x={x}
                y={shape.y + shape.title.dy}
                textAnchor="end"
                fontSize={fitted.size}
            >
                {fitted.text}
            </text>
        </>
    );
};
