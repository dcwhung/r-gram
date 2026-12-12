import { InfoBlock } from '../components/info-block/InfoBlock';
import type { NowCardInfo } from '../components/info-block/NowCard';
import { hitSizeUnits } from '../stage/geometry';
import type { StageLayout } from '../stage/layouts';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';

interface TopInfoProps {
    layout: StageLayout;
    view: HomeView;
    measure: TextMeasure;
    /** 歌單開住（打開期間暗層下面墊一份黑字時係 false，D127） */
    listOpen: boolean;
    /** 心形掣（T-070）；冇畀 = 心形只係圖案（例如歌單、歌書打開期間墊喺下面嗰份） */
    onFavourite?: () => void;
    /** 歌書開住（T-072）：白字（暗層下面墊嗰份黑字係 false） */
    dark?: boolean;
    /** Duo 打開・直機蓋歌資訊卡（T-167c；useNowCard）；冇 = 原本左上排法 */
    card?: NowCardInfo | null;
}

/** 左上資訊（主頁貼頂組）：由主頁衍生值砌 InfoBlock 嘅 props */
export const TopInfo = ({
    layout,
    view,
    measure,
    listOpen,
    onFavourite,
    dark,
    card,
}: TopInfoProps) => (
    <InfoBlock
        info={layout.info}
        album={view.album}
        track={view.track}
        timeText={view.timeText}
        accent={view.accent}
        glow={view.glow}
        measure={measure}
        hitSize={hitSizeUnits(layout)}
        sub={view.albumSub}
        songHidden={view.songHidden}
        barsMoving={view.barsMoving}
        held={view.holding}
        listOpen={listOpen}
        dark={dark}
        listTrack={listOpen ? view.listTrack : null}
        favourite={view.favourite}
        onFavourite={onFavourite}
        origin={view.origin}
        card={card}
    />
);
