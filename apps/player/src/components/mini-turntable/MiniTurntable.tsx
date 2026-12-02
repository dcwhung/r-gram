import type { MiniView } from '../../app/miniView';
import { t } from '../../i18n/t';
import { miniHitBox, miniScale } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { ChromeFade } from '../chrome-fade/ChromeFade';
import { Disc } from '../disc/Disc';
import { Platter } from '../platter/Platter';
import { pressable } from '../pressable';
import { HubCap } from '../spindle/HubCap';
import { px, ratio } from '../svgNumber';
import { Tonearm } from '../tonearm/Tonearm';
import { captionKeys, MiniCaption } from './MiniCaption';
import './miniTurntable.css';

interface MiniTurntableProps {
    layout: StageLayout;
    mini: MiniView;
    /** 量文字闊度（歌名放唔落就縮字） */
    measure: TextMeasure;
    /** 㩒：放低拎住嘅碟，返去載入嘅碟 */
    onPress: () => void;
    /** 弧線歌單嘅暗層蓋住（照畫）：㩒唔到、Tab 唔到、讀屏唔讀 */
    covered?: boolean;
}

type MachineProps = Pick<MiniTurntableProps, 'layout' | 'mini'>;

/** 同大唱片機一樣嘅零件（轉盤、碟、唱片壓碟／唱片夾、唱臂），以設計單位畫，再成組縮細搬去右上角 */
const Machine = ({ layout, mini }: MachineProps) => {
    const { disc, arm, miniTurntable: centre } = layout;
    const k = miniScale(layout);
    const at = `translate(${disc.x} ${disc.y})`;
    return (
        <g
            data-part="mini-machine"
            transform={`translate(${px(centre.x - disc.x * k)} ${px(centre.y - disc.y * k)}) scale(${ratio(k)})`}
        >
            <Platter layout={layout} />
            <g transform={at}>
                <Disc
                    r={disc.r}
                    layout={layout}
                    discStyle={mini.discStyle}
                    coverUrl={mini.coverUrl}
                    thumbUrl={mini.thumbUrl}
                    accent={mini.accent}
                    favourites={mini.face === 'favourites'}
                    spinning={mini.spinning}
                />
            </g>
            <HubCap layout={layout} />
            {/* 細唱片機出現時唱臂已經喺位，之後只跟播放狀態（冇開場） */}
            <Tonearm arm={arm} pose={mini.armPose} instant glow={mini.glow} />
        </g>
    );
};

/**
 * 右上角細唱片機（設計稿第 18 版 miniTurntable()；Functional Spec FR-043、D58）：拎住另一隻碟時照播載入嘅碟。
 * 成組（連兩行字）係一粒掣，㩒 = 返去載入嘅碟。唔顯示時淡出（chromeFade），唔接受 pointer、唔入 Tab 次序。
 */
export const MiniTurntable = (props: MiniTurntableProps) => {
    const { layout, mini, measure, onPress, covered = false } = props;
    const box = miniHitBox(layout);
    const active = mini.shown && !covered;
    return (
        <ChromeFade part="mini-turntable" hidden={!mini.shown}>
            <g
                data-part="mini-button"
                aria-label={t(captionKeys(mini).back, { title: mini.title })}
                aria-hidden={covered || undefined}
                {...pressable(onPress, !active, active)}
            >
                <rect
                    data-part="mini-hit"
                    x={box.left}
                    y={box.top}
                    width={box.right - box.left}
                    height={box.bottom - box.top}
                    fill="transparent"
                />
                <Machine layout={layout} mini={mini} />
                <MiniCaption layout={layout} mini={mini} measure={measure} />
            </g>
        </ChromeFade>
    );
};
