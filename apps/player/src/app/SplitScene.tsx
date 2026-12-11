import { type ReactNode, useRef, useState } from 'react';
import { createLiveTurn } from '../components/disc-stack/liveTurn';
import { SPLIT_DECK } from '../stage/layouts/duoSplit';
import { PaneBackdrop } from '../stage/PaneBackdrop';
import { PaneFrame } from '../stage/PaneFrame';
import { SplitStageSvg } from '../stage/SplitStageSvg';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { MachineDeck } from './MachineDeck';
import type { HomeHandlers } from './Turntable';

interface SplitSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 左屏內容（資訊、三粒細掣、旋鈕同字母盤、分欄歌單欄；T-091d）：喺伸過摺位嘅唱片機上面 */
    controls?: ReactNode;
}

/**
 * Duo 打開・橫主頁（CR-030 D220；設計稿 splitMarkup）：1080 × 755 舞台分兩屏，中間摺位冇嘢。
 * 次序：左屏底色 → 右屏成部唱片機（SPLIT_DECK：轉盤、碟、唱臂；可以跨摺位伸入左屏）→ 左屏內容，
 * 咁伸過嚟嘅轉盤喺左屏底色上面、左屏控件下面（字母盤開咗時旁邊嘅碟喺歌單後面見到）。
 * 擰緊時碟疊跟手指嘅位置（liveTurn）喺呢度建立：左屏旋鈕寫、右屏碟疊讀（T-091d 接上）。
 * 未接入 App（T-091f）
 */
export const SplitScene = ({ view, handlers, measure, controls = null }: SplitSceneProps) => {
    const [liveTurn] = useState(createLiveTurn);
    const spindleRef = useRef<SVGGElement>(null);
    const faceRef = useRef<SVGPathElement>(null);
    return (
        <SplitStageSvg>
            <PaneFrame side="left">
                <PaneBackdrop />
            </PaneFrame>
            <PaneFrame side="right" spill>
                <PaneBackdrop />
                <MachineDeck
                    {...{ view, handlers, measure, liveTurn, spindleRef, faceRef }}
                    layout={SPLIT_DECK}
                    screws={SPLIT_DECK.screws.points}
                    scrim={false}
                />
            </PaneFrame>
            <PaneFrame side="left">{controls}</PaneFrame>
        </SplitStageSvg>
    );
};
