import { useMemo } from 'react';
import type { TvView } from '../../app/tvView';
import { SPLIT_TV, SPLIT_TV_FRAME } from '../../stage/layouts/splitTv';
import { StageContext, useStageFitContext } from '../../stage/StageContext';
import { cssVars } from '../../utils/cssVars';
import type { TextMeasure } from '../../utils/textMeasure';
import { splitTvFit } from './splitTvFit';
import { Tv, type TvHandlers } from './Tv';

/** 同 Stage 嘅 CSS 變數一樣嘅小數位 */
const CSS_PRECISION = 4;
const px = (value: number) => `${value.toFixed(CSS_PRECISION)}px`;

interface SplitTvProps {
    tv: TvView;
    handlers: TvHandlers;
    measure?: TextMeasure;
}

/**
 * Duo 打開・橫嘅 MV 電視（T-091f；共用決定 #3）：手機電視（同一個 Tv 元件：升起、開機、熄機、失敗、掣、旋鈕、
 * 模糊層、Esc、㩒薄紗）放喺左右置中、佔滿舞台高度嘅框（`SPLIT_TV_FRAME`）。框入面 `--u` = 電視單位，
 * StageContext = 框自己嘅縮放（splitTvFit）；模糊層照舊蓋成個舞台（tv.css `.tv-frame .tv-veil`）
 */
export const SplitTv = (props: SplitTvProps) => {
    const stage = useStageFitContext();
    const fit = useMemo(() => splitTvFit(stage), [stage]);
    const style = cssVars({
        '--u': px(fit.unit),
        '--stage-extra': 0,
        '--tv-stage-u': px(stage.unit),
        '--tv-frame-x': px(SPLIT_TV_FRAME.x * stage.unit),
        '--tv-frame-w': px(SPLIT_TV_FRAME.width * stage.unit),
    });
    return (
        <StageContext.Provider value={fit}>
            <div className="tv-frame" data-part="tv-frame" style={style}>
                <Tv layout={SPLIT_TV} {...props} />
            </div>
        </StageContext.Provider>
    );
};
