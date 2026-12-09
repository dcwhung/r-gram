import type { KeyboardEvent, PointerEvent, Ref } from 'react';
import { ringPath } from '../components/disc/ringPath';
import { pressable } from '../components/pressable';
import { t } from '../i18n/t';
import { spindleHitRadius } from '../stage/geometry';
import type { StageLayout } from '../stage/layouts';
import './discFace.css';

/** 碟面上下撥（T-140；useSkip）：pointer、鍵盤後備，同撥完嗰下 click 唔當輕㩒 */
export interface DiscFaceSkip {
    canSkip: boolean;
    onPointerDown: (event: PointerEvent) => void;
    onPointerMove: (event: PointerEvent) => void;
    onPointerUp: (event: PointerEvent) => void;
    onPointerCancel: (event: PointerEvent) => void;
    /** 撥過之後嗰下 click：true = 吞咗 */
    takeClick: () => boolean;
    /** ↑ ↓：做咗就回 true */
    onKeyDown: (event: KeyboardEvent) => boolean;
}

interface DiscFaceProps {
    layout: StageLayout;
    onPress: () => void;
    skip?: DiscFaceSkip;
    /** 收返歌單之後 focus 返呢度（打開歌單嗰粒掣） */
    ref?: Ref<SVGPathElement>;
}

/** 輕㩒照舊開歌單；撥過嗰下唔開。pointer 同鍵盤先畀撥，再畀 pressable */
const faceHandlers = (onPress: () => void, skip: DiscFaceSkip | undefined) => {
    const press = pressable(() => {
        if (!skip?.takeClick()) onPress();
    });
    if (!skip) return press;
    return {
        ...press,
        onPointerDown: (event: PointerEvent) => {
            press.onPointerDown(event);
            skip.onPointerDown(event);
        },
        onPointerMove: skip.onPointerMove,
        onPointerUp: skip.onPointerUp,
        // 兩個都要叫：pressable 要清「停用時㩒落」嘅記錄（B-088 ⑤、B-136）
        onPointerCancel: (event: PointerEvent) => {
            press.onPointerCancel(event);
            skip.onPointerCancel(event);
        },
        onKeyDown: (event: KeyboardEvent) => {
            if (!skip.onKeyDown(event)) press.onKeyDown(event);
        },
    };
};

/**
 * 主頁嘅碟面（設計稿「碟面：打開歌單（唱片機壓暗，歌名沿碟弧線排）」；Functional Spec FR-005、US-004；T-037）：
 * 透明嘅感應範圍蓋住成隻碟，中間留返唱片夾嘅感應範圍（唱片夾喺佢下面，照㩒得）；唱臂、細掣、旋鈕喺佢上面。
 * 只喺主頁（字母盤收埋）先有，拎住另一隻碟都有（homeView.canOpenList；B-086 ②）。唱片夾一定係 play，
 * 所以開弧線歌單一律經呢粒掣（入 Tab 次序）。
 * T-140（D162、D165）：有歌載入就可以上下撥（上一首／重頭播起／下一首），focus 喺度時 ↑ ↓ 一樣；
 * 撥得先講兩個鍵（aria-keyshortcuts、aria-description）
 */
export const DiscFace = ({ layout, onPress, skip, ref }: DiscFaceProps) => (
    <path
        ref={ref}
        data-part="disc-face"
        className="disc-face"
        transform={`translate(${layout.disc.x} ${layout.disc.y})`}
        d={ringPath(layout.disc.r, spindleHitRadius(layout))}
        fillRule="evenodd"
        fill="transparent"
        aria-label={t('list.open')}
        aria-keyshortcuts={skip?.canSkip ? 'ArrowUp ArrowDown' : undefined}
        aria-description={skip?.canSkip ? t('list.skipKeys') : undefined}
        {...faceHandlers(onPress, skip)}
    />
);
