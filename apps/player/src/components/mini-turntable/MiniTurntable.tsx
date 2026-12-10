import type { MiniView } from '../../app/miniView';
import { t } from '../../i18n/t';
import { miniHitBox } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import type { TextMeasure } from '../../utils/textMeasure';
import { ChromeFade } from '../chrome-fade/ChromeFade';
import { pressable } from '../pressable';
import { sideArm } from '../tonearm/armFrame';
import { Tonearm } from '../tonearm/Tonearm';
import { MachineBody } from './MachineBody';
import { captionKeys, MiniCaption } from './MiniCaption';
import { miniMachineShift } from './miniMachine';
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
    /** 即時出現／消失（T-127：去同返由唱片機替身做過場） */
    instant?: boolean;
}

type MachineProps = Pick<MiniTurntableProps, 'layout' | 'mini'>;

/** 同大唱片機一樣嘅零件（轉盤、碟、唱片壓碟、唱臂），以設計單位畫，再成組縮細搬去右上角 */
const Machine = ({ layout, mini }: MachineProps) => {
    const { x, y, k } = miniMachineShift(layout);
    return (
        <g data-part="mini-machine" transform={`translate(${x} ${y}) scale(${k})`}>
            <MachineBody layout={layout} look={mini} spinning={mini.spinning} />
            {/* 細唱片機出現時唱臂已經喺位，之後只跟播放狀態（冇開場）。CR-026 D211：J 頭向左、軸心喺碟右上 */}
            <Tonearm
                arm={sideArm(layout.arm, layout.miniTurntable.arm)}
                side="left"
                turnDeg={layout.miniTurntable.arm.turnDeg}
                pose={mini.armPose}
                instant
                glow={mini.glow}
            />
        </g>
    );
};

/**
 * 右上角細唱片機（設計稿第 18 版 miniTurntable()；Functional Spec FR-043、D58）：拎住另一隻碟時照播載入嘅碟。
 * 成組（連兩行字）係一粒掣，㩒 = 返去載入嘅碟。唔顯示時淡出（chromeFade；去同返由替身做過場時即時），
 * 唔接受 pointer、唔入 Tab 次序。
 */
export const MiniTurntable = (props: MiniTurntableProps) => {
    const { layout, mini, measure, onPress, covered = false, instant = false } = props;
    const box = miniHitBox(layout);
    const active = mini.shown && !covered;
    return (
        <ChromeFade part="mini-turntable" hidden={!mini.shown} instant={instant}>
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
