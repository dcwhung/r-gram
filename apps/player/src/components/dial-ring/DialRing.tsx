import type { CSSProperties } from 'react';
import { polar, scaleAngle } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { isLatin } from '../../utils/isLatin';
import { useRespread } from '../knob/useRespread';
import { px, ratio } from '../svgNumber';
import { dialShowsLetter } from './dialLetters';
import { DialPlate } from './DialPlate';
import { DIAL_SHAPE } from './dialShape';
import { dialKeyDelayMs } from './dialTiming';
import './dialRing.css';

interface DialRingProps {
    layout: StageLayout;
    /** 每格嘅標記（有 ♥ 時最尾係 ♥，唔畫：♥ 掣自己會滑出嚟） */
    keys: readonly string[];
    current: number;
    open: boolean;
    accent: string;
    /** 最尾一格係 ♥（冇收藏 = 冇，D141：每格都係真碟） */
    hasHeart?: boolean;
}

const ORIGIN = { x: 0, y: 0 };

/**
 * 一格嘅位置同過場：打開時由旋鈕邊彈出去字母圈，順時針逐個遲少少。收返（T-132）唔逐個遲：
 * 同底盤一齊淡走，位置淡走完先跳返起點（dialRing.css 嘅 data-open='false'）
 */
const keyStyle = (
    layout: StageLayout,
    pos: number,
    positions: number,
    open: boolean,
): CSSProperties => {
    const { dial } = layout;
    const k = open ? 1 : dial.keyFrom;
    const at = polar(ORIGIN, dial.letters * k, scaleAngle(layout, pos, positions));
    return {
        transform: `translate(${px(at.x)}px, ${px(at.y)}px) scale(${ratio(k)})`,
        opacity: open ? 1 : 0,
        transitionDelay: open ? `${Math.round(dialKeyDelayMs(pos, positions, true))}ms` : undefined,
    };
};

const Letter = ({ text, on, layout }: { text: string; on: boolean; layout: StageLayout }) => {
    const latin = isLatin(text);
    const size = (on ? layout.dial.current : layout.dial.other) * (latin ? 1 : DIAL_SHAPE.cjkScale);
    const face = latin ? 'latin' : 'cjk';
    return (
        <text
            data-part="dial-letter"
            className={`dial-letter dial-letter--${face}${on ? ' dial-letter--current' : ''}`}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={px(size)}
        >
            {text}
        </text>
    );
};

/**
 * 轉碟時環繞旋鈕嘅字母盤（設計稿 dialRing()；Functional Spec D28）：半透明底盤、揀中格嘅專輯色弧、
 * 每格一個字母或者細點（dialShowsLetter）。打開：底盤由旋鈕邊向外擴（回彈），字母順時針逐個彈出；收返倒轉。
 * 有冇 ♥ 碟一變（D141），字母用 scaleRespread 一齊轉去新位置（`data-respread`）。
 * 純裝飾（讀屏由旋鈕嘅 slider 讀），唔接受 pointer；擰嘅感應範圍喺旋鈕入面（DialHit，D140）。
 */
export const DialRing = ({
    layout,
    keys,
    current,
    open,
    accent,
    hasHeart = true,
}: DialRingProps) => {
    const { knob } = layout;
    const positions = keys.length;
    const respreading = useRespread(positions);
    const onHeart = hasHeart && current === positions - 1;
    return (
        <g
            data-part="dial-ring"
            className="dial-ring"
            data-open={open}
            data-respread={respreading}
            aria-hidden="true"
            pointerEvents="none"
            transform={`translate(${knob.x} ${knob.y})`}
        >
            <DialPlate
                layout={layout}
                open={open}
                accent={accent}
                markDeg={onHeart ? null : scaleAngle(layout, current, positions)}
            />
            {(hasHeart ? keys.slice(0, -1) : keys).map((text, pos) => (
                <g
                    key={pos}
                    data-part="dial-key"
                    data-current={pos === current}
                    className="dial-key"
                    style={keyStyle(layout, pos, positions, open)}
                >
                    {dialShowsLetter(layout, pos, current, positions) ? (
                        <Letter text={text} on={pos === current} layout={layout} />
                    ) : (
                        <circle data-part="dial-dot" className="dial-dot" r={layout.dial.dotR} />
                    )}
                </g>
            ))}
        </g>
    );
};
