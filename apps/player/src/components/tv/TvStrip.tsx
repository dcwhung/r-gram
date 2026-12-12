import type { TvView } from '../../app/tvView';
import type { TvLayout } from '../../stage/layouts';
import { TV_SKIN, tvSkinK } from '../../stage/layouts/skin/tv';
import { truncateLine } from '../../utils/truncateLine';
import type { TextMeasure } from '../../utils/textMeasure';
import { px, ratio } from '../svgNumber';
import { useInsetFilter } from '../textures/realFilters';
import { TvLed, TvStripText } from './TvStripText';

/* 設計稿第 25 版 tvSetReal()「底部一行」：位置喺幾何表（設計單位），大細同顏色喺 skin（預覽 px × k） */
const { groove, dashes } = TV_SKIN.strip;

interface TvStripProps {
    tv: TvLayout;
    view: TvView;
    measure: TextMeasure;
    /** 凹刻虛線（手機有；HomeView 正面控制板款冇，T-093f） */
    dashes?: boolean;
}

/** 歌名放唔落（撞到時間）就截短（設計稿寫死字級，冇講長歌名） */
const fittedTitle = ({ tv, view, measure }: TvStripProps) => {
    const { strip, typography } = tv;
    // 時間用 slab light（量字時當 300）；歌名 CJK 700
    const timeFont = {
        family: 'slab',
        size: strip.time.size,
        weight: typography.weights.light,
        spacing: strip.time.spacing,
    } as const;
    const timeLeft = strip.lineX + strip.lineW - measure(view.timeText, timeFont);
    const room = timeLeft - strip.title.gap - strip.title.x;
    const font = {
        family: 'cjk',
        size: strip.title.size,
        weight: typography.weights.bold,
        spacing: 0,
    } as const;
    return truncateLine(view.title, room, (text) => measure(text, font));
};

/** 凹槽進度線：下面一條白光、灰槽、專輯色進度、內陰影 */
const Progress = ({ tv, view }: Pick<TvStripProps, 'tv' | 'view'>) => {
    const { strip } = tv;
    const k = tvSkinK(tv.w);
    const line = {
        x: strip.lineX,
        y: strip.lineY,
        height: ratio(groove.h * k),
        rx: ratio(groove.rx * k),
    };
    const inset = useInsetFilter(groove.inset);
    const done = Math.max(groove.minW * k, strip.lineW * view.progress);
    return (
        <>
            <rect
                {...line}
                y={px(strip.lineY + groove.shine.dy * k)}
                width={strip.lineW}
                fill={groove.shine.color}
            />
            <rect {...line} width={strip.lineW} fill={groove.track} />
            <rect {...line} data-part="tv-progress" width={px(done)} fill={view.accent} />
            <g transform={`translate(${strip.lineX} ${strip.lineY}) scale(${ratio(k)})`}>
                <rect
                    width={ratio(strip.lineW / k)}
                    height={groove.h}
                    rx={groove.rx}
                    filter={inset}
                />
            </g>
        </>
    );
};

/** 凹刻虛線（取代散熱坑）：白色光線 + 灰線（預覽 px，原點 = 進度線左上） */
const Dashes = ({ tv }: { tv: TvLayout }) => {
    const { lineX, lineY } = tv.strip;
    const k = ratio(tvSkinK(tv.w));
    return (
        <g
            data-part="tv-dashes"
            transform={`translate(${lineX} ${lineY}) scale(${k})`}
            fill="none"
            strokeDasharray={dashes.pattern}
        >
            <path
                d={`M0 ${ratio(dashes.dy + dashes.shine.dy)}h${dashes.w}`}
                stroke="#fff"
                strokeOpacity={dashes.shine.opacity}
            />
            <path
                d={`M0 ${ratio(dashes.dy + dashes.line.dy)}h${dashes.w}`}
                stroke={dashes.line.color}
            />
        </g>
    );
};

/** 機身下面：凹槽進度線（專輯色）、指示燈（著燈色）、`MV` + 歌名、已播時間、凹刻虛線（US-007） */
export const TvStrip = ({ dashes = true, ...props }: TvStripProps) => {
    const { tv, view } = props;
    return (
        <g data-part="tv-strip">
            <Progress tv={tv} view={view} />
            <TvLed tv={tv} glow={view.glow} />
            <TvStripText tv={tv} title={fittedTitle(props)} time={view.timeText} />
            {dashes && <Dashes tv={tv} />}
        </g>
    );
};
