import { VersionText } from '../components/info-block/VersionText';
import { DEF, ref } from '../components/metal/defIds';
import { Screws } from '../components/metal/Screws';
import { rotateView } from '../components/rotate-notice/rotateView';
import { StageGrain } from '../components/textures/StageGrain';
import { bleedSpan, DESIGN_WIDTH } from '../stage/fitStage';
import type { DuoOpenPortraitLayout } from '../stage/layouts/splitTypes';
import { useStageFitContext } from '../stage/StageContext';
import type { TextMeasure } from '../utils/textMeasure';
import { foldLineY } from '../stage/foldLine';
import type { HomeView } from './homeView';
import { mvCardView, mvDeckClass } from './mvDeckView';
import { TopInfo } from './TopInfo';
import { isLowerHalf } from './Turntable';
import type { TvView } from './tvView';
import './mvDeck.css';

interface MvDeckProps {
    layout: DuoOpenPortraitLayout;
    view: HomeView;
    tv: TvView;
    measure: TextMeasure;
    /** 轉機返嚟電視已經開住（S-866）：唔再入場 */
    risen: boolean;
    /** 有新版本等緊：版本掣喺機蓋（電視後面），呢度唔寫版本號 */
    updating: boolean;
}

/** 機蓋嘅字搬落唱盤嗰半：碟名同年份、歌資訊卡（MV 嘅狀態同時間）；音量條跟 MV 播唔播 */
const DeckInfo = ({ layout, view, tv, measure, updating }: Omit<MvDeckProps, 'risen'>) => {
    const song = rotateView(view);
    const card = song
        ? { layout: layout.nowCard, view: mvCardView(song, tv), phase: 'shown' as const }
        : null;
    const shown = { ...view, holding: false, songHidden: false, barsMoving: tv.active === 'play' };
    return (
        <>
            <TopInfo layout={layout} view={shown} measure={measure} listOpen={false} card={card} />
            {updating ? null : <VersionText version={layout.info.version} dark={false} />}
        </>
    );
};

/**
 * Duo 打開・直開住 MV 時唱盤嗰半（T-167f；設計稿 mvDeck()、用戶 2026-12-10）：唔要控件，跟足播緊時機蓋嘅樣：
 * 底色（蓋住唱片機）、螺絲、機蓋嘅字向下移到摺位（大字碟名 + 年份、版本號、歌資訊卡）。
 * 開 MV 時淡入上移、熄機時淡出落（露返唱片機）。只係畫面：電視開住時背後成層 inert，讀屏由電視講
 */
export const MvDeck = (props: MvDeckProps) => {
    const fit = useStageFitContext();
    const span = bleedSpan(fit);
    const screws = props.layout.screws.points
        .filter(isLowerHalf)
        .map(({ x, y }) => ({ x, y: y + fit.extraUnits }));
    return (
        <g
            data-part="mv-deck"
            className={mvDeckClass(props.tv.phase, props.risen)}
            aria-hidden="true"
        >
            <rect y={span.y} width={DESIGN_WIDTH} height={span.height} fill={ref(DEF.stage)} />
            <StageGrain y={span.y} height={span.height} />
            <Screws points={screws} />
            <g
                data-part="mv-deck-info"
                transform={`translate(0 ${foldLineY(fit, props.layout.fold.y)})`}
            >
                <DeckInfo {...props} />
            </g>
        </g>
    );
};
