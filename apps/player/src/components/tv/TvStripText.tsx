import type { TvLayout } from '../../stage/layouts';
import { TV_SKIN, tvSkinK } from '../../stage/layouts/skin/tv';
import { ratio } from '../svgNumber';
import { MV_LABEL } from './mvLabel';
import { Blurred } from './TvEffects';

/* 設計稿第 25 版 tvSetReal()「底部一行」嘅指示燈同字（凹刻：白色錯位 + 字） */
const { led, emboss } = TV_SKIN.strip;
/** 歌名比基線低 1（設計稿 textY + 1） */
const TITLE_DY = 1;

/** 指示燈（著燈色 view.glow；D180 灰色專輯 = 預設綠）：光暈 → 燈 → 左上反光（預覽 px × k） */
export const TvLed = ({ tv, glow }: { tv: TvLayout; glow: string }) => {
    const { x, dy } = tv.strip.led;
    const k = ratio(tvSkinK(tv.w));
    return (
        <g data-part="tv-led" transform={`translate(${x} ${tv.strip.textY + dy}) scale(${k})`}>
            <Blurred std={led.halo.std} fill={glow} opacity={led.halo.opacity}>
                <circle r={led.halo.r} />
            </Blurred>
            <circle
                r={led.r}
                fill={glow}
                stroke={led.stroke.color}
                strokeWidth={led.stroke.width}
            />
            <circle
                cx={led.glint.dx}
                cy={led.glint.dy}
                r={led.glint.r}
                fill="#fff"
                opacity={led.glint.opacity}
            />
        </g>
    );
};

interface TvStripTextProps {
    tv: TvLayout;
    title: string;
    time: string;
}

/** `MV`、歌名、已播時間；`echo` = 底下嗰份白色錯位（冇 data-part） */
const Words = ({ tv, title, time, echo = false }: TvStripTextProps & { echo?: boolean }) => {
    const { strip } = tv;
    return (
        <>
            <text className="tv-mv" x={strip.mv.x} y={strip.textY} fontSize={strip.mv.size}>
                {MV_LABEL}
            </text>
            <text
                data-part={echo ? undefined : 'tv-title'}
                className="tv-title"
                x={strip.title.x}
                y={strip.textY + TITLE_DY}
                fontSize={strip.title.size}
            >
                {title}
            </text>
            <text
                data-part={echo ? undefined : 'tv-time'}
                className="tv-time"
                x={strip.lineX + strip.lineW}
                y={strip.textY}
                textAnchor="end"
                fontSize={strip.time.size}
                letterSpacing={strip.time.spacing}
            >
                {time}
            </text>
        </>
    );
};

/** 字：一份白色向下錯位喺底（凹刻，讀屏唔讀），一份深色喺面 */
export const TvStripText = (props: TvStripTextProps) => {
    const dy = ratio(emboss.dy * tvSkinK(props.tv.w));
    return (
        <>
            <g
                className="tv-emboss"
                transform={`translate(0 ${dy})`}
                fill={emboss.color}
                opacity={emboss.opacity}
                aria-hidden="true"
            >
                <Words {...props} echo />
            </g>
            <Words {...props} />
        </>
    );
};
