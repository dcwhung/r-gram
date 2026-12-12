import { useMemo } from 'react';
import type { ArcListView } from '../../app/listView';
import { useStable } from '../../hooks/useLatest';
import { arcRowPitch, arcRowSpec } from '../../stage/arcRows';
import { bleedSpan } from '../../stage/fitStage';
import type { StageLayout } from '../../stage/layouts';
import { useStageFitContext } from '../../stage/StageContext';
import type { TextMeasure } from '../../utils/textMeasure';
import { px } from '../svgNumber';
import './arcList.css';
import { ArcEmpty, ArcVeil } from './ArcParts';
import { ArcListbox } from './ArcListbox';
import { useArcScroll } from './useArcScroll';
import { useListFocus } from './useListFocus';

interface ArcTrackListProps {
    layout: StageLayout;
    list: ArcListView;
    /** 碟名（listbox 嘅無障礙名） */
    albumTitle: string;
    measure: TextMeasure;
    /** 㩒暗位、Esc：收返 */
    onClose: () => void;
    /** 捲到停低：中心位置換咗另一首 */
    onFocusTrack: (trackId: string) => void;
    /** Enter／空白鍵：播中心位置嗰首（行唔㩒得，W-051） */
    onPlay: (trackId: string) => void;
    /** 啱啱打開、行緊打開過場（app/useListEntrance；減少動態效果時 false） */
    entering: boolean;
    /** 收緊、行緊收返過場（T-163；app/useListClosing；減少動態效果時 false） */
    closing?: boolean;
    /** 暗層左邊由邊度起（Duo 打開・橫右屏 = −摺位闊；冇 = 0） */
    veilLeft?: number;
}

/**
 * 弧線歌單（設計稿第 21 版「歌單（㩒碟面）」「歌單（專輯未有歌）」listLayer()；Functional Spec US-004、D23、D25、D39）：
 * 暗層（中間留唱片夾個窿）→ 沿碟弧線排嘅歌名（第 23 版補四：冇 highlight 框，揀中嗰首粗、最光、歌號專輯色）。
 * 打開同歌書一樣（D127，`entering` = `arc-list--in`）：暗層淡入、歌名由中心位置沿弧線展開；
 * 收返係打開嘅倒轉（T-163 CR-028 D216，`closing` = `arc-list--out`）；
 * 第 20 版頭尾相接：最後一首之後一格接駁位，再落就係第一首（ArcListbox、arcRing）。中心位置係揀中嗰首，㩒唱片夾（play）播佢；
 * 行唔㩒得（W-051）：㩒行冇反應；㩒行以外嘅暗位或者 Esc 收返。拖動、滾輪、鍵盤沿弧線捲（useArcScroll）。
 * 喺貼頂組（螺絲上面、左上資訊下面），內容用碟嘅座標（貼底，加返多出嚟嘅高度）。
 */
/** 過場 class：打開（in）、收返（out） */
const listClass = ({ entering, closing }: Pick<ArcTrackListProps, 'entering' | 'closing'>) => {
    if (closing) return 'arc-list arc-list--out';
    return entering ? 'arc-list arc-list--in' : 'arc-list';
};

export const ArcTrackList = (props: ArcTrackListProps) => {
    const { layout, list } = props;
    const fit = useStageFitContext();
    const { unit, extraUnits } = fit;
    const veil = bleedSpan(fit, extraUnits); // 暗層蓋埋螢幕頂同底嘅延伸（T-117；貼底組座標）
    const onFocus = useStable(props.onFocusTrack);
    const onPlay = useStable(props.onPlay);
    const spec = useMemo(() => arcRowSpec(layout), [layout]);
    const { rootRef, dragHandlers, offset, active, onKeyDown } = useArcScroll({
        rows: list.rows,
        initial: list.focusIndex,
        pitch: arcRowPitch(spec),
        perPage: Math.floor(layout.list.visible),
        unit,
        thresholdPx: layout.list.dragThresholdPx,
        onFocus,
        onPlay,
    });
    useListFocus(rootRef, props.onClose);
    const scroll = { offset, active, onKeyDown };
    return (
        <g ref={rootRef} data-part="arc-list" className={listClass(props)} {...dragHandlers}>
            <g transform={`translate(0 ${px(extraUnits)})`}>
                <ArcVeil
                    layout={layout}
                    top={veil.y}
                    height={veil.height}
                    onClose={props.onClose}
                    left={props.veilLeft}
                />
                {list.rows.length === 0 ? (
                    <ArcEmpty layout={layout} text={list.emptyText} />
                ) : (
                    <ArcListbox {...props} {...scroll} />
                )}
            </g>
        </g>
    );
};
