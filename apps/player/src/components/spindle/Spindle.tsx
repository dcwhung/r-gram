import type { Ref } from 'react';
import { t, type MessageKey } from '../../i18n/t';
import { spindleHitRadius } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { Shadow } from '../metal/Metal';
import { FocusRing } from '../FocusRing';
import { pressable } from '../pressable';
import { px } from '../svgNumber';
import { ClampFace } from './ClampFace';
import { HUB_KIND, type HubKind, hubKindFor, hubRadius } from './hubKind';
import { RecordWeight } from './RecordWeight';
import './spindle.css';
import type { SpindleMode, SpindleTarget } from './spindleMode';
import { SPINDLE_SHAPE } from './spindleShape';
import { WeightFace } from './WeightFace';

export type { SpindleMode, SpindleTarget } from './spindleMode';

/** 㩒落去會做乜，亦即係畀讀屏嘅名（未揀歌 = 播第一首有音檔嘅歌，B-086 ③） */
const LABEL: Readonly<
    Record<SpindleMode, Extract<MessageKey, 'playback.play' | 'playback.pause'>>
> = {
    idle: 'playback.play',
    list: 'playback.play',
    playing: 'playback.pause',
    paused: 'playback.play',
};

/** play 時講埋會播邊首（B-088 ③）；暫停、唔知播邊首就只講動作 */
const labelOf = (mode: SpindleMode, target: SpindleTarget | null): string =>
    LABEL[mode] === 'playback.play' && target ? t('playback.playTrack', target) : t(LABEL[mode]);

interface SpindleProps {
    layout: StageLayout;
    mode: SpindleMode;
    /** 㩒落會播嘅歌（讀屏名；homeView.spindleTarget） */
    target: SpindleTarget | null;
    /** 播放進度 0–1 */
    progress: number;
    accent: string;
    /**
     * 停用：㩒唔到但 focus 得到（讀屏講「已停用」）：電視開住時（唱片夾喺電視後面）、
     * 字母盤開住時（B-086 ④）
     */
    disabled?: boolean;
    /**
     * 壓碟喺所有碟下面（T-118、D125）：呢個嘅樣收埋（轉盤層有一份，`SpindleArt`），但照㩒得、
     * focus 照留（同一個元素，唔使重新 mount）
     */
    concealed?: boolean;
    /** 新嘅碟滑緊去轉盤：focus 框唔畫喺郁緊嘅碟上面（S-295） */
    sliding?: boolean;
    /** 字母盤開住：壓碟淡出（感應圓同 focus 框唔淡；D125） */
    faded?: boolean;
    /** 唱片壓碟（黑膠）定唱片夾（CD 開關）；預設跟碟款開關（D124） */
    hubKind?: HubKind;
    onPress: () => void;
    /** 收返歌單之後 focus 返呢度（S-074） */
    ref?: Ref<SVGGElement>;
}

type SpindleArtProps = Pick<SpindleProps, 'layout' | 'mode' | 'progress' | 'accent' | 'hubKind'>;

/**
 * 唱片壓碟／唱片夾嘅樣（陰影 + 本體 + icon）：真嘅掣同碟滑緊時轉盤層嗰份（T-118）共用。
 * 黑膠 = 唱片壓碟（設計稿第 21 版補一 weightFace()；D124）；CD 開關 = 第 20 版唱片夾
 */
export const SpindleArt = (props: SpindleArtProps) => {
    const { layout, mode, progress, accent, hubKind = hubKindFor() } = props;
    const { disc } = layout;
    const r = hubRadius(layout, hubKind);
    const face = { r, mode, progress, accent };
    const at = `translate(${disc.x} ${disc.y})`;
    if (hubKind === HUB_KIND.CLAMP) {
        // CD 開關：markup 同第 20 版一模一樣（partsMarkup snapshot）
        return (
            <>
                <Shadow cx={disc.x} cy={disc.y} r={r} {...SPINDLE_SHAPE.shadow} />
                <g data-part="clamp" transform={at}>
                    <ClampFace {...face} />
                </g>
            </>
        );
    }
    // 壓碟嘅落影喺 RecordWeight 入面（第 25 版 recordWeightReal：光喺右上，影落左下）
    return (
        <g data-part="weight" transform={at}>
            <RecordWeight r={r} weight={layout.weight} />
            <WeightFace {...face} weight={layout.weight} />
        </g>
    );
};

/**
 * 唱片機中間嗰粒 play / pause 掣：固定喺轉盤正中，唔跟碟郁（Functional Spec CR-002「唱片夾同碟」、D124；
 * 設計稿第 21 版補一 spindle()）。黑膠係中軸上嘅唱片壓碟，CD 開關係唱片夾；感應範圍同 focus 兩款一樣
 */
export const Spindle = (props: SpindleProps) => {
    const { layout, mode, target, disabled = false, onPress, ref } = props;
    const { concealed = false, sliding = false, faded = false } = props;
    return (
        <g
            ref={ref}
            className="spindle"
            aria-label={labelOf(mode, target)}
            // 平時唔出呢啲屬性（同設計稿移植嘅 markup 一致）
            aria-disabled={disabled || undefined}
            data-concealed={concealed || undefined}
            data-sliding={sliding || undefined}
            data-faded={faded || undefined}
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
            <FocusRing cx={layout.disc.x} cy={layout.disc.y} r={px(spindleHitRadius(layout))} />
        </g>
    );
};
