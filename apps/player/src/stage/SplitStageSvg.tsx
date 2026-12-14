import type { ReactNode } from 'react';
import { useDesk } from './DeskContext';
import { DESK } from './layouts/desk';
import { SPLIT } from './layouts/duoSplit';
import { StageCanvas } from './StageCanvas';

/**
 * Duo 打開・橫嘅 SVG 畫布（CR-030 D220；設計稿 splitMarkup：viewBox 0 0 1080 755、成個舞台一塊底色，wrap() 冇幼紋）：
 * 1 個 SVG 單位 = 1 個舞台單位，上下延伸到螢幕邊（同 StageSvg，T-117）。冇貼頂貼底兩組：
 * 內容係兩屏（PaneFrame），中間摺位冇嘢（見到呢塊底色）。
 * 電腦機身（CR-033 D241）：每屏唔畫底色（PaneBackdrop），成部機淨係呢塊漸層；幼紋跟 DESK.grain（D245）
 */
export const SplitStageSvg = ({ children }: { children: ReactNode }) => {
    const desk = useDesk();
    return (
        <StageCanvas heightUnits={SPLIT.height} grain={desk && DESK.grain}>
            {children}
        </StageCanvas>
    );
};
