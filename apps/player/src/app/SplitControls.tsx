import type { LiveTurn } from '../components/disc-stack/liveTurn';
import { VersionText } from '../components/info-block/VersionText';
import { Screws } from '../components/metal/Screws';
import { UpdateButton } from '../components/update-button/UpdateButton';
import type { SplitControlsLayout } from '../stage/layouts/splitTypes';
import type { TextMeasure } from '../utils/textMeasure';
import { DialControls } from './DialControls';
import type { HomeView } from './homeView';
import { MachineButtons } from './MachineButtons';
import { SplitTrackGrid } from './SplitTrackGrid';
import { TopInfo } from './TopInfo';
import type { UpdateAction } from './TopGroup';
import type { HomeHandlers } from './Turntable';

interface SplitControlsProps {
    /** 左屏版面（SPLIT_CONTROLS：歌單欄一直出） */
    layout: SplitControlsLayout;
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 擰緊時碟疊嘅小數位置：呢度嘅旋鈕寫，右屏碟疊讀 */
    liveTurn: LiveTurn;
    /** i 掣：開／收歌書（useBookletClosing） */
    onBooklet: () => void;
    /** 有新版本等緊（T-109）：版本號變成掣 */
    update: UpdateAction | null;
}

/**
 * Duo 打開・橫左屏（CR-030 T-091d；設計稿 scene() part = 'controls'）：螺絲 →（有新版本：版本掣）→
 * 字母盤、旋鈕、♥（DialControls：驅動右屏碟疊）→ 三粒細掣 → 分欄歌單欄 → 碟名歌名（同手機左上一樣）同版本號。
 * 全部用左屏自己嘅 1080 × 1552 座標；狀態同處理同手機一樣（useHome、dialView、holding），只係擺法唔同
 */
export const SplitControls = (props: SplitControlsProps) => {
    const { layout, view, handlers, measure, update } = props;
    return (
        <>
            <g data-part="screws">
                <Screws points={layout.screws.points} />
            </g>
            {update && (
                <UpdateButton
                    layout={layout}
                    measure={measure}
                    onPress={update.onApply}
                    covered={view.listOpen || view.bookletOpen || view.mvOpen}
                />
            )}
            <DialControls {...{ layout, view, handlers }} liveTurn={props.liveTurn} />
            <MachineButtons
                layout={layout}
                view={view}
                onBooklet={props.onBooklet}
                handlers={handlers}
            />
            <SplitTrackGrid layout={layout} view={view} measure={measure} />
            <TopInfo
                layout={layout}
                view={view}
                measure={measure}
                listOpen={false}
                // 弧線歌單開住：左屏成塊壓暗（D221），心形只係圖案，Tab 唔到
                onFavourite={view.listOpen ? undefined : handlers.onFavourite}
            />
            {update ? null : <VersionText version={layout.info.version} />}
        </>
    );
};
