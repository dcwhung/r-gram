import { VersionText } from '../components/info-block/VersionText';
import { pressable } from '../components/pressable';
import { px } from '../components/svgNumber';
import { t } from '../i18n/t';
import { bleedSpan, DESIGN_WIDTH } from '../stage/fitStage';
import { SPLIT_CONTROLS } from '../stage/layouts/duoSplit';
import { useStageFitContext } from '../stage/StageContext';
import type { TextMeasure } from '../utils/textMeasure';
import type { HomeView } from './homeView';
import { TopInfo } from './TopInfo';

/** 弧線歌單嘅過場：打開（in）、收返（out，T-163）；冇 = null */
export type ListMotion = 'in' | 'out' | null;

interface SplitListCoverProps {
    view: HomeView;
    measure: TextMeasure;
    /** 同右屏弧線歌單一齊行嘅過場（暗層淡入淡出；arcList.css） */
    motion: ListMotion;
    /** 收返歌單（已經包好收起過場同 focus 交接；useArcListHandlers） */
    onClose: () => void;
    /** 有新版本等緊：版本號喺版本掣入面（喺暗層下面），呢度唔再寫 */
    updating: boolean;
}

/** 暗層用弧線歌單嘅過場 class（arcList.css：arc-list--in／--out 入面嘅 arc-veil） */
const coverClass = (motion: ListMotion) =>
    motion ? `split-list-cover arc-list arc-list--${motion}` : 'split-list-cover arc-list';

/**
 * Duo 打開・橫弧線歌單開住時嘅左屏（CR-030 D221；設計稿 splitListCover()）：暗層蓋住成個左屏（旋鈕、三粒細掣、
 * 歌單欄一齊壓暗），㩒左屏任何位 = 先收歌單（同右屏暗層一樣行收起過場），唔觸發底下嘅掣。
 * 鍵盤同手機一樣：Tab 只停右屏暗層一次「關閉歌單」（呢塊唔入 Tab 次序），Esc 收。
 * 碟名同框入面嗰首照手機用白字喺暗層上面，只係睇（唔接收㩒，㩒落去都係收歌單）
 */
export const SplitListCover = ({
    view,
    measure,
    motion,
    onClose,
    updating,
}: SplitListCoverProps) => {
    const fit = useStageFitContext();
    const span = bleedSpan(fit, fit.extraUnits);
    return (
        <>
            <g data-part="split-list-cover" className={coverClass(motion)}>
                <rect
                    data-part="split-list-cover-veil"
                    className="arc-veil"
                    x={0}
                    y={px(span.y)}
                    width={DESIGN_WIDTH}
                    height={px(span.height)}
                    fill="#000"
                    opacity={SPLIT_CONTROLS.list.veil}
                    aria-label={t('list.close')}
                    // 淨係畀手指㩒：讀屏同 Tab 用右屏暗層嗰粒「關閉歌單」（同手機一樣得一粒，W-132）
                    aria-hidden="true"
                    {...pressable(onClose, false, false)}
                />
            </g>
            <g className={motion ? `list-info-${motion}` : undefined} pointerEvents="none">
                <TopInfo layout={SPLIT_CONTROLS} view={view} measure={measure} listOpen />
                {updating ? null : <VersionText version={SPLIT_CONTROLS.info.version} dark />}
            </g>
        </>
    );
};
