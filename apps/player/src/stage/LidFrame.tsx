import { type ReactNode, useMemo } from 'react';
import { foldLineY } from './foldLine';
import { DESIGN_WIDTH, type StageFit } from './fitStage';
import { LID_HEIGHT } from './layouts/duoLid';
import { StageContext, useStageFitContext } from './StageContext';

/**
 * 畫布嘅縮放 → 機蓋嘅縮放：一單位 = 一單位、冇多出嚟嘅高度（機蓋貼頂）；上面照延伸到螢幕頂，
 * 下面延伸到摺位（比設計比例高時摺位向下移咗，中間嗰截都係機蓋）。機蓋歌書（LidFrame）同機蓋電視（LidTv）共用
 */
export const lidFit = (stage: StageFit, foldY: number): StageFit => ({
    ...stage,
    heightUnits: LID_HEIGHT,
    extraUnits: 0,
    bleedBottom: foldLineY(stage, foldY) - LID_HEIGHT,
});

/** 而家舞台縮放下嘅機蓋縮放（lidFit；記住，舞台冇變就同一個物件）。LidFrame 同 LidTv 共用（S-947） */
export const useLidFit = (foldY: number): StageFit => {
    const stage = useStageFitContext();
    return useMemo(() => lidFit(stage, foldY), [stage, foldY]);
};

/**
 * Duo 打開・直機蓋（T-167e；S-942 由 app 搬嚟，同 PaneFrame 一樣屬舞台；設計稿 openPortraitInner() 嘅
 * `<svg viewBox="0 0 1080 773">`，同 PaneFrame 做法）：畫布頂半一個巢狀 <svg>，入面嘅元件用機蓋自己嘅座標
 *（DUO_LID）同 StageContext（lidFit）。唔裁走邊（機蓋暗層要蓋埋螢幕頂嘅延伸）
 */
export const LidFrame = ({ foldY, children }: { foldY: number; children: ReactNode }) => {
    const fit = useLidFit(foldY);
    return (
        <StageContext.Provider value={fit}>
            <svg
                data-part="lid"
                x={0}
                y={0}
                width={DESIGN_WIDTH}
                height={LID_HEIGHT}
                viewBox={`0 0 ${DESIGN_WIDTH} ${LID_HEIGHT}`}
                overflow="visible"
            >
                {children}
            </svg>
        </StageContext.Provider>
    );
};
