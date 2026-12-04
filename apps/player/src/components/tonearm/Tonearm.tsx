import type { StageLayout } from '../../stage/layouts';
import { ARM_SKIN } from '../../stage/layouts/skin/tonearm';
import { ArmBase } from './ArmBase';
import { ArmLed } from './ArmLed';
import { armFrame, COUNTERWEIGHT_AT, HEAD_AT, PIVOT_AT, turn } from './armFrame';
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
}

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

/**
 * 擬真唱臂（CR-019 D168；設計稿第 25 版 tonearmReal）：底座固定；J 位臂以軸心轉動（泊位 ↔ 碟上面），
 * 泊位同播放係同一隻臂轉唔同角度；升針 = 成支臂以軸心放大少少、落影移遠。
 * 角度同升降寫喺 inline style 嘅 transform，過場由 tonearm.css 做（減少動態效果時冇過場）。
 */
export const Tonearm = ({ arm, pose, leadIn = null, instant = false, glow }: TonearmProps) => {
    const look = armLook(pose, leadIn);
    const deg = look.onDisc ? arm.playDeg : arm.parkDeg;
    return (
        <>
            <ArmBase arm={arm} />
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
                    <ArmShadow deg={deg} playDeg={arm.playDeg} lifted={look.lifted} />
                    <ArmBody playDeg={arm.playDeg} lit={look.lit} glow={glow} />
                </g>
            </g>
        </>
    );
};
