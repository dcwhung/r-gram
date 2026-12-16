import type { TvView } from '../../app/tvView';
import type { TvLayout } from '../../stage/layouts';
import { SIDE_TV_SKIN, sideSkinOf } from '../../stage/layouts/skin/tvSide';
import type { TextMeasure } from '../../utils/textMeasure';
import { truncateLine } from '../../utils/truncateLine';
import { ratio } from '../svgNumber';
import { MV_LABEL } from './mvLabel';
import { Blurred } from './TvEffects';

/* 設計稿 tvScreenInfo()：玻璃座標（預覽 px，原點 = 玻璃左上），由片底向下量；片嘅位跟機身高（T-167f） */
const { info } = SIDE_TV_SKIN;
const HALF = 2;

/** 字嘅左邊、闊度、片底、第一行中心、片中心（開機縮放原點） */
const placeOf = (tv: TvLayout) => {
    const { picture } = sideSkinOf(tv).glass;
    const top = picture.y + picture.h;
    return {
        left: picture.x + info.inset,
        room: picture.w - info.inset * 2,
        top,
        row: top + info.rowDown,
        centre: { x: picture.x + picture.w / HALF, y: picture.y + picture.h / HALF },
    };
};

type Place = ReturnType<typeof placeOf>;

const baseline = (place: Place, size: number) => ratio(place.row + size * info.baseline);

interface SideScreenInfoProps {
    tv: TvLayout;
    view: TvView;
    measure: TextMeasure;
}

/** 歌名放唔落就截短（設計稿 breakAt + …） */
const fittedTitle = ({ tv, view, measure }: SideScreenInfoProps, room: number) => {
    const font = {
        family: 'cjk',
        size: info.size.title,
        weight: tv.typography.weights.bold,
        spacing: 0,
    } as const;
    return truncateLine(view.title, room, (text) => measure(text, font));
};

/** 指示燈（著燈色）+ `MV`、已播時間（右對齊） */
const TopRow = ({ view, place }: Pick<SideScreenInfoProps, 'view'> & { place: Place }) => {
    const led = { cx: ratio(place.left + info.led), cy: ratio(place.row) };
    return (
        <>
            <Blurred std={info.ledHalo.std} fill={view.glow} opacity={info.ledHalo.opacity}>
                <circle {...led} r={info.led + info.ledHalo.grow} />
            </Blurred>
            <circle data-part="tv-screen-led" {...led} r={info.led} fill={view.glow} />
            <text
                className="tv-info-mv"
                x={ratio(place.left + info.led * 2 + info.ledGap)}
                y={baseline(place, info.size.mv)}
                fontSize={info.size.mv}
                fill={info.mv.color}
                fillOpacity={info.mv.opacity}
            >
                {MV_LABEL}
            </text>
            <text
                data-part="tv-screen-time"
                className="tv-info-time"
                x={ratio(place.left + place.room)}
                y={baseline(place, info.size.time)}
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
const Progress = ({ view, place }: Pick<SideScreenInfoProps, 'view'> & { place: Place }) => {
    const { line } = info;
    const box = {
        x: ratio(place.left),
        y: ratio(place.top + info.lineDown),
        height: line.h,
        rx: line.rx,
    };
    const done = Math.max(line.h, place.room * view.progress);
    return (
        <>
            <rect
                {...box}
                width={ratio(place.room)}
                fill={line.track}
                fillOpacity={line.trackOpacity}
            />
            <rect {...box} data-part="tv-screen-progress" width={ratio(done)} fill={view.accent} />
        </>
    );
};

/**
 * Duo 打開・橫側板電視嘅 MV 資訊（CR-030 D220；設計稿 tvScreenInfo）：喺片下面嘅黑邊（玻璃入面）：
 * 指示燈 + `MV` + 時間、歌名、進度線；同片一齊開機／熄機（tv.css `.tv-screen-info`，以片中心縮放）
 */
export const SideScreenInfo = (props: SideScreenInfoProps) => {
    const place = placeOf(props.tv);
    const { centre } = place;
    return (
        <g transform={`translate(${ratio(centre.x)} ${ratio(centre.y)})`}>
            <g className="tv-screen-info" data-part="tv-screen-info">
                <g transform={`translate(${ratio(-centre.x)} ${ratio(-centre.y)})`}>
                    <TopRow view={props.view} place={place} />
                    <text
                        data-part="tv-screen-title"
                        className="tv-info-title"
                        x={ratio(place.left)}
                        y={ratio(place.top + info.titleDown)}
                        fontSize={info.size.title}
                        fill={info.title.color}
                        fillOpacity={info.title.opacity}
                    >
                        {fittedTitle(props, place.room)}
                    </text>
                    <Progress view={props.view} place={place} />
                </g>
            </g>
        </g>
    );
};
