import type { ReactNode } from 'react';
import { cssVars } from '../utils/cssVars';
import { DeskContext } from './DeskContext';
import type { StageMode } from './deviceClass';
import { DESIGN_WIDTH, type StageFit } from './fitStage';
import { DESK } from './layouts/desk';
import './stage.css';
import { StageContext } from './StageContext';
import { useStageFit } from './useStageFit';

const CSS_PRECISION = 4;

/**
 * 舞台嘅 CSS 變數（設喺外框，舞台同入面所有元件都讀得到）：
 * - `--u`：1 個設計單位（1080 基準）等於幾多 px；尺寸一律寫 `calc(var(--u) * N)`
 * - `--stage-extra`：畫面比 9:16 高出幾多單位（底部對齊嘅元件用）
 * - `--stage-bleed-top`、`--stage-bleed-bottom`：舞台上下延伸到螢幕邊嘅高度（單位；T-117）
 */
const stageVariables = (fit: StageFit) =>
    cssVars({
        '--u': `${fit.unit.toFixed(CSS_PRECISION)}px`,
        '--stage-width-units': DESIGN_WIDTH,
        '--stage-height-units': fit.heightUnits.toFixed(CSS_PRECISION),
        '--stage-extra': fit.extraUnits.toFixed(CSS_PRECISION),
        '--stage-offset-x': `${fit.offsetX.toFixed(CSS_PRECISION)}px`,
        '--stage-offset-y': `${fit.offsetY.toFixed(CSS_PRECISION)}px`,
        '--stage-bleed-top': fit.bleedTop.toFixed(CSS_PRECISION),
        '--stage-bleed-bottom': fit.bleedBottom.toFixed(CSS_PRECISION),
    });

/** 電腦機身（CR-033）嘅數值交畀 stage.css：圓角（設計單位）、高光線、落影（CSS px） */
const DESK_VARIABLES = cssVars({
    '--desk-corner-units': DESK.cornerUnits.toFixed(CSS_PRECISION),
    '--desk-edge-width': `${DESK.edge.widthPx}px`,
    '--desk-shadow-dy': `${DESK.shadow.dyPx}px`,
    '--desk-shadow-blur': `${DESK.shadow.blurPx}px`,
    '--desk-shadow-opacity': DESK.shadow.opacity,
});

interface StageProps {
    children: ReactNode;
    /** 有全畫面嘅嘢蓋住（「請打直」，T-039）：讀屏同 Tab 都唔入舞台 */
    covered?: boolean;
    /**
     * 邊個舞台（useStageFit）：直度 1080 × 1920（預設）、Duo 打開・橫 1080 × 755（上下左右置中；CR-030 T-091f）、
     * 闔上・直 1080 × 1552（T-166c）、打開・直 1080 × 1546（T-167g）
     */
    mode?: StageMode;
    /**
     * 電腦機身（CR-033 D239–D242；useDeskFrame）：外框 = 有圓角、落影、高光線嘅機身，擺喺枱面上；
     * 只喺 `split` 有效（useStageFit 用 fitDeskStage）
     */
    desk?: boolean;
}

/**
 * 舞台：成個播放端畫面嘅容器。舞台只佔安全區入面嘅位（狀態列、動態島、底部指示條以外），
 * 所以元件唔使理安全區；擺位、感應範圍全部喺舞台入面。
 * 外框（T-117、B-094）由螢幕頂去到螢幕底、闊度同舞台一樣：舞台底色同貼底嘅唱片機畫到外框邊先剪，
 * 唔再喺安全區邊裁走。延伸嗰兩段由兩塊透明嘅擋板蓋住：㩒落去同以前（㩒到舞台外面）一樣，乜都唔觸發。
 * 電腦（`desk`，CR-033）：外框 = 機身矩形（唔延伸），圓角剪住入面所有 SVG 同 HTML 層，外面係枱面。
 */
export const Stage = ({
    children,
    covered = false,
    mode = 'portrait',
    desk = false,
}: StageProps) => {
    const body = desk && mode === 'split';
    const fit = useStageFit(mode, body);
    const style = body ? { ...stageVariables(fit), ...DESK_VARIABLES } : stageVariables(fit);
    return (
        <StageContext.Provider value={fit}>
            <DeskContext.Provider value={body}>
                <div
                    className={body ? 'stage-frame stage-frame--desk' : 'stage-frame'}
                    data-testid="stage-frame"
                    style={style}
                >
                    <div
                        className="stage"
                        data-testid="stage"
                        inert={covered}
                        aria-hidden={covered || undefined}
                    >
                        {children}
                    </div>
                    <div
                        className="stage-guard stage-guard--top"
                        data-part="stage-guard"
                        aria-hidden="true"
                    />
                    <div
                        className="stage-guard stage-guard--bottom"
                        data-part="stage-guard"
                        aria-hidden="true"
                    />
                </div>
            </DeskContext.Provider>
        </StageContext.Provider>
    );
};
