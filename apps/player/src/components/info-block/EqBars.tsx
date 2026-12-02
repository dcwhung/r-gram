import type { CSSProperties } from 'react';
import type { InfoLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

/** 縮放比例去到兩位小數就夠（設計稿 eqBounce 嘅 --eq-lo、--eq-hi） */
const SCALE_STEPS = 100;
const scale = (value: number): number => Math.round(value * SCALE_STEPS) / SCALE_STEPS;

/** 每條由自己靜止嘅高度縮放：low、high 係相對最高嗰條（設計稿 EQ.low / level、EQ.high / level） */
const bounceRange = (bars: InfoLayout['bars'], level: number) =>
    ({
        '--eq-lo': String(scale(bars.low / level)),
        '--eq-hi': String(scale(bars.high / level)),
    }) as CSSProperties;

interface EqBarsProps {
    bars: InfoLayout['bars'];
    accent: string;
    /** 歌名第一行嘅頂（棒嘅腳跟住佢） */
    top: number;
    /** 播緊：三條上下跳（D129）；否則靜止喺設計稿嘅高度 */
    moving: boolean;
}

/**
 * 歌名前面三條專輯色棒（音量條；設計稿第 21 版 info() 嘅 EQ）：跟歌名第一行。播緊時純 CSS 假跳動
 *（`eq-on`；時長同錯開由 CSS token，infoBlock.css），唔接 Web Audio（D103）。純裝飾，讀屏唔讀
 */
export const EqBars = ({ bars, accent, top, moving }: EqBarsProps) => (
    <g
        data-part="song-bars"
        className={moving ? 'eq-on' : undefined}
        fill={accent}
        aria-hidden="true"
    >
        {bars.levels.map((level, index) => {
            const height = bars.height * level;
            return (
                <rect
                    // 位置就係身份：兩條一樣高都唔會撞 key（backlog B-056 ④）
                    key={index}
                    className="eq-bar"
                    style={bounceRange(bars, level)}
                    x={bars.x + index * bars.step}
                    y={px(top - bars.lift - height)}
                    width={bars.width}
                    height={px(height)}
                    rx={bars.corner}
                />
            );
        })}
    </g>
);
