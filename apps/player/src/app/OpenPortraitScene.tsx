import { LidTv } from '../components/tv/LidTv';
import type { TvHandlers } from '../components/tv/Tv';
import { DUO_OPEN_PORTRAIT } from '../stage/layouts/duoOpenPortrait';
import type { TextMeasure } from '../utils/textMeasure';
import { HomeScene, type HomeHandlers } from './HomeScene';
import type { HomeView } from './homeView';
import { MvDeck } from './MvDeck';
import { OpenPortraitFold } from './OpenPortraitFold';
import type { UpdateAction } from './TopGroup';
import type { TvView } from './tvView';

interface OpenPortraitSceneProps {
    view: HomeView;
    handlers: HomeHandlers;
    measure: TextMeasure;
    /** 有新版本等緊（T-109）：機蓋右上版本號變成掣 */
    update?: UpdateAction | null;
    /** MV 電視（機蓋電視，T-167f）；收埋咗 = null */
    tv?: TvView | null;
    tvHandlers?: TvHandlers | null;
    /** 轉機時電視已經開住：一出就係升完嘅樣（S-866） */
    tvRisen?: boolean;
    /** 而家播到邊（秒）：歌書跟歌行用（T-082）；冇畀 = 0 */
    clock?: () => number;
}

type OverProps = Pick<OpenPortraitSceneProps, 'view' | 'measure'> & {
    mv: TvView | null;
    risen: boolean;
    updating: boolean;
};

/**
 * 唱片機上面嗰層：開住 MV = 唱盤嗰半嘅 MV 資訊（MvDeck；摺位由機蓋電視畫喺電視上面，S-928）；
 * 歌書開住（連收返緊）冇摺位（S-927：設計稿歌書分支冇 lidLook()）；其餘 = 摺位
 */
const Over = ({ view, measure, mv, risen, updating }: OverProps) => {
    const layout = DUO_OPEN_PORTRAIT;
    if (mv) return <MvDeck {...{ layout, view, measure, risen, updating }} tv={mv} />;
    return view.booklet ? null : <OpenPortraitFold fold={layout.fold} />;
};

/**
 * Duo 打開・直主頁（CR-030 D220；設計稿 openPortraitInner()、lidLook()）：一塊 1080 × 1546 畫布，同手機主頁
 * 一樣嘅唱片機（HomeScene：TopGroup 貼頂 = 機蓋：碟名、年份、版本號（更新掣）、拎住另一隻碟時嘅細唱片機；
 * Turntable 貼底 = 唱盤：碟、轉盤、反向唱臂、旋鈕同刻度、碟疊、三粒細掣、螺絲），數字全部讀 DUO_OPEN_PORTRAIT；
 * 最上面係摺位（OpenPortraitFold）。比設計比例高時唱盤向下移，摺位對螢幕正中。
 * 機蓋歌資訊卡（T-167c）；機蓋分欄歌單欄（T-167d：版面有 `heldTracks.grid`，TopLists 用 SplitTrackGrid，幾時出跟手機，
 * 欄喺機蓋唔跟唱盤伸長）；弧線歌單同手機一樣全畫面（沿唱盤嘅碟，㩒碟面先收歌單欄再開，D127）。
 * 機蓋歌書（T-167e：BookletLayer 認到 `lidFade` 就用 LidBooklet；歌書開住冇摺位、冇左上字）。
 * MV（T-167f）：電視喺機蓋（LidTv），唱盤嗰半顯示 MV 資訊（MvDeck）；背後 inert、focus 交接同手機一樣（HomeScene）。
 * App 喺 Duo 打開・直（`stageMode` = openPortrait）用佢（T-167g）；時鐘（`clock`）交落 HomeScene，歌書跟歌行用（W-173）
 */
export const OpenPortraitScene = ({
    update = null,
    tv = null,
    tvHandlers = null,
    tvRisen = false,
    ...machine
}: OpenPortraitSceneProps) => {
    const mv = tv && tvHandlers ? tv : null;
    const { view, measure } = machine;
    return (
        <HomeScene
            {...machine}
            {...{ update, tv, tvHandlers, tvRisen }}
            layout={DUO_OPEN_PORTRAIT}
            TvLayer={LidTv}
            over={<Over {...{ view, measure, mv }} risen={tvRisen} updating={update !== null} />}
        />
    );
};
