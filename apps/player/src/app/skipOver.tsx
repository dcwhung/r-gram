import { createContext, type ReactNode, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { useStageFitContext } from '../stage/StageContext';
import { StageSvg } from '../stage/StageSvg';

/** 上下撥預覽要畫喺邊層（T-093d）：null = 照舊喺唱片機入面（手機、Duo） */
const SkipOverContext = createContext<SVGGElement | null>(null);

/**
 * HomeView 上下撥預覽壓暗成個舞台（CR-031 D228）：設計稿 scene() 嘅 prevNext 喺三粒細掣、左上資訊、旋鈕上面，
 * 所以預覽搬去貼頂組後面一層（`layer`，放入 StageSvg `over`）。座標同貼底組一樣（向下移多出嚟嘅高度），
 * 預覽本身唔使改。`wanted` = false（手機、Duo）就冇呢層，markup 不變
 */
const useSkipOver = (wanted: boolean) => {
    const [target, setTarget] = useState<SVGGElement | null>(null);
    const fit = useStageFitContext();
    const layer = wanted ? (
        <g ref={setTarget} data-part="skip-over" transform={`translate(0 ${fit.extraUnits})`} />
    ) : null;
    return { target: wanted ? target : null, layer };
};

/** 有上面嗰層就搬過去畫（portal：state 同手勢照留喺唱片機）；冇就原位 */
export const useSkipOverPortal = (node: ReactNode): ReactNode => {
    const target = useContext(SkipOverContext);
    return node && target ? createPortal(node, target) : node;
};

type StageSvgProps = Parameters<typeof StageSvg>[0];

/** StageSvg + 上下撥預覽嘅上層（`wanted`：版面壓暗成個舞台先有，useSkipOver） */
export const SkipOverStage = ({ wanted, over, ...groups }: StageSvgProps & { wanted: boolean }) => {
    const skipOver = useSkipOver(wanted);
    return (
        <SkipOverContext.Provider value={skipOver.target}>
            <StageSvg
                {...groups}
                over={
                    <>
                        {skipOver.layer}
                        {over}
                    </>
                }
            />
        </SkipOverContext.Provider>
    );
};
