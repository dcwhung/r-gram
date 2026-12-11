import { SplitTv } from '../components/tv/SplitTv';
import type { TvHandlers } from '../components/tv/Tv';
import { PlaybackClock } from '../lyrics/PlaybackClock';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { SplitScene } from './SplitScene';
import type { UpdateAction } from './TopGroup';
import type { HomeHandlers } from './Turntable';
import type { TvView } from './tvView';
import { useTvFocusReturn } from './useTvFocusReturn';
import './homeScene.css';

interface SplitHomeProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 有新版本等緊（T-109）：左屏右上版本號變成掣 */
    update?: UpdateAction | null;
    /** MV 電視（T-060）；收埋咗 = null */
    tv?: TvView | null;
    tvHandlers?: TvHandlers | null;
    /** 轉機時電視已經開住：一出就係升完嘅樣（S-866） */
    tvRisen?: boolean;
    /** 而家播到邊（秒）：歌書跟歌行用（T-082）；冇畀 = 0 */
    clock?: () => number;
}

/** 冇 controller（測試）：位置當 0 */
const NO_CLOCK = () => 0;

/**
 * Duo 打開・橫主頁（CR-030 D220、T-091f）：同手機 HomeScene 一樣嘅層次，只係內容換成兩屏（SplitScene）、
 * 電視換成佔滿兩屏嘅側板電視（SplitTv）。電視開住時背後嗰層 inert（D95 暗層規則），收埋之後 focus 交返 MV 掣
 */
export const SplitHome = ({
    tv = null,
    tvHandlers = null,
    tvRisen = false,
    clock = NO_CLOCK,
    ...scene
}: SplitHomeProps) => {
    const layer = useTvFocusReturn(tv !== null);
    return (
        <PlaybackClock.Provider value={clock}>
            <div ref={layer} className="home-layer" data-part="home-layer" inert={tv !== null}>
                <SplitScene {...scene} />
            </div>
            {tv && tvHandlers && (
                <SplitTv tv={tv} handlers={tvHandlers} measure={scene.measure} risen={tvRisen} />
            )}
        </PlaybackClock.Provider>
    );
};
