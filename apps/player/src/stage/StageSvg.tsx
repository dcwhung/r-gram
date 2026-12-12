import type { ReactNode } from 'react';
import { StageCanvas } from './StageCanvas';
import { useStageFitContext } from './StageContext';

interface StageSvgProps {
    /** 貼頂嘅內容（左上資訊、頂部螺絲、右上版本號） */
    top?: ReactNode;
    /** 貼底嘅內容（唱片機：轉盤、碟、唱片夾、唱臂、細掣、旋鈕、左下螺絲）。畫面比 9:16 高時成組向下移 */
    bottom?: ReactNode;
    /** 畫喺兩組上面、唔跟任何一組郁嘅裝飾（Duo 打開・直嘅摺位，T-167b）；手機冇 */
    over?: ReactNode;
}

/**
 * 舞台嘅 SVG 畫布：1 個 SVG 單位 = 1 個設計單位。高度跟舞台（最少 1920）。
 * 高身手機多出嚟嘅高度留喺兩組中間：`top` 貼頂、`bottom` 貼底，兩組內部位置不變（Functional Spec FR-039）。
 * T-117（B-094）：畫布上下延伸到螢幕邊（viewBox 由 −bleedTop 開始，舞台座標不變）：底色畫滿成個螢幕，
 * 貼底嘅唱片機（轉盤、碟、字母盤、碟疊）喺底部橫條後面繼續畫，唔再喺安全區邊裁走。
 */
export const StageSvg = ({ top, bottom, over }: StageSvgProps) => {
    const fit = useStageFitContext();
    return (
        <StageCanvas heightUnits={fit.heightUnits} grain>
            <g data-anchor="bottom" transform={`translate(0 ${fit.extraUnits})`}>
                {bottom}
            </g>
            <g data-anchor="top">{top}</g>
            {over}
        </StageCanvas>
    );
};
