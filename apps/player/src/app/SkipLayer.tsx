import type { ReactNode } from 'react';
import { SkipPreview } from '../components/arc-list/SkipPreview';
import type { ArmPose } from '../components/tonearm/armPose';
import type { SkipStep, SkipTarget } from '../playback/skipTarget';
import type { StageLayout } from '../stage/layouts';
import type { TextMeasure } from '../utils/textMeasure';
import type { DiscFaceSkip } from './DiscFace';
import type { HomeView } from './homeView';
import { useSkipOverPortal } from './skipOver';
import { useSkip } from './useSkip';

export interface SkipHandlers {
    /** 碟面撥／↑ ↓（T-140）：而家會去邊；null = 冇（無反應） */
    onPeekSkip?: (step: SkipStep) => SkipTarget | null;
    /** 照撥緊時顯示嘅目標換 */
    onSkip?: (target: SkipTarget) => void;
}

interface TurntableSkip {
    /** 碟面嘅 pointer 同鍵盤 */
    face: DiscFaceSkip;
    /** 唱臂姿勢：換咗歌之後唱針輕輕升起（播緊先有） */
    armPose: ArmPose;
    /** 撥緊嘅弧線預覽（碟面上面、唱臂上面，同設計稿 prevnext 層一樣）；冇撥 = null */
    preview: ReactNode;
}

/**
 * 唱片機嘅碟面上下撥（T-140；Functional Spec D162–D165）：碟面（TurntableHub → DiscFace）收手勢同 ↑ ↓，
 * 預覽（SkipPreview）同換歌後唱針升起
 */
export const useTurntableSkip = (
    layout: StageLayout,
    view: HomeView,
    handlers: SkipHandlers,
    measure: TextMeasure,
): TurntableSkip => {
    const skip = useSkip({
        layout,
        canSkip: view.canSkip,
        playing: view.armPose === 'playing',
        onPeek: handlers.onPeekSkip,
        onSkip: handlers.onSkip,
    });
    const face = { canSkip: view.canSkip, ...skip.swipe, onKeyDown: skip.onKeyDown };
    const armPose = skip.needleLifted && view.armPose === 'playing' ? 'lifted' : view.armPose;
    const preview = useSkipOverPortal(
        skip.drag && view.skip ? (
            <SkipPreview
                layout={layout}
                skip={view.skip}
                drag={skip.drag}
                motion={skip.motion}
                measure={measure}
            />
        ) : null,
    );
    return { face, armPose, preview };
};
