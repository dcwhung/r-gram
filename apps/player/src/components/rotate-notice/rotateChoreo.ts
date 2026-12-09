/*
 * 轉歌編排（純函數；CR-024、D207）：同 app 一樣——字同封面淡出 → 唱針升起 → 唱臂移返泊位 → 舊碟滑走 →
 * 新碟由右邊滑入 → 唱臂轉入、落針。每步 `at` 係由開始起計嘅毫秒，時長全部用 MOTION token。
 */
import { MOTION } from '../../config/motion';
import type { ArmPose } from '../tonearm/armPose';

/** 碟嘅位置：centre 喺轉盤上；left 滑走咗；right 喺轉盤右邊等住（即時擺位、冇過場） */
export type Slot = 'centre' | 'left' | 'right';

/** 新碟擺到右邊之後等一格先滑入（令瀏覽器先畫出起點，過場先行得到） */
export const SLOT_FRAME_MS = 50;

export interface ChoreoPatch {
    pose?: ArmPose;
    slot?: Slot;
    textOut?: boolean;
}

export interface ChoreoStep {
    at: number;
    patch: ChoreoPatch;
    /** 呢刻先換成最新載入嘅歌（舊碟已經滑走） */
    swap?: true;
    /** 呢刻收起資料（冇歌） */
    clear?: true;
}

interface ChangeInput {
    hasPrevious: boolean;
    reduceMotion: boolean;
    pose: ArmPose;
}

const { needleDropMs, tonearmMs, discChangeMs } = MOTION.scene;

/** 新碟滑入，完咗字淡入、唱臂去目標姿勢 */
const slideIn = (from: number, pose: ArmPose): ChoreoStep[] => [
    { at: from, patch: { slot: 'centre' } },
    { at: from + discChangeMs, patch: { pose, textOut: false } },
];

/** 舊碟退場：升針、泊位、滑走；回傳最後一步嘅時間 */
const slideOut = (): { steps: ChoreoStep[]; end: number } => {
    const out = needleDropMs + tonearmMs;
    return {
        steps: [
            { at: 0, patch: { pose: 'lifted', textOut: true } },
            { at: needleDropMs, patch: { pose: 'parked' } },
            { at: out, patch: { slot: 'left' } },
        ],
        end: out + discChangeMs,
    };
};

export const changeSteps = ({ hasPrevious, reduceMotion, pose }: ChangeInput): ChoreoStep[] => {
    if (reduceMotion) {
        return [{ at: 0, patch: { pose, slot: 'centre', textOut: false }, swap: true }];
    }
    if (!hasPrevious) {
        return [
            { at: 0, patch: { slot: 'right', textOut: true }, swap: true },
            ...slideIn(SLOT_FRAME_MS, pose),
        ];
    }
    const { steps, end } = slideOut();
    return [
        ...steps,
        { at: end, patch: { slot: 'right' }, swap: true },
        ...slideIn(end + SLOT_FRAME_MS, pose),
    ];
};

/** 歌被卸載（冇歌）：舊碟退場，最後收起資料、轉做空盤 */
export const unloadSteps = (reduceMotion: boolean): ChoreoStep[] => {
    if (reduceMotion) {
        return [{ at: 0, patch: { pose: 'parked', slot: 'left', textOut: false }, clear: true }];
    }
    const { steps, end } = slideOut();
    return [...steps, { at: end, patch: { textOut: false }, clear: true }];
};
