import type { Ref } from 'react';
import { t } from '../../i18n/t';
import { hitSizeUnits, scaleAngle } from '../../stage/geometry';
import type { StageLayout } from '../../stage/layouts';
import { DialHit } from '../dial-ring/DialHit';
import { type LiveTurn, useLiveTurn } from '../disc-stack/liveTurn';
import { DEF, ref } from '../metal/defIds';
import { px } from '../svgNumber';
import { DIAL_PART_PROPS } from './dialParts';
import { KnobBody } from './KnobBody';
import { KnobPointer } from './KnobPointer';
import { KNOB_SHAPE } from './knobShape';
import { KnobScale } from './KnobScale';
import { type KnobTurnOptions, useKnobTurn } from './useKnobTurn';
import { useRespread } from './useRespread';
import './knob.css';

interface KnobProps extends KnobTurnOptions {
    accent: string;
    glow: string;
    /** 讀屏讀嘅而家指住嗰隻碟（碟名） */
    valueText: string;
    /**
     * 俾歌單、歌書蓋住（S-074）：Tab 唔到、讀屏唔讀；唔接新嘅 pointer（CUI-0002：Duo 打開・直機蓋歌書
     * 冇暗層蓋住唱盤）。已經㩒住嘅手勢照做完
     */
    covered?: boolean;
    /** 最尾一格係 ♥（冇收藏 = 冇，D141） */
    heartShown?: boolean;
    /** 碟疊嘅小數位置（CR-032：拖碟疊時指針跟住；冇拖 = null） */
    liveTurn?: LiveTurn;
    /** 旋鈕本身（slider）：♥ 收埋時 focus 交返嚟（S-317） */
    ref?: Ref<SVGGElement>;
}

const { glow: glowRing } = KNOB_SHAPE;

/** 轉碟中外圈著燈 */
const KnobGlow = ({
    knob,
    open,
    glow,
}: Pick<StageLayout, 'knob'> & { open: boolean; glow: string }) => (
    <circle
        data-part="knob-glow"
        data-on={open}
        className="knob-glow"
        pointerEvents="none"
        cx={knob.x}
        cy={knob.y}
        r={knob.r + glowRing.gap}
        fill="none"
        stroke={glow}
        strokeWidth={glowRing.width}
        filter={ref(DEF.glow)}
    />
);

/**
 * 大旋鈕（設計稿第 25 版 knobReal()）：滾花外圈 + 倒角 + 拉絲鋁面；指針（專輯色）指住而家嗰隻碟；轉碟中外圈著燈。
 * 輕㩒開收字母盤、拖住打圈揀碟（指針連續跟手指，到刻度頭尾就停）、鍵盤揀碟（useKnobTurn；D131、D132）；
 * `role="slider"`（Technical Spec 實現注意事項 14）。屬於字母盤（DIAL_PART：㩒佢唔算㩒外面）。
 * 字母盤開住時成個字母盤圓（DialHit，D140、第 22 版補二）都喺呢個 slider 入面、旋鈕感應圈下面：
 * 喺圓入面拖 = 擰，旋鈕以外輕㩒冇反應。刻度線同光圈唔接 pointer。
 */
export const Knob = (props: KnobProps) => {
    const { layout, positions, current, open, accent, glow, valueText, covered = false } = props;
    const { heartShown, ref: sliderRef } = props;
    const { hitRef, liveDeg, handlers } = useKnobTurn(props);
    // CR-032（D233）：拖碟疊時指針跟碟疊位置（擰旋鈕時以手指角度為準）
    const stackLive = useLiveTurn(props.liveTurn);
    const respread = useRespread(positions);
    const { knob } = layout;
    return (
        <>
            <KnobScale {...{ layout, positions, current, accent, heartShown }} />
            <KnobGlow knob={knob} open={open} glow={glow} />
            <g
                ref={sliderRef}
                className="knob"
                role="slider"
                tabIndex={covered ? -1 : 0}
                aria-hidden={covered || undefined}
                aria-label={t('disc.change')}
                aria-valuemin={0}
                aria-valuemax={positions - 1}
                aria-valuenow={current}
                aria-valuetext={valueText}
                {...DIAL_PART_PROPS}
                {...handlers}
                onPointerDown={covered ? undefined : handlers.onPointerDown}
            >
                <DialHit layout={layout} open={open} />
                <circle
                    ref={hitRef}
                    data-part="knob-hit"
                    cx={knob.x}
                    cy={knob.y}
                    r={px(Math.max(knob.r, hitSizeUnits(layout) / 2))}
                    fill="transparent"
                />
                <KnobBody knob={knob} />
                <KnobPointer
                    knob={knob}
                    angle={liveDeg ?? scaleAngle(layout, stackLive ?? current, positions)}
                    accent={accent}
                    live={liveDeg !== null || stackLive !== null}
                    respread={respread}
                />
            </g>
        </>
    );
};
