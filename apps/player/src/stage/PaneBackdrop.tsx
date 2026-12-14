import { StageGradient } from '../components/metal/StageGradient';
import { useSvgId } from '../components/svgId';
import { StageGrain } from '../components/textures/StageGrain';
import { useDesk } from './DeskContext';
import { DESIGN_WIDTH } from './fitStage';
import { DUO_PANE_HEIGHT } from './layouts/duoPane';

interface PaneBackdropProps {
    /**
     * 左邊（屏單位，≤ 0）：右屏用負數向左伸一個摺位闊，摺位就係同一塊機面（B-166 ①，用戶 2026-12-11：
     * 電腦、平板唔好見到一條淺色帶；真 Duo 嘅摺位係實體，填咗都睇唔到）。漸層照排喺屏上面，伸出去嗰截自然接落去
     */
    left?: number;
}

/**
 * 一屏嘅底色（Duo 打開・橫，CR-030；設計稿 stageBg() 喺 pane 入面畫）：同舞台一樣嘅漸層同幼紋，
 * 排喺屏自己嘅 1080 × 1552 上面（光心喺每屏右上）。純裝飾：唔接觸控、唔讀出。
 * 電腦機身（CR-033 D241）唔畫：成部機一塊漸層（StageCanvas），冇兩屏色差、冇摺位接縫
 */
export const PaneBackdrop = ({ left: wanted = 0 }: PaneBackdropProps) => {
    const id = useSvgId('pane-stage');
    const desk = useDesk();
    if (desk) return null;
    // 只會向左伸，唔會縮入屏（S-896）
    const left = Math.min(0, wanted);
    const width = DESIGN_WIDTH - left;
    return (
        <g data-part="pane-backdrop" aria-hidden="true" pointerEvents="none">
            <StageGradient id={id} height={DUO_PANE_HEIGHT} />
            <rect x={left} width={width} height={DUO_PANE_HEIGHT} fill={`url(#${id})`} />
            <StageGrain x={left} y={0} width={width} height={DUO_PANE_HEIGHT} />
        </g>
    );
};
