import { ChromeFade } from '../components/chrome-fade/ChromeFade';
import { SmallButtons } from '../components/small-buttons/SmallButtons';
import type { StageLayout } from '../stage/layouts';
import type { HomeView } from './homeView';
import type { HomeHandlers } from './Turntable';

interface MachineButtonsProps {
    layout: StageLayout;
    view: HomeView;
    /** i 掣：開／收歌書（useBookletClosing 嘅 press） */
    onBooklet: () => void;
    handlers: Pick<HomeHandlers, 'onMv' | 'onMode'>;
}

/**
 * 三粒細掣（i、MV、播放模式；設計稿 buttons）：字母盤開住淡出，鬆手就出返（B-086 ⑤ (i)）；弧線歌單嘅暗層蓋住時
 * 㩒唔到。手機喺貼頂組 BookletLayer（歌書上面）；Duo 打開・橫喺左屏（SplitControls，CR-030）
 */
export const MachineButtons = ({ layout, view, onBooklet, handlers }: MachineButtonsProps) => (
    <ChromeFade part="chrome-buttons" hidden={view.buttonsHidden}>
        <SmallButtons
            layout={layout}
            glow={view.glow}
            hasSong={view.hasSong}
            hasLyrics={view.hasLyrics}
            hasMv={view.hasMv}
            bookletOpen={view.bookletOpen}
            mvOpen={view.mvOpen}
            playing={view.playing}
            mode={view.mode}
            covered={view.listOpen || view.buttonsHidden}
            onBooklet={onBooklet}
            onMv={handlers.onMv}
            onMode={handlers.onMode}
        />
    </ChromeFade>
);
