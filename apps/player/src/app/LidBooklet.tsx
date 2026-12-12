import { Booklet } from '../components/booklet/Booklet';
import type { VeilShape } from '../components/booklet/BookletParts';
import { VersionText } from '../components/info-block/VersionText';
import { useSvgId } from '../components/svgId';
import { px } from '../components/svgNumber';
import { DESIGN_WIDTH } from '../stage/fitStage';
import { DUO_LID } from '../stage/layouts/duoLid';
import type { DuoOpenPortraitLayout } from '../stage/layouts/splitTypes';
import { LidFrame } from '../stage/LidFrame';
import { useStageFitContext } from '../stage/StageContext';
import type { TextMeasure } from '../utils/textMeasure';
import { creditsLowered } from './bookletView';
import { foldLineY } from '../stage/foldLine';
import type { HomeView } from './homeView';
import { lidLowering } from './lidView';
import { TopInfo } from './TopInfo';
import type { BookletClosing } from './useBookletClosing';
import '../styles/cardMotion.css';
import './lidBooklet.css';

interface LidBookletProps {
    layout: DuoOpenPortraitLayout;
    view: HomeView;
    measure: TextMeasure;
    booklet: BookletClosing;
    /** 㩒歌名後面嘅心形（T-070） */
    onFavourite: () => void;
    /** 有新版本等緊：版本號喺版本掣入面（機蓋歌書開住，掣喺漸變下面），呢度唔寫 */
    updating: boolean;
}

/** 機蓋唔畫自己嘅暗層（設計稿 PANEL_BARE）：淨係一塊透明嘅「關閉歌書」；虛擬碟心唔開窿 */
const LID_VEIL: VeilShape = { hole: false, clear: true };

/** 打開淡入、收返淡出（同手機歌書暗層一樣嘅時長） */
const motionClass = (base: string, closing: boolean) =>
    `${base} ${base}--${closing ? 'out' : 'in'}`;

/**
 * 歌書暗底（設計稿 lidFade()、LID_FADE）：一塊連續漸變，由螢幕頂（連延伸）到摺位下面 `below` 先完全冇；
 * 唱盤唔另外壓暗。淨係畫面：唔接觸控（三粒細掣喺佢下面照㩒得）、唔讀出
 */
const LidFade = ({ layout, closing }: { layout: DuoOpenPortraitLayout; closing: boolean }) => {
    const fit = useStageFitContext();
    const id = useSvgId('lid-fade');
    const top = 0 - fit.bleedTop;
    const bottom = foldLineY(fit, layout.fold.y) + layout.lidFade.below;
    return (
        <g
            data-part="lid-fade"
            className={motionClass('lid-fade', closing)}
            pointerEvents="none"
            aria-hidden="true"
        >
            <linearGradient
                id={id}
                gradientUnits="userSpaceOnUse"
                x1={0}
                y1={0}
                x2={0}
                y2={px(bottom)}
            >
                {layout.lidFade.stops.map(([at, dim]) => (
                    <stop key={at} className="lid-fade-stop" offset={at} stopOpacity={dim} />
                ))}
            </linearGradient>
            <rect y={px(top)} width={DESIGN_WIDTH} height={px(bottom - top)} fill={`url(#${id})`} />
        </g>
    );
};

/**
 * Duo 打開・直機蓋歌書（T-167e；設計稿 openPortraitInner() 歌書分支、LID_PANEL、splitPanel()）：
 * 連續漸變暗底（LidFade）→ 機蓋（LidFrame，1080 × 773）：歌書（透明「關閉歌書」、右邊曲詞編監、歌詞弧線或者
 * 直身一欄；D203 歌詞落一行、曲詞編監唔落）→ 白字碟名、歌資訊（心形㩒得）同版本號（淡入上移、淡出落）。
 * 唱盤同三粒細掣喺佢下面（BookletLayer）；過場、focus、收返同手機一樣（Booklet、useBookletClosing）
 */
export const LidBooklet = ({ layout, view, measure, booklet, ...head }: LidBookletProps) => {
    if (!view.booklet) return null;
    const lowering = lidLowering(creditsLowered(view));
    return (
        <g data-part="lid-booklet">
            <LidFade layout={layout} closing={booklet.closing} />
            <LidFrame foldY={layout.fold.y}>
                <Booklet
                    layout={DUO_LID}
                    booklet={view.booklet}
                    glow={view.glow}
                    measure={measure}
                    closing={booklet.closing}
                    onClose={booklet.close}
                    playing={view.playing}
                    durationSec={view.durationSec}
                    positionSec={view.positionSec}
                    paused={view.paused}
                    creditsLowered={lowering.credits}
                    lyricDrop={lowering.lyrics}
                    veil={LID_VEIL}
                />
                <g className={motionClass('lid-info', booklet.closing)}>
                    <TopInfo
                        layout={DUO_LID}
                        view={view}
                        measure={measure}
                        listOpen={false}
                        onFavourite={head.onFavourite}
                        dark
                    />
                    {head.updating ? null : <VersionText version={DUO_LID.info.version} dark />}
                </g>
            </LidFrame>
        </g>
    );
};
