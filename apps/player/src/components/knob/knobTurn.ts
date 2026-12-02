/*
 * 擰旋鈕（純函數；Functional Spec D131；設計稿第 21 版補二 knobDrag、nearestDisc）。
 * 同真旋鈕一樣：pointer 圍住旋鈕中心轉幾多度，指針就轉幾多度（連續，唔係一格一格跳）。
 * 順時針（螢幕角度增加，y 向下）= 後面嘅碟。到第一隻碟（刻度頭）同最後一格（刻度尾：♥，冇收藏時最後一隻真碟）就停：轉過咗頭嘅角度唔儲起，
 * 一反方向擰指針即刻跟返。碟疊同左上碟名跟最近嗰隻碟（nearestIndex），鬆手吸附去佢。
 */
const HALF_TURN_DEG = 180;
const FULL_TURN_DEG = 360;

export interface KnobTurn {
    /** 指針而家嘅角度（刻度範圍入面） */
    pointerDeg: number;
    /** 上一次 pointer 嘅角度；null = 未有（啱啱㩒落或者喺中心死區入面） */
    lastDeg: number | null;
}

/** 刻度由第一隻碟（fromDeg）去最後一格（toDeg） */
export interface TurnRange {
    fromDeg: number;
    toDeg: number;
}

const clamp = (value: number, low: number, high: number): number =>
    Math.min(high, Math.max(low, value));

export const startTurn = (pointerDeg: number): KnobTurn => ({ pointerDeg, lastDeg: null });

/** 由 from 轉去 to 嘅最短角度（−180 至 180） */
export const turnDelta = (fromDeg: number, toDeg: number): number => {
    const delta = (((toDeg - fromDeg) % FULL_TURN_DEG) + FULL_TURN_DEG) % FULL_TURN_DEG;
    return delta > HALF_TURN_DEG ? delta - FULL_TURN_DEG : delta;
};

/** pointer 去咗 pointDeg（null = 去咗旋鈕中心嘅死區）：指針跟住轉，夾喺刻度頭尾之間 */
export const moveTurn = (turn: KnobTurn, pointDeg: number | null, range: TurnRange): KnobTurn => {
    if (pointDeg === null) return { ...turn, lastDeg: null };
    if (turn.lastDeg === null) return { ...turn, lastDeg: pointDeg };
    const turned = turn.pointerDeg + turnDelta(turn.lastDeg, pointDeg);
    return { pointerDeg: clamp(turned, range.fromDeg, range.toDeg), lastDeg: pointDeg };
};

/** 指針角度最近邊格（0 至 positions − 1） */
export const nearestIndex = (deg: number, range: TurnRange, positions: number): number => {
    const span = range.toDeg - range.fromDeg;
    if (positions <= 1 || span <= 0) return 0;
    const steps = Math.round(((deg - range.fromDeg) * (positions - 1)) / span);
    return clamp(steps, 0, positions - 1);
};

/** 鍵盤：方向鍵逐格（到頭就停）、Home / End 去頭尾；其他鍵 = null */
const KEY_MOVES: Readonly<Record<string, (current: number, last: number) => number>> = {
    ArrowRight: (current) => current + 1,
    ArrowUp: (current) => current + 1,
    ArrowLeft: (current) => current - 1,
    ArrowDown: (current) => current - 1,
    Home: () => 0,
    End: (_current, last) => last,
};

export const keyTarget = (key: string, current: number, positions: number): number | null => {
    if (!Object.hasOwn(KEY_MOVES, key)) return null;
    const last = Math.max(0, positions - 1);
    return clamp(KEY_MOVES[key]?.(current, last) ?? current, 0, last);
};
