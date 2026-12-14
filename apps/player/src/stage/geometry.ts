/*
 * 幾何計算（純函數）：由幾何表計位置同量度淨空。元件同 clearance.test.ts 共用，
 * 量度方法同設計稿嘅量度表一致（_mockups_/home-turntable/src/template.html「量度」一節）。
 */
import { clamp01, DEG_TO_RAD, HALF_TURN_DEG, lerp } from '../utils/math';
import { DESIGN_WIDTH } from './fitStage';
import type { Point, StageLayout } from './layouts/types';

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/** 極座標 → 舞台座標：0° 向右，順時針為正（y 向下） */
export const polar = (centre: Point, radius: number, deg: number): Point => ({
    x: centre.x + radius * Math.cos(deg * DEG_TO_RAD),
    y: centre.y + radius * Math.sin(deg * DEG_TO_RAD),
});

/** 唱臂中線（由軸心以 deg 伸出嘅直線）喺 x 嘅高度（y）：用嚟驗左上歌名同泊位嘅唱臂唔重疊 */
export const armCentreYAt = ({ arm }: StageLayout, deg: number, x: number): number =>
    arm.y + (x - arm.x) * Math.tan(deg * DEG_TO_RAD);

/**
 * 唱臂角度（唱臂座標）→ 畫面角度：外層 transform（components/tonearm/armFrame 嘅 sideFrame：rotate(turnDeg) scale(±1 1)）
 * 先左右反轉（`left`：180° − 角度）再轉 turnDeg；主畫面冇外層，角度唔變
 */
export const armScreenDeg = ({ arm }: StageLayout, deg: number): number => {
    const turn = arm.turnDeg ?? 0;
    return arm.side === 'left' ? turn + HALF_TURN_DEG - deg : turn + deg;
};

/** 圓喺高度 y 嘅左邊緣（x 座標） */
export const circleLeftAt = (centre: Point, radius: number, y: number): number =>
    centre.x - Math.sqrt(radius ** 2 - (y - centre.y) ** 2);

/** 轉盤喺高度 y 嘅左邊緣（x 座標） */
export const platterLeftAt = ({ disc, platter }: StageLayout, y: number): number =>
    circleLeftAt(disc, platter.r, y);

/** 刻度格數：每張專輯一格，有收藏先喺最尾加 ♥ 一格（CR-003 決定 2；CR-013 D141） */
export const positionsFor = (albumCount: number, hasHeart = true): number =>
    hasHeart ? albumCount + 1 : albumCount;

/**
 * 第 pos 格刻度（由 0 開始）嘅角度。弧固定由 fromDeg 去到 toDeg，格數幾多都係平均分佈：
 * 第一格喺弧頭、最尾一格（♥）喺弧尾。得一格（冇專輯）就只有 ♥，喺弧尾。
 */
export const scaleAngle = ({ scale }: StageLayout, pos: number, positions: number): number =>
    positions > 1
        ? scale.fromDeg + (pos * (scale.toDeg - scale.fromDeg)) / (positions - 1)
        : scale.toDeg;

/** 細掣連光圈嘅外半徑 */
export const buttonOuterRadius = ({ buttons }: StageLayout): number =>
    buttons.r + buttons.ringGap + buttons.ringWidth;

/** 最細感應範圍嘅邊長（設計單位） */
export const hitSizeUnits = ({ clearance }: StageLayout): number =>
    clearance.hitPt / (clearance.viewportPt / DESIGN_WIDTH);

/** 唱片夾嘅感應範圍半徑：唱片夾本身（碟孔）同 44pt 規則，取大嗰個 */
export const spindleHitRadius = (layout: StageLayout): number =>
    Math.max(layout.disc.r * layout.hub.clamp, hitSizeUnits(layout) / 2);

/**
 * ♥ = 刻度最後一格，永遠喺弧尾（toDeg），同專輯數無關。平時喺嗰格刻度線外面；
 * 轉碟時（open 0 → 1）沿同一個角度滑出去字母盤。
 */
export const heartPoint = (layout: StageLayout, open = 0): Point => {
    const { knob, scale, dial } = layout;
    const radius = lerp(scale.long + scale.heartGap, dial.letters, open);
    return polar(knob, radius, scale.toDeg);
};

/** ♥ 細，所以感應方格由旋鈕邊向外伸（唔同旋鈕重疊）；轉碟時跟住心形 */
export const heartHitPoint = (layout: StageLayout, open = 0): Point => {
    const { knob, dial, scale } = layout;
    const closed = knob.r + knob.heartHitGap + hitSizeUnits(layout) / 2;
    return polar(knob, lerp(closed, dial.letters, open), scale.toDeg);
};

/** 一隻碟喺轉碟時嘅樣：喺弧上嘅角度（orbitTransform）、大細比例、透明度、白紗透明度 */
export interface DiscPose {
    angle: number;
    scale: number;
    opacity: number;
    veil: number;
}

/** orbitTransform 嘅小數位（同 components/svgNumber 嘅 px、ratio 一樣；角度兩位，同設計稿） */
const PLACES = { length: 10, angle: 100, ratio: 10_000 } as const;
/** 對稱咁四捨五入（正負一樣）：rotate(θ) 同 rotate(−θ) 永遠剛好相反，碟停定時唔會有偏差 */
const roundTo = (value: number, scale: number) =>
    (Math.sign(value) * Math.round(Math.abs(value) * scale)) / scale;

/** 碟疊弧線嘅圓心（設計稿 ORBIT_PIVOT）：轉盤中心喺弧上 startDeg 嗰點 */
export const orbitPivot = ({ disc, orbit }: StageLayout): Point =>
    polar(disc, -orbit.r, orbit.startDeg);

/** 弧上 angle 度嗰點（碟嘅圓心） */
export const orbitCentre = (layout: StageLayout, angle: number): Point =>
    polar(orbitPivot(layout), layout.orbit.r, angle);

/**
 * 碟喺弧上嘅 transform（設計稿第 22 版補三 orbitTransform）：translate(弧心) rotate(θ) translate(半徑) rotate(−θ) scale。
 * CSS 逐個 function 插值，所以過場中間每一格都喺弧線上（直線插值會切過弧心，碟「縮埋一齊」）
 */
export const orbitTransform = (layout: StageLayout, angle: number, scale: number): string => {
    const pivot = orbitPivot(layout);
    const [x, y] = [pivot.x, pivot.y].map((value) => roundTo(value, PLACES.length));
    const turn = roundTo(angle, PLACES.angle);
    const back = turn === 0 ? 0 : -turn;
    return (
        `translate(${x}px, ${y}px) rotate(${turn}deg) ` +
        `translate(${layout.orbit.r}px, 0px) rotate(${back}deg) ` +
        `scale(${roundTo(scale, PLACES.ratio)})`
    );
};

/**
 * 離碟疊位置 offset 張嘅碟（設計稿第 22 版補三 discPose()；offset 可以係小數：擰緊時碟疊連續跟手指）：
 * 揀中嗰隻喺轉盤（弧上 startDeg）；其他碟沿弧線排，同一樣大（補二）、蓋白紗。字母盤閂埋時其他碟散開兼睇唔到；
 * 打開時見到前 showBefore、後 showAfter 張，再出按小數距離淡走
 */
export const orbitPose = ({ orbit }: StageLayout, offset: number, open: boolean): DiscPose => {
    const spread = open ? 1 : 1 + orbit.spread;
    const away = clamp01(Math.abs(offset));
    const edge = clamp01(Math.min(offset + orbit.showBefore + 1, orbit.showAfter + 1 - offset));
    return {
        angle: orbit.startDeg + offset * orbit.stepDeg * spread,
        scale: lerp(1, orbit.scale, away),
        opacity: edge * Math.max(1 - away, open ? 1 : 0),
        veil: orbit.veil * away,
    };
};

/**
 * 指針角度 → 碟疊位置（小數；設計稿第 22 版補三 stackPosAt）：刻度平均分佈，所以喺相鄰兩格之間線性插值；
 * 去到刻度頭尾就停
 */
export const stackPositionAt = (layout: StageLayout, deg: number, positions: number): number => {
    const { fromDeg, toDeg } = layout.scale;
    if (positions <= 1) return 0;
    const position = ((deg - fromDeg) * (positions - 1)) / (toDeg - fromDeg);
    return Math.min(positions - 1, Math.max(0, position));
};

/* ---------- 量度（淨空規則） ---------- */

const minButtonGapTo = (layout: StageLayout, radius: number): number =>
    Math.min(
        ...layout.buttons.items.map(
            (button) => distance(button, layout.disc) - radius - buttonOuterRadius(layout),
        ),
    );

/** 細掣（連光圈）同 CD 嘅最近距離 */
export const buttonCdGap = (layout: StageLayout): number => minButtonGapTo(layout, layout.disc.r);

/** 細掣（連光圈）同轉盤邊嘅最近距離 */
export const buttonPlatterGap = (layout: StageLayout): number =>
    minButtonGapTo(layout, layout.platter.r);

/** 旋鈕（連刻度弧）同轉盤邊嘅最近距離 */
export const knobPlatterGap = ({ knob, disc, scale, platter }: StageLayout): number =>
    distance(knob, disc) - scale.long - platter.r;

/** 旋鈕（連刻度）左右兩邊嘅空白：[去畫面左邊, 去轉盤邊]，喺旋鈕圓心嘅高度量 */
export const knobMargins = (layout: StageLayout): [number, number] => {
    const { knob, scale } = layout;
    return [knob.x - scale.long, platterLeftAt(layout, knob.y) - knob.x - scale.long];
};

/** 細掣（連光圈）同旋鈕刻度之間嘅最近距離 */
export const buttonKnobGap = (layout: StageLayout): number =>
    Math.min(
        ...layout.buttons.items.map(
            (button) =>
                distance(button, layout.knob) - buttonOuterRadius(layout) - layout.scale.long,
        ),
    );

/**
 * 左下螺絲同最近控件（旋鈕身、專輯刻度線尖、細掣）嘅距離。弧尾嗰格（♥，或者冇 ♥ 時最後一隻真碟）唔計：
 * 佢固定喺弧尾（toDeg），喺另一邊
 */
export const screwGap = (layout: StageLayout, positions: number): number => {
    const { knob, scale, screws, buttons } = layout;
    const screw = screws.points[screws.zoneIndex];
    if (!screw) return Number.POSITIVE_INFINITY;
    const tips = Array.from({ length: positions - 1 }, (_, pos) =>
        polar(knob, scale.long, scaleAngle(layout, pos, positions)),
    );
    return Math.min(
        distance(knob, screw) - knob.r,
        ...tips.map((tip) => distance(tip, screw)),
        ...buttons.items.map((button) => distance(button, screw) - buttonOuterRadius(layout)),
    );
};

/** 細唱片機成部唱片機嘅縮細比例（設計稿 MINI.r / PLATTER.r） */
export const miniScale = ({ miniTurntable, platter }: StageLayout): number =>
    miniTurntable.r / platter.r;

/** 細唱片機兩行字（靠右對齊）嘅右邊 */
export const miniLabelX = ({ miniTurntable: mini }: StageLayout): number =>
    mini.x - mini.r - mini.labelGap;

/** 細唱片機嘅感應範圍（設計稿 hitRect）：碟（2r × 2r）再向左伸 hitPad，連埋左邊兩行字 */
export const miniHitBox = ({ miniTurntable: mini }: StageLayout) => ({
    left: mini.x - mini.r - mini.hitPad,
    top: mini.y - mini.r,
    right: mini.x + mini.r,
    bottom: mini.y + mini.r,
});

/**
 * 歌單欄欄底（B-086 ⑤）：字母盤開住到旋鈕上面（bottomOpen）；鬆手之後縮短，讓位畀三粒細掣（bottomIdle）。
 * 欄底要避開嘅嘢貼底，所以高身手機加返 extraUnits（欄頂貼頂唔郁）
 */
export const heldColumnBottom = (
    { heldTracks }: StageLayout,
    dialOpen: boolean,
    extraUnits = 0,
): number => (dialOpen ? heldTracks.bottomOpen : heldTracks.bottomIdle) + extraUnits;

/** 歌單欄一行嘅透明範圍左邊：手機由畫面左邊起；HomeView 由位置條起（設計稿 W-107） */
export const heldRowHitLeft = ({ heldTracks }: StageLayout): number => heldTracks.hitLeft ?? 0;

/** 歌單欄一行嘅透明範圍右邊（唔係掣，擋住下面嘅碟面，B-086 ①） */
export const heldRowHitRight = ({ heldTracks }: StageLayout): number =>
    heldTracks.right + heldTracks.rowReach;

/**
 * 細唱片機歌名可用嘅闊度（W-045，B-083 ④ 改擺法）：由 `title.left` 到兩行字嘅右邊（靠右對齊）。
 * 兩行字喺歌單第一行上面（clearance.test.ts 驗），所以唔使再避開行嘅感應範圍。放唔落就縮字再「…」
 */
export const miniTitleMaxWidth = (layout: StageLayout): number =>
    miniLabelX(layout) - layout.miniTurntable.title.left;

/** 感應範圍：`round` 係圓形（half = 半徑），`square` 係正方形（half = 半邊長） */
export interface HitArea extends Point {
    shape: 'round' | 'square';
    half: number;
}

/**
 * 主頁所有可以㩒嘅嘢：三粒細掣、唱片夾、旋鈕（用本身大細）、♥。
 * 刻度線同字母盤唔係感應目標，♥ 又固定喺弧尾，所以同專輯數無關。
 */
export const hitAreas = (layout: StageLayout): HitArea[] => {
    const half = hitSizeUnits(layout) / 2;
    const { buttons, disc, knob } = layout;
    return [
        ...buttons.items.map(({ x, y }): HitArea => ({ x, y, shape: 'round', half })),
        { x: disc.x, y: disc.y, shape: 'round', half },
        { x: knob.x, y: knob.y, shape: 'round', half: Math.max(knob.r, half) },
        { ...heartHitPoint(layout), shape: 'square', half },
    ];
};

/** 兩個感應範圍之間嘅空隙（負數 = 重疊）。最多一個係正方形 */
const hitGap = (a: HitArea, b: HitArea): number => {
    const [round, other] = a.shape === 'round' ? [a, b] : [b, a];
    if (other.shape === 'round') return distance(round, other) - round.half - other.half;
    const dx = Math.max(Math.abs(round.x - other.x) - other.half, 0);
    const dy = Math.max(Math.abs(round.y - other.y) - other.half, 0);
    return Math.hypot(dx, dy) - round.half;
};

/** 最近兩個感應範圍之間嘅空隙 */
export const minHitGap = (layout: StageLayout): number => {
    const areas = hitAreas(layout);
    return Math.min(
        ...areas.flatMap((a, index) => areas.slice(index + 1).map((b) => hitGap(a, b))),
    );
};
