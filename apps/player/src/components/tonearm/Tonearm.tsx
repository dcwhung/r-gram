import type { ArmSide, StageLayout } from '../../stage/layouts';
import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
import { ArmBase } from './ArmBase';
import { ArmLed } from './ArmLed';
import {
    type ArmTurn,
    armFrame,
    COUNTERWEIGHT_AT,
    HEAD_AT,
    PIVOT_AT,
    RIGHT_TURN,
    sideFrame,
    turn,
} from './armFrame';
import { COUNTERWEIGHT, HEADSHELL, HUB } from './armParts';
import { type ArmLeadIn, type ArmPose, armLook } from './armPose';
import { ArmShadow } from './ArmShadow';
import { ArmTube } from './ArmTube';
import { Shapes } from './Shapes';
import './tonearm.css';

interface TonearmProps {
    arm: StageLayout['arm'];
    /** 泊位｜落針（播緊）｜升針（暫停） */
    pose: ArmPose;
    /** 由泊位開始播嘅開場進行緊邊段（`useArmLeadIn`）；唔傳 = 冇開場 */
    leadIn?: ArmLeadIn;
    /** 淡出咗（揀碟期間）：姿勢變就即時到位，冇轉動過場（tonearm.css） */
    instant?: boolean;
    glow: string;
    /**
     * 方向（CR-026 D214）：right（預設）= 主畫面；left = 喺 `arm` 嘅軸心左右反轉（J 頭向左），
     * 反轉之後再轉 `turnDeg`（細唱片機、橫向提示頁）。落影喺元件入面換算返畫面方向（向左下）。
     * 冇傳 = 跟版面 `arm.side`、`arm.turnDeg`（Duo 打開・橫右屏，CR-030）；版面都冇 = 主畫面
     */
    side?: ArmSide;
    turnDeg?: number;
}

type SwingProps = Pick<TonearmProps, 'arm' | 'pose' | 'leadIn' | 'instant' | 'glow'> & {
    armTurn: ArmTurn;
};

/** 唱臂本身（跟住轉）：臂管、配重、軸心帽、銀色唱頭、小燈；預覽座標 */
const ArmBody = ({ playDeg, lit, glow }: { playDeg: number; lit: boolean; glow: string }) => (
    <g data-part="arm-body" transform={armFrame(playDeg)}>
        <ArmTube />
        <g transform={COUNTERWEIGHT_AT}>
            <Shapes list={COUNTERWEIGHT} />
        </g>
        <g transform={PIVOT_AT}>
            <Shapes list={HUB} />
        </g>
        <g transform={HEAD_AT}>
            <Shapes list={HEADSHELL} />
        </g>
        <ArmLed lit={lit} glow={glow} />
    </g>
);

/** 底座（唔郁）同以軸心轉動、升降嘅唱臂 */
const ArmSwing = ({ arm, pose, leadIn = null, instant = false, glow, armTurn }: SwingProps) => {
    const look = armLook(pose, leadIn);
    const deg = look.onDisc ? arm.playDeg : arm.parkDeg;
    return (
        <>
            <ArmBase arm={arm} armTurn={armTurn} />
            <g
                data-part="arm"
                data-instant={instant || undefined}
                className="tonearm-arm"
                style={{ transform: `translate(${arm.x}px, ${arm.y}px) ${turn(deg)}` }}
            >
                <g
                    data-part="arm-lift"
                    className="tonearm-lift"
                    style={{ transform: `scale(${look.lifted ? ARM_SKIN.liftScale : 1})` }}
                >
                    <ArmShadow
                        deg={deg}
                        playDeg={arm.playDeg}
                        lifted={look.lifted}
                        armTurn={armTurn}
                    />
                    <ArmBody playDeg={arm.playDeg} lit={look.lit} glow={glow} />
                </g>
            </g>
        </>
    );
};

/**
 * 擬真唱臂（CR-019 D173；設計稿第 25 版 tonearmReal）：底座固定；J 位臂以軸心轉動（泊位 ↔ 碟上面），
 * 泊位同播放係同一隻臂轉唔同角度；升針 = 成支臂以軸心放大少少、落影移遠。
 * 角度同升降寫喺 inline style 嘅 transform，過場由 tonearm.css 做（減少動態效果時冇過場）。
 * 版面 `arm.scale`（Duo）喺外層縮放成支唱臂（底座、臂、落影位移一齊縮，同設計稿 ARM_RS 一樣）。
 */
export const Tonearm = ({ side, turnDeg, ...props }: TonearmProps) => {
    const { arm } = props;
    const armTurn = {
        side: side ?? arm.side ?? RIGHT_TURN.side,
        turnDeg: turnDeg ?? arm.turnDeg ?? RIGHT_TURN.turnDeg,
    };
    const frame = sideFrame(arm, armTurn, arm.scale);
    if (frame === null) return <ArmSwing {...props} armTurn={armTurn} />;
    // 反向：外層放喺軸心，唱臂喺外層入面由原點畫
    return (
        <g data-part="arm-side" data-side={armTurn.side} transform={frame}>
            <ArmSwing {...props} arm={{ ...arm, x: 0, y: 0 }} armTurn={armTurn} />
        </g>
    );
};
