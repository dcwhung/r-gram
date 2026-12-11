import type { TvView } from '../../app/tvView';
import type { TvLayout } from '../../stage/layouts';
import { SIDE_TV_SKIN } from '../../stage/layouts/skin/tvSide';
import type { TextMeasure } from '../../utils/textMeasure';
import { truncateLine } from '../../utils/truncateLine';
import { ratio } from '../svgNumber';
import { Blurred } from './TvEffects';

/* 設計稿 tvScreenInfo()：玻璃座標（預覽 px，原點 = 玻璃左上），由片底向下量 */
const { info, glass } = SIDE_TV_SKIN;
const { picture } = glass;
const MV_LABEL = 'MV';
const LEFT = picture.x + info.inset;
const ROOM = picture.w - info.inset * 2;
const TOP = picture.y + picture.h;
const ROW = TOP + info.rowDown;
const CENTRE = { x: picture.x + picture.w / 2, y: picture.y + picture.h / 2 };

const baseline = (size: number) => ratio(ROW + size * info.baseline);

interface SideScreenInfoProps {
    tv: TvLayout;
    view: TvView;
    measure: TextMeasure;
}

/** 歌名放唔落就截短（設計稿 breakAt + …） */
const fittedTitle = ({ tv, view, measure }: SideScreenInfoProps) => {
    const font = {
        family: 'cjk',
        size: info.size.title,
        weight: tv.typography.weights.bold,
        spacing: 0,
    } as const;
    return truncateLine(view.title, ROOM, (text) => measure(text, font));
};

/** 指示燈（著燈色）+ `MV`、已播時間（右對齊） */
const TopRow = ({ view }: Pick<SideScreenInfoProps, 'view'>) => {
    const led = { cx: ratio(LEFT + info.led), cy: ratio(ROW) };
    return (
        <>
            <Blurred std={info.ledHalo.std} fill={view.glow} opacity={info.ledHalo.opacity}>
                <circle {...led} r={info.led + info.ledHalo.grow} />
            </Blurred>
            <circle data-part="tv-screen-led" {...led} r={info.led} fill={view.glow} />
            <text
                className="tv-info-mv"
                x={ratio(LEFT + info.led * 2 + info.ledGap)}
                y={baseline(info.size.mv)}
                fontSize={info.size.mv}
                fill={info.mv.color}
                fillOpacity={info.mv.opacity}
            >
                {MV_LABEL}
            </text>
            <text
                data-part="tv-screen-time"
                className="tv-info-time"
                x={ratio(LEFT + ROOM)}
                y={baseline(info.size.time)}
                textAnchor="end"
                fontSize={info.size.time}
                letterSpacing={info.time.spacing}
                fill={info.time.color}
                fillOpacity={info.time.opacity}
            >
                {view.timeText}
            </text>
        </>
    );
};

/** 進度線：淡白底 + 專輯色 */
const Progress = ({ view }: Pick<SideScreenInfoProps, 'view'>) => {
    const { line } = info;
    const box = { x: ratio(LEFT), y: ratio(TOP + info.lineDown), height: line.h, rx: line.rx };
    const done = Math.max(line.h, ROOM * view.progress);
    return (
        <>
            <rect {...box} width={ratio(ROOM)} fill={line.track} fillOpacity={line.trackOpacity} />
            <rect {...box} data-part="tv-screen-progress" width={ratio(done)} fill={view.accent} />
        </>
    );
};

/**
 * Duo 打開・橫側板電視嘅 MV 資訊（CR-030 D220；設計稿 tvScreenInfo）：喺片下面嘅黑邊（玻璃入面）：
 * 指示燈 + `MV` + 時間、歌名、進度線；同片一齊開機／熄機（tv.css `.tv-screen-info`，以片中心縮放）
 */
export const SideScreenInfo = (props: SideScreenInfoProps) => (
    <g transform={`translate(${ratio(CENTRE.x)} ${ratio(CENTRE.y)})`}>
        <g className="tv-screen-info" data-part="tv-screen-info">
            <g transform={`translate(${ratio(-CENTRE.x)} ${ratio(-CENTRE.y)})`}>
                <TopRow view={props.view} />
                <text
                    data-part="tv-screen-title"
                    className="tv-info-title"
                    x={ratio(LEFT)}
                    y={ratio(TOP + info.titleDown)}
                    fontSize={info.size.title}
                    fill={info.title.color}
                    fillOpacity={info.title.opacity}
                >
                    {fittedTitle(props)}
                </text>
                <Progress view={props.view} />
            </g>
        </g>
    </g>
);
