import { DUO_OPEN_PORTRAIT } from '../stage/layouts/duoOpenPortrait';
import type { TextMeasure } from '../utils/textMeasure';
import { HomeScene, type HomeHandlers } from './HomeScene';
import type { HomeView } from './homeView';
import { OpenPortraitFold } from './OpenPortraitFold';
import type { UpdateAction } from './TopGroup';

interface OpenPortraitSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 有新版本等緊（T-109）：機蓋右上版本號變成掣 */
    update?: UpdateAction | null;
}

/**
 * Duo 打開・直主頁（CR-030 D220；設計稿 openPortraitInner()、lidLook()）：一塊 1080 × 1546 畫布，同手機主頁
 * 一樣嘅唱片機（HomeScene：TopGroup 貼頂 = 機蓋：碟名、年份、版本號（更新掣）、拎住另一隻碟時嘅細唱片機；
 * Turntable 貼底 = 唱盤：碟、轉盤、反向唱臂、旋鈕同刻度、碟疊、三粒細掣、螺絲），數字全部讀 DUO_OPEN_PORTRAIT；
 * 最上面係摺位（OpenPortraitFold）。比設計比例高時唱盤向下移，摺位對螢幕正中。
 * 機蓋歌資訊卡（T-167c）；機蓋分欄歌單欄（T-167d：版面有 `heldTracks.grid`，TopLists 用 SplitTrackGrid，幾時出跟手機，
 * 欄喺機蓋唔跟唱盤伸長）；弧線歌單同手機一樣全畫面（沿唱盤嘅碟，㩒碟面先收歌單欄再開，D127）。
 * 機蓋歌書（T-167e：BookletLayer 認到 `lidFade` 就用 LidBooklet；歌書開住冇摺位、冇左上字）。
 * 之後嘅任務喺度接：機蓋電視（T-167f，HomeScene 嘅 `tv`）；未接之前用手機做法。未接入 App（T-167g）
 */
export const OpenPortraitScene = ({ update = null, ...machine }: OpenPortraitSceneProps) => (
    <HomeScene
        {...machine}
        update={update}
        layout={DUO_OPEN_PORTRAIT}
        // S-927：設計稿歌書分支冇 lidLook()：歌書開住（連收返緊）唔畫摺位，唔蓋住機蓋歌書
        over={machine.view.booklet ? null : <OpenPortraitFold fold={DUO_OPEN_PORTRAIT.fold} />}
    />
);
