import { DESIGN_WIDTH } from '../fitStage';
import { ICON_GRID } from '../../components/icons/Icon';
import { PREVIEW_TO_DESIGN } from '../../components/textures/stops';
import { ARM_SKIN } from './skin/tonearm';
import { DEG_TO_RAD } from '../../utils/math';
import {
    armCentreYAt,
    armScreenDeg,
    buttonCdGap,
    buttonKnobGap,
    buttonPlatterGap,
    heartHitPoint,
    heldColumnBottom,
    heldRowHitLeft,
    heldRowHitRight,
    hitAreas,
    hitSizeUnits,
    miniHitBox,
    miniLabelX,
    miniTitleMaxWidth,
    knobMargins,
    knobPlatterGap,
    minHitGap,
    positionsFor,
    screwGap,
} from '../geometry';
import { LAYOUTS } from './index';
import { PHONE_LAYOUT } from './phone';
import type { LayoutId, StageLayout } from './types';

/** 感應範圍低過 44pt 嘅明文例外（Functional Spec D57、FR-010）：只得拎住嘅碟嘅歌單欄嘅行 */
const BELOW_44PT_EXCEPTIONS = ['heldTrackRow'] as const;
/** 設計稿嘅格數：17 張專輯 + ♥ */
const DESIGN_POSITIONS = 18;
const MARGIN_TOLERANCE = 2;
/** 細唱片機歌名最細字級最少放得落幾多個中文字（W-045） */
const MIN_MINI_CHARS = 5;
/** 字形喺基線下面最多伸幾多（字級嘅比例；中文字約 0.12，留餘位當 0.25） */
const DESCENT_EM = 0.25;
/** 心形（icons/paths.tsx HEART，48 格）嘅右邊同最低點 */
const HEART_RIGHT = 37.5;
const HEART_BOTTOM = 38.5;
/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/** 旋鈕固定喺左下角、唔喺畫面邊同轉盤邊正中嘅版面（HomeView：設計稿 HV_KNOB，CR-031 D225） */
const KNOB_IN_CORNER: readonly LayoutId[] = ['square'];
/** CR-003 決定 2：任何專輯數都要過，測試掃 1 至 30 張 */
const MIN_ALBUMS = 1;
const MAX_ALBUMS = 30;
const ALBUM_COUNTS = Array.from(
    { length: MAX_ALBUMS - MIN_ALBUMS + 1 },
    (_, index) => MIN_ALBUMS + index,
);

/**
 * CR-019：J 位主管最粗嗰層（預覽 px）換算做設計單位嘅一半；唱臂形狀跟 `arm.scale` 縮
 *（Duo 設計稿 realistic.js ARM_RS = RS × MACHINE_K；手機冇 = 1）
 */
const parkedTubeHalf = ({ arm }: StageLayout) => {
    const tubeWidth = Math.max(...ARM_SKIN.tube.map(({ width }) => width));
    return (tubeWidth * PREVIEW_TO_DESIGN * (arm.scale ?? 1)) / 2;
};

/*
 * 淨空同感應範圍規則（Functional Spec CR-002、FR-032）。每份幾何表都要過；加裝置版面時同一組測試照跑。
 * 分區（T-167a）：有 `fold`（Duo 打開・直）= 上機蓋（碟名、歌名、歌單欄、細唱片機）、下唱盤（碟、唱臂、旋鈕、細掣）；
 * 唱盤嘅控件要喺摺位下面，機蓋嘅嘢要喺摺位上面（歌書同電視喺機蓋表 DUO_LID：lidClearance.test、bleedClearance.test）
 */
describe.each(LAYOUTS.map((layout) => [layout.id, layout] as const))('layout %s', (_id, layout) => {
    const { clearance } = layout;

    it('should keep the small buttons (with ring) clear of the CD', () => {
        expect(buttonCdGap(layout)).toBeGreaterThanOrEqual(clearance.cd);
    });

    it('should keep every control clear of the platter edge', () => {
        expect(buttonPlatterGap(layout)).toBeGreaterThanOrEqual(clearance.platter);
        expect(knobPlatterGap(layout)).toBeGreaterThanOrEqual(clearance.platter);
    });

    // 打開・直、HomeView：旋鈕固定喺左下（設計稿 KNOB_X、HV_KNOB，用戶 2026-12-10），唔置中；兩邊都要有位、離轉盤邊 ≥ platter
    it('should centre the knob between the screen edge and the platter', () => {
        const [left, right] = knobMargins(layout);
        if (layout.fold || KNOB_IN_CORNER.includes(layout.id)) {
            expect(left).toBeGreaterThan(0);
            expect(right).toBeGreaterThanOrEqual(clearance.platter);
            return;
        }
        expect(Math.abs(left - right)).toBeLessThanOrEqual(MARGIN_TOLERANCE);
    });

    it('should keep the small buttons clear of the knob scale', () => {
        expect(buttonKnobGap(layout)).toBeGreaterThanOrEqual(clearance.controlGap);
    });

    // CR-013 D141：有冇 ♥ 格（冇收藏時真碟鋪滿成條弧）都要過
    it.each(
        ALBUM_COUNTS.flatMap((albums) => [true, false].map((heart) => [albums, heart] as const)),
    )(
        'should keep the zone around the bottom-left screw free of controls with %i albums (♥ %s)',
        (albums, heart) => {
            expect(screwGap(layout, positionsFor(albums, heart))).toBeGreaterThanOrEqual(
                clearance.screwZone,
            );
        },
    );

    // ♥ 固定喺弧尾，所以感應範圍同專輯數無關（唔使逐個專輯數試，B-056 ②）：唔重疊、♥ 嘅方格唔出界
    // 打開・直：唱盤嘅感應範圍喺摺位下面
    it('should keep the touch targets apart and on screen (the ♥ sits at the arc tail)', () => {
        const deckTop = layout.fold?.y ?? 0;
        expect(minHitGap(layout)).toBeGreaterThanOrEqual(0);
        hitAreas(layout).forEach(({ x, y, half }) => {
            expect(x - half).toBeGreaterThanOrEqual(0);
            expect(x + half).toBeLessThanOrEqual(DESIGN_WIDTH);
            expect(y - half).toBeGreaterThanOrEqual(deckTop);
        });
    });

    // 打開・直：唱臂成隻（連底座）喺唱盤，歌名（兩行）同心形喺機蓋，唱臂點都遮唔到
    it('should keep the tonearm in its own zone, apart from the song lines', () => {
        const { arm, info, fold } = layout;
        if (!fold) return;
        expect(arm.y - arm.base).toBeGreaterThan(fold.y);
        expect(info.song.y - info.song.lift + info.song.pitch).toBeLessThan(fold.y);
    });

    // CR-005 D51：歌名斷兩行時，第二行（到 secondRight）喺泊位嘅唱臂上面，唔會畀臂管遮住
    it('should keep the second line of a long song title above the parked tonearm', () => {
        const { arm, info } = layout;
        expect(info.song.secondRight).toBeLessThan(info.song.maxRight);
        if (layout.fold) return;
        /*
         * HomeView（CR-031 D225）：反向唱臂軸心喺右上，泊位喺畫面上向下（臂管喺軸心下面），
         * 歌名（一行連心形去到 maxRight）喺底座左邊，唱臂點都遮唔到
         */
        if (arm.side === 'left') {
            expect(Math.sin(armScreenDeg(layout, arm.parkDeg) * DEG_TO_RAD)).toBeGreaterThan(0);
            expect(info.song.maxRight).toBeLessThanOrEqual(arm.x - arm.base);
            return;
        }
        const tubeHalf = parkedTubeHalf(layout);
        const secondBaseline = info.song.y - info.song.lift + info.song.pitch;
        const tubeTop = armCentreYAt(layout, arm.parkDeg, info.song.secondRight) - tubeHalf;
        expect(tubeTop).toBeGreaterThan(secondBaseline);
    });

    /*
     * B-072 ⑤：第二行最長到 secondRight，心形跟喺行尾（songFit：x = 行尾 + gap，y = 基線 − 字級 × rise）。
     * 兩行一定係最細字級，心形最低。心形嘅外框（icons/paths.tsx HEART 喺 48 格：x 10.5–37.5、最低 38.5，
     * 加空心線粗一半）右下角都要喺泊位唱臂主管上面：唱臂向右升，所以右邊最貼
     */
    it('should keep the heart after a full second line above the parked tonearm', () => {
        const { arm, info } = layout;
        if (layout.fold) return;
        const tubeHalf = parkedTubeHalf(layout);
        const unit = info.heart.size / ICON_GRID;
        const centre = {
            x: info.song.secondRight + info.heart.gap,
            y: info.song.y - info.song.lift + info.song.pitch - info.song.minSize * info.heart.rise,
        };
        const right = centre.x + (HEART_RIGHT - ICON_GRID / 2) * unit;
        const bottom = centre.y + (HEART_BOTTOM - ICON_GRID / 2 + info.heart.stroke / 2) * unit;
        // HomeView：泊位嘅反向唱臂喺軸心下面向下，心形喺底座左邊就遮唔到
        if (arm.side === 'left') {
            expect(right).toBeLessThan(arm.x - arm.base);
            return;
        }
        expect(armCentreYAt(layout, arm.parkDeg, right) - tubeHalf).toBeGreaterThan(bottom);
    });

    // T-159（D201）：簡介喺歌名（兩行時第二行）下面，「第 nn 首」行下移之後喺簡介下面
    it('should fit the single note between the song title and the moved track line', () => {
        const { song, track, note } = layout.info;
        expect(song.y - song.lift + song.pitch).toBeLessThan(note.y - note.size);
        expect(note.y).toBeLessThan(track.y + note.pitch - track.size);
        expect(note.x).toBe(track.x);
    });

    it('should keep the track line where it is when the song title takes two lines', () => {
        const { song, track } = layout.info;
        expect(song.y - song.lift + song.pitch).toBeLessThan(track.y - track.size);
    });

    /*
     * T-048：右上角細唱片機（成組一粒掣）嘅感應範圍（Technical Spec「補充：第 18 版」淨空規則 ③）：
     * ≥ 44pt、喺畫面入面；喺版本號同碟名（兩款字）嘅基線下面；唔同 ♥ 嘅感應方格重疊。
     * 細唱片機貼頂、♥ 貼底：高身手機兩者只會再拉開
     */
    describe('mini turntable', () => {
        const box = miniHitBox(layout);
        const { info, miniTurntable: mini } = layout;

        it('should give the mini turntable a touch target of at least 44pt, on screen', () => {
            expect(box.right - box.left).toBeGreaterThanOrEqual(hitSizeUnits(layout));
            expect(box.bottom - box.top).toBeGreaterThanOrEqual(hitSizeUnits(layout));
            expect(box.left).toBeGreaterThanOrEqual(0);
            expect(box.right).toBeLessThanOrEqual(DESIGN_WIDTH);
            expect(box.top).toBeGreaterThanOrEqual(0);
        });

        it('should keep its touch target below the version number and the album title', () => {
            expect(box.top).toBeGreaterThan(info.version.y);
            expect(box.top).toBeGreaterThan(info.title.latin.y);
            expect(box.top).toBeGreaterThan(info.title.cjk.y);
        });

        it('should keep the narrowed album title left of the mini disc', () => {
            expect(info.title.rightWhenHeld).toBeLessThan(mini.x - mini.r);
            expect(info.title.rightWhenHeld).toBeGreaterThan(info.title.x);
        });

        it('should keep the label and song title right-aligned inside the info column', () => {
            expect(miniLabelX(layout)).toBeLessThan(mini.x - mini.r);
            expect(miniLabelX(layout)).toBeGreaterThan(info.title.x);
        });

        it('should keep its touch target apart from the ♥ square', () => {
            const half = hitSizeUnits(layout) / 2;
            const heart = heartHitPoint(layout);
            const apart =
                heart.y - half >= box.bottom ||
                heart.y + half <= box.top ||
                heart.x - half >= box.right ||
                heart.x + half <= box.left;
            expect(apart).toBe(true);
        });
    });

    /*
     * T-049：拎住嘅碟嘅歌單欄（Technical Spec「補充：第 18 版」淨空規則 ①②④）。字母盤同旋鈕貼底、欄頂貼頂：
     * 高身手機欄底跟住貼底組向下移（heldColumnBottom 加 extraUnits），兩者距離不變，所以只驗設計高度
     */
    describe('held track column', () => {
        const { heldTracks: column, knob, dial, scale } = layout;

        it('should end the column above the letter dial while the dial is open', () => {
            expect(heldColumnBottom(layout, true)).toBeLessThanOrEqual(knob.y - dial.outer);
        });

        // B-086 ⑤：鬆手（有細掣）欄底縮短，讓位畀三粒細掣（第一粒嘅感應範圍）。
        // 打開・直：欄喺機蓋，細掣喺唱盤，唔使縮：開唔開字母盤欄底都喺摺位上面
        /*
         * HomeView（CR-031 D225）：歌單欄喺三粒細掣右邊（設計稿 HV_PANEL），唔使讓位：欄（由位置條起，設計稿 W-107
         * 行嘅感應範圍由 barX 起，唔遮細掣；T-093c 接）喺細掣感應範圍右邊，開住字母盤反而短啲（停喺字母盤上面）
         */
        it('should end the released column above the small buttons and shorter than the open one', () => {
            const bottom = heldColumnBottom(layout, false);
            const half = hitSizeUnits(layout) / 2;
            const buttonRight = Math.max(...layout.buttons.items.map((item) => item.x)) + half;
            const topButton = Math.min(...layout.buttons.items.map((item) => item.y));
            if (column.bar.x >= buttonRight) {
                expect(bottom).toBeLessThanOrEqual(knob.y - scale.long);
                expect(bottom).toBeLessThanOrEqual(heartHitPoint(layout).y - half);
                return;
            }
            expect(bottom).toBeLessThanOrEqual(topButton - half);
            if (layout.fold) {
                expect(heldColumnBottom(layout, true)).toBeLessThanOrEqual(layout.fold.y);
            } else {
                expect(bottom).toBeLessThan(heldColumnBottom(layout, true));
            }
            expect(bottom).toBeLessThanOrEqual(knob.y - scale.long);
            expect(bottom).toBeLessThanOrEqual(heartHitPoint(layout).y - hitSizeUnits(layout) / 2);
        });

        /*
         * 設計稿 W-107（HomeView）：細掣喺欄旁邊（同欄同一個高度）嘅話，每行嘅透明範圍要喺細掣感應範圍右邊開始，
         * 唔可以遮住細掣（T-093c）；細掣喺欄下面（手機、Duo）就唔使
         */
        it('should keep the held row touch areas clear of the small buttons beside the column', () => {
            const half = hitSizeUnits(layout) / 2;
            const beside = layout.buttons.items.filter(
                ({ y }) => y + half > column.top && y - half < heldColumnBottom(layout, false),
            );
            beside.forEach(({ x }) =>
                expect(heldRowHitLeft(layout)).toBeGreaterThanOrEqual(x + half),
            );
        });

        it('should start the column below the year line of the album title', () => {
            expect(column.top).toBeGreaterThan(layout.info.year.y);
        });

        /*
         * 設計稿嘅行感應範圍（到 right + 20 = 620）同細唱片機嘅感應範圍（由 510 起）喺頭兩行重疊；
         * 欄畫喺細唱片機上面（設計稿 scene() 次序），重疊嗰條屬歌單行。細唱片機餘下嘅部分仍然 ≥ 44pt
         */
        // 打開・直：欄用盡闊度，拎住另一隻碟時欄頂讓位落 topAway，細唱片機成個感應範圍喺欄上面
        it('should leave the mini turntable a 44pt touch target right of the rows', () => {
            const box = miniHitBox(layout);
            if (column.topAway !== undefined) {
                expect(box.bottom).toBeLessThanOrEqual(column.topAway);
                return;
            }
            expect(box.right - heldRowHitRight(layout)).toBeGreaterThanOrEqual(
                hitSizeUnits(layout),
            );
        });

        /*
         * W-045（B-083 ④ 改擺法）：細唱片機兩行字喺歌單第一行上面：歌名嘅底（最大字級）喺行嘅感應範圍頂之上，
         * 歌名嘅頂喺碟名年份嗰行之下（設計稿：成行喺年份嗰行下面）；歌名最左去到 title.left，最細字級最少放得落幾個中文字
         */
        it('should keep the mini caption above the held rows and below the year line', () => {
            const { miniTurntable: mini } = layout;
            const titleBottom = mini.y + mini.title.dy + mini.title.size * DESCENT_EM;
            // 細唱片機只喺拎住另一隻碟時出：欄頂係 topAway（有就用）
            expect(titleBottom).toBeLessThan(column.topAway ?? column.top);
            const titleTop = mini.y + mini.title.dy - mini.title.size * ASCENT_EM;
            expect(titleTop).toBeGreaterThan(layout.info.year.y);
        });

        it('should let the mini title use the room from title.left, enough for a few characters', () => {
            const { title } = layout.miniTurntable;
            expect(miniLabelX(layout) - miniTitleMaxWidth(layout)).toBeGreaterThanOrEqual(
                title.left,
            );
            expect(miniTitleMaxWidth(layout)).toBeGreaterThanOrEqual(
                MIN_MINI_CHARS * title.minSize,
            );
        });

        it('should allow only the held track rows below 44pt, and keep them wide', () => {
            const below = Object.entries({ heldTrackRow: column.pitch }).filter(
                ([, size]) => size < hitSizeUnits(layout),
            );
            expect(below.map(([name]) => name)).toEqual([...BELOW_44PT_EXCEPTIONS]);
            expect(heldRowHitRight(layout)).toBeGreaterThanOrEqual(hitSizeUnits(layout));
        });
    });

    it('should size the round touch targets from the 44pt rule, never smaller than the control', () => {
        const half = hitSizeUnits(layout) / 2;
        const [booklet, , , clamp, knob] = hitAreas(layout);
        expect(half).toBeCloseTo((clearance.hitPt / clearance.viewportPt) * 1080 * 0.5);
        expect(booklet?.half).toBe(half);
        expect(clamp?.half).toBe(half);
        expect(knob?.half).toBe(Math.max(layout.knob.r, half));
    });
});

/* 手機版面嘅量度值同設計稿第 17 版嘅量度表一致（_mockups_/home-turntable/index.html） */
describe('phone layout measurements', () => {
    it('should place the knob where the mockup does', () => {
        expect(PHONE_LAYOUT.knob).toMatchObject({ x: 266, y: 1784, r: 76 });
    });

    it('should reproduce the measurements shown in the mockup', () => {
        const [left, right] = knobMargins(PHONE_LAYOUT);
        expect([Math.round(left), Math.round(right)]).toEqual([154, 153]);
        expect(Math.round(screwGap(PHONE_LAYOUT, DESIGN_POSITIONS))).toBe(125);
        expect(Math.round(buttonKnobGap(PHONE_LAYOUT))).toBe(42);
        expect(Math.round(knobPlatterGap(PHONE_LAYOUT))).toBe(66);
        expect(Math.round(buttonPlatterGap(PHONE_LAYOUT))).toBe(76);
        expect(Math.round(buttonCdGap(PHONE_LAYOUT))).toBe(92);
        expect(Math.round(minHitGap(PHONE_LAYOUT))).toBe(4);
    });

    // 最近螺絲嘅永遠係 185° 嗰條刻度線，所以幾多張專輯都係 125（Functional Spec §CR-003「刻度弧」）
    it('should keep the 185° tick as the nearest control to the screw for every album count', () => {
        const gaps = ALBUM_COUNTS.map((albums) =>
            Math.round(screwGap(PHONE_LAYOUT, positionsFor(albums))),
        );
        expect(new Set(gaps)).toEqual(new Set([125]));
    });
});
