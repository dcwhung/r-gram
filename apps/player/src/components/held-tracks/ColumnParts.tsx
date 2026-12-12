import type { ReactNode } from 'react';
import { heldRowHitLeft, heldRowHitRight } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { px } from '../svgNumber';

/** 冇歌嘅碟：欄入面第一行嘅位置寫一行灰字（D39；Favourites 碟冇收藏有自己一句） */
export const EmptyText = ({ layout, text }: { layout: StageLayout; text: string }) => {
    const column = layout.heldTracks;
    return (
        <text
            data-part="held-empty"
            className="held-empty"
            dominantBaseline="central"
            x={column.x}
            y={px(column.top + column.pitch / 2)}
            fontSize={column.size}
        >
            {text}
        </text>
    );
};

/**
 * 欄本身攞到鍵盤 focus 時嘅虛線框（review S-179）：同行嘅範圍一樣闊、同欄一樣高。
 * 喺欄（role="list"）後面嘅兄弟元素，唔受欄嘅 clipPath 剪；淨係畫面
 */
export const ColumnFrame = ({ layout, room }: { layout: StageLayout; room: number }) => (
    <rect
        data-part="held-frame"
        aria-hidden="true"
        pointerEvents="none"
        x={heldRowHitLeft(layout)}
        y={layout.heldTracks.top}
        width={heldRowHitRight(layout) - heldRowHitLeft(layout)}
        height={px(room)}
        fill="none"
    />
);

/**
 * 㩒碟面時歌單欄先收起（D127；設計稿第 21 版 panel-collapse）：以欄頂做原點向上摺埋兼淡出（heldTracks.css），
 * 收埋先開弧線歌單（app/useListOpener）。外層一直都喺度（唔收起時冇 class）：開始收起唔會令欄重新 mount
 */
export const ColumnCollapse = ({
    collapsing,
    top,
    children,
}: {
    collapsing: boolean;
    top: number;
    children: ReactNode;
}) => (
    <g
        className={collapsing ? 'held-collapse' : undefined}
        style={collapsing ? { transformOrigin: `0px ${px(top)}px` } : undefined}
    >
        {children}
    </g>
);
