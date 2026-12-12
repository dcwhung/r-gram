import { tvPlacement } from '../../components/tv/tvPlacement';
import { updateHitBox, updatePillBox } from '../../components/update-button/updateBox';
import { DESIGN_HEIGHT, DESIGN_WIDTH } from '../fitStage';
import {
    heldColumnBottom,
    hitAreas,
    hitSizeUnits,
    miniHitBox,
    spindleHitRadius,
} from '../geometry';
import { DUO_LID, LID_HEIGHT } from './duoLid';
import { DUO_OPEN_PORTRAIT_HEIGHT } from './duoOpenPortrait';
import { DUO_PANE_HEIGHT } from './duoPane';
import { SPLIT } from './duoSplit';
import { LAYOUTS } from './index';
import { SQUARE_DESIGN_HEIGHT } from './square';
import type { LayoutId, Point, StageLayout } from './types';

/**
 * 每份版面嘅設計高度：貼底組以佢計，即係安全區底。完整嘅 Record（S-909）：加版面唔加高度，typecheck 會提醒。
 * 打開・橫三份屏表用一屏嘅座標（1552）；打開・橫電視用成個舞台（755）
 */
const DESIGN_HEIGHTS: Record<LayoutId, number> = {
    phone: DESIGN_HEIGHT,
    duoPane: DUO_PANE_HEIGHT,
    splitDeck: DUO_PANE_HEIGHT,
    splitControls: DUO_PANE_HEIGHT,
    splitBook: DUO_PANE_HEIGHT,
    splitTv: SPLIT.height,
    duoOpenPortrait: DUO_OPEN_PORTRAIT_HEIGHT,
    duoLid: LID_HEIGHT,
    square: SQUARE_DESIGN_HEIGHT,
};
/** HomeView（CR-031）嘅電視由 T-093f 加（設計稿 HV_TV_BODY）：呢步照手機值（喺 1080 高嘅舞台外面），電視唔驗 */
const TV_PENDING: readonly LayoutId[] = ['square'];
const heightOf = (layout: StageLayout) => DESIGN_HEIGHTS[layout.id];

/** 一個感應範圍（設計單位，舞台座標；貼底組以設計高度計，即係安全區底） */
interface Box {
    name: string;
    top: number;
    bottom: number;
    left: number;
    right: number;
}

const around = (name: string, x: number, y: number, half: number): Box => ({
    name,
    top: y - half,
    bottom: y + half,
    left: x - half,
    right: x + half,
});

/** 版本號變成更新掣時最闊嘅字（「有新版本 vX.Y.Z」一類）：字闊唔影響上下 */
const UPDATE_TEXT_WIDTH = 300;

/** 唱片機（貼底組）：細掣、唱片夾、旋鈕、♥；唱片夾用佢真正嘅感應半徑 */
const machineBoxes = (layout: StageLayout): Box[] => [
    ...hitAreas(layout).map(({ x, y, half }, index) => around(`hitArea ${index}`, x, y, half)),
    around('clamp', layout.disc.x, layout.disc.y, spindleHitRadius(layout)),
];

/** 貼頂組：細唱片機、版本號更新掣；拎住碟嘅歌單欄（欄底，字母盤開同唔開） */
const topBoxes = (layout: StageLayout): Box[] => {
    const update = updateHitBox(layout, updatePillBox(layout, UPDATE_TEXT_WIDTH));
    const column = { left: 0, right: 0, top: layout.heldTracks.top };
    return [
        { name: 'mini turntable', ...miniHitBox(layout) },
        {
            name: 'update button',
            top: update.y,
            bottom: update.y + update.h,
            left: update.x,
            right: update.x + update.w,
        },
        { name: 'held column (released)', ...column, bottom: heldColumnBottom(layout, false) },
        { name: 'held column (dial open)', ...column, bottom: heldColumnBottom(layout, true) },
    ];
};

/**
 * 電視座標（以機身左上做 0）→ 舞台座標：同 app 一樣用 tvPlacement（B-175 ①、S-911：唔再喺測試另外寫一次換算）
 */
const tvToStage = (layout: StageLayout, { x, y }: Point): Point => {
    const place = tvPlacement(layout);
    return { x: place.x + x * place.scale, y: place.y + y * place.scale };
};

/**
 * MV 電視（貼底組）：▶ ❚❚ ■ 同兩粒旋鈕。感應範圍喺舞台上保持 44pt（設計稿 realistic.js tvHit()：HIT ÷ 縮放）；
 * 旋鈕本身比 44pt 大就跟旋鈕（跟電視縮放）
 */
const tvBoxes = (layout: StageLayout): Box[] => {
    const { tv, tvFit } = layout;
    const half = hitSizeUnits(layout) / 2;
    const knobHalf = Math.max(half, (tv.knobs.dialR + tv.knobs.rim) * (tvFit?.scale ?? 1));
    const at = (name: string, point: Point, size: number) => {
        const centre = tvToStage(layout, point);
        return around(name, centre.x, centre.y, size);
    };
    return [
        ...tv.buttons.xs.map((x, index) => at(`tv button ${index}`, { x, y: tv.buttons.y }, half)),
        at('tv volume', { x: tv.knobs.x, y: tv.knobs.volumeY }, knobHalf),
        at('tv seek', { x: tv.knobs.x, y: tv.knobs.seekY }, knobHalf),
    ];
};

/** 版面自己嘅電視（未做完嘅 = 冇） */
const ownTvBoxes = (layout: StageLayout): Box[] =>
    TV_PENDING.includes(layout.id) ? [] : tvBoxes(layout);

/*
 * T-117 驗收 A3（review W-073）：舞台延伸到螢幕頂同底之後，延伸部分有畫嘢但㩒唔到（擋板）。
 * 所以每個感應範圍都要喺設計框（安全區）入面：唔可以伸入上下延伸，否則嗰部分會畀擋板食咗。
 * 高身手機：貼頂組貼舞台頂、貼底組貼舞台底，多出嚟嘅高度喺中間，所以喺設計框入面就喺安全區入面。
 */
/** 一區嘅上下界（設計單位，舞台座標） */
interface Zone {
    top: number;
    bottom: number;
}

/**
 * 分區（T-167a）：有 `fold`（Duo 打開・直）= 唱盤（摺位到底：唱片機嘅掣）同機蓋（頂到摺位：貼頂組，同機蓋表
 * DUO_LID 嘅電視；機蓋座標同畫布一樣，一單位 = 一單位）；冇 = 成個設計框
 */
const zonedBoxes = (layout: StageLayout): [Box, Zone][] => {
    const whole = { top: 0, bottom: heightOf(layout) };
    const { fold } = layout;
    const deck = fold ? { top: fold.y, bottom: whole.bottom } : whole;
    const lid = fold ? { top: 0, bottom: fold.y } : whole;
    const tv = fold ? tvBoxes(DUO_LID) : ownTvBoxes(layout);
    return [
        ...machineBoxes(layout).map((box): [Box, Zone] => [box, deck]),
        ...topBoxes(layout).map((box): [Box, Zone] => [box, lid]),
        ...tv.map((box): [Box, Zone] => [box, fold ? lid : whole]),
    ];
};

describe.each(LAYOUTS.map((layout) => [layout.id, layout] as const))(
    'layout %s touch targets inside the safe area',
    (_id, layout) => {
        const boxes = zonedBoxes(layout);

        it.each(boxes.map(([box, zone]) => [box.name, box, zone] as const))(
            'should keep %s inside the design box (its own zone)',
            (_name, box, zone) => {
                expect(box.top).toBeGreaterThanOrEqual(zone.top);
                expect(box.bottom).toBeLessThanOrEqual(zone.bottom);
                expect(box.left).toBeGreaterThanOrEqual(0);
                expect(box.right).toBeLessThanOrEqual(DESIGN_WIDTH);
            },
        );

        // S-956：HomeView 電視由 T-093f 加（呢步照手機值，喺舞台外面），未驗嘅記低
        if (TV_PENDING.includes(layout.id)) {
            it.todo('should keep the TV touch targets inside the design box (T-093f)');
        }

        /*
         * 感應範圍跟住掣本身（設計稿畫喺邊就㩒邊）：細掣、唱片夾、旋鈕嘅感應圈以掣嘅中心做圓心。
         * 掣喺安全區入面（上面），感應圈就唔會靜靜雞移入延伸部分
         */
        it('should centre the round touch targets on their controls', () => {
            const { buttons, disc, knob } = layout;
            const controls = [...buttons.items, disc, knob].map(({ x, y }) => ({ x, y }));
            const centres = hitAreas(layout)
                .filter((area) => area.shape === 'round')
                .map(({ x, y }) => ({ x, y }));
            expect(centres).toEqual(controls);
        });
    },
);
