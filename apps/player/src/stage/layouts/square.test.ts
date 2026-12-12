import { moveTurn, startTurn } from '../../components/knob/knobTurn';
import { DESIGN_WIDTH } from '../fitStage';
import { updateHitBox, updatePillBox } from '../../components/update-button/updateBox';
import {
    armScreenDeg,
    buttonOuterRadius,
    heldRowHitLeft,
    heldRowHitRight,
    hitSizeUnits,
    miniHitBox,
    polar,
    positionsFor,
    screwGap,
} from '../geometry';
import { LAYOUTS } from './index';
import { PHONE_LAYOUT } from './phone';
import { SCREW_REAL } from './skin/metalParts';
import { SQUARE, SQUARE_DESIGN_HEIGHT, SQUARE_WIDTH_PX } from './square';
import { smallestLongestTitleSize } from './testing/mockupTitle';

/*
 * HomeView 正方形（CR-031 D225–D228）：數值以設計稿 _mockups_/home-view/src/template.html script 頂嘅 HV_* 常數
 *（約第 381–469 行）做準。字級用 HV_TYPE「建議」一欄（D226），行距、弧線每行角度、見幾多行照設計稿 applyType()
 *（約第 2694 行）嘅公式計（S-906：期望值由設計稿公式計，唔係抄結果）。冇列出嘅數字同手機一樣
 */
const MOCKUP = {
    screenPx: 544,
    /** 第 387 行 HV_SCALE = 350 / 700 */
    scale: 350 / 700,
    disc: { x: 575, y: 640, r: 350 },
    platterR: 358,
    arm: { x: 980, y: 330, base: 55, scale: 0.6, turnDeg: 39.2, park: 131.5, play: 99.2 },
    orbitR: 500,
    knob: { x: 140, y: 950 },
    scaleArc: { from: 245, to: 380 },
    columnX: 100,
    buttonY: [460, 580, 700],
    screwInset: 40,
    infoDy: -72,
    songRight: 900,
    mini: { x: 900, y: 250, r: 100 },
    phoneDisc: { x: 940, y: 1196 },
    phoneMiniArm: { pivot: { x: 1608, y: 512 }, turnDeg: 40, parkDeg: 154 },
    preload: { logoW: 460, logoY: 420, barY: 830, barW: 400, nameY: 930, noteY: 978 },
    arc: { r: 378, pitchPerSize: (556 * 9.2 * Math.PI) / 180 / 32, topY: 340 },
    plainHubGap: 12,
    /** 第 419 行 HV_SWIPE_WASH（手機只壓暗碟面 0.45） */
    swipeWash: 0.62,
    plain: { x: 185, top: 330, bottom: 1040 },
    songTwoLines: { liftPerSize: 22 / 32, metaGapPerSize: 50 / 32 },
    panelBarGap: 22,
    panel: { x: 200, right: 500, top: 258, bottomOpen: 650, bottomIdle: 800 },
    /** 第 1347 行 TRACKLIST.rowPad：每行透明範圍伸出 right 幾多 */
    panelRowPad: 20,
    phoneListVisible: 4.3,
    phoneRollVisible: 6,
    typePitch: { song: 38 / 32, note: 38 / 24, panel: 66 / 28, credit: 48 / 26 },
    /** 第 424 行 HV_CREDITS：曲詞編監一欄靠右下，離右邊同底 pad；名同標籤相隔 = 標籤字級 × labelGapPerSize */
    credits: { pad: 70, labelGapPerSize: 44 / 24 },
    /** 第 1456 行 SONG_FIT.y、第 749 行 VERSION.y（未上移） */
    songY: 318,
    versionY: 118,
    /** HV_UPDATE_PILL_RIGHT（設計稿 ec30503，用戶 2026-12-12） */
    updatePillRight: 1016,
} as const;

/** 第 439–462 行 HV_TYPE 嘅「建議」一欄 */
const FAR = {
    album: 88,
    albumCjk: 80,
    sub: 34,
    song: 52,
    songMin: 40,
    meta: 30,
    note: 30,
    panel: 28,
    miniLabel: 28,
    miniTitle: 40,
    listFocus: 36,
    listRest: 26,
    lyricNow: 36,
    lyricOther: 26,
    plain: 26,
    creditLabel: 21,
    creditValue: 24,
    dialCurrent: 52,
    dialOther: 34,
    version: 28,
    appName: 40,
    tagline: 32,
} as const;

/** 版本掣嘅字闊（「有新版本」一類最闊嘅字；字闊唔影響上下） */
const UPDATE_TEXT_WIDTH = 300;
const TENTHS = 10;
const roundTenth = (value: number) => Math.round(value * TENTHS) / TENTHS;
const DEG = 180 / Math.PI;
/** 設計稿 applyType()：弧線每行角度、上下最多見幾多行（唔疊左上資訊） */
const ARC_STEP = roundTenth(((MOCKUP.arc.pitchPerSize * FAR.listRest) / MOCKUP.arc.r) * DEG);
const ARC_ROWS = roundTenth(
    (Math.asin((MOCKUP.disc.y - MOCKUP.arc.topY) / MOCKUP.arc.r) * DEG) / ARC_STEP,
);
/** 設計稿 applyType()：NOTE.y = SONG_FIT.y + round(songMin × metaGapPerSize)，再整組上移 */
const TRACK_Y =
    MOCKUP.songY + Math.round(FAR.songMin * MOCKUP.songTwoLines.metaGapPerSize) + MOCKUP.infoDy;

describe('SQUARE', () => {
    const phone = PHONE_LAYOUT;

    // 第 381 行 HV_SCREEN_PX、W／H 1080；第 475 行 HIT_PT 44 CSS px（S-953：設計高度喺版面表）
    it('should carry the square stage size and the 44 CSS px touch rule of the mockup', () => {
        expect(SQUARE.id).toBe('square');
        expect(SQUARE_DESIGN_HEIGHT).toBe(DESIGN_WIDTH);
        expect(SQUARE_WIDTH_PX).toBe(MOCKUP.screenPx);
        expect(SQUARE.clearance).toEqual({ ...phone.clearance, viewportPt: MOCKUP.screenPx });
    });

    it('should carry the disc, platter and orbit of the mockup', () => {
        expect(SQUARE.disc).toEqual(MOCKUP.disc);
        expect(SQUARE.platter).toEqual({ r: MOCKUP.platterR });
        expect(SQUARE.orbit).toEqual({ ...phone.orbit, r: MOCKUP.orbitR });
        // 第 395 行：鄰碟中心距 2·500·sin28° ≥ 碟半徑 + 圓標半徑
        const neighbour = 2 * MOCKUP.orbitR * Math.sin(SQUARE.orbit.stepDeg / 2 / DEG);
        const label = MOCKUP.disc.r * SQUARE.discStyles.vinylLabel.label;
        expect(neighbour).toBeGreaterThanOrEqual(MOCKUP.disc.r + label);
    });

    // 第 394 行 HV_ARM（P-7 共用決定 #6：J 頭向左）
    it('should carry the left-hand tonearm of the mockup, parked straight down on the right', () => {
        const { arm } = MOCKUP;
        expect(SQUARE.arm).toEqual({
            x: arm.x,
            y: arm.y,
            base: arm.base,
            parkDeg: arm.park,
            playDeg: arm.play,
            side: 'left',
            turnDeg: arm.turnDeg,
            scale: arm.scale,
        });
        // 設計稿註解：泊位令唱臂喺畫面上垂直向下（92.3 + turnDeg）
        expect(armScreenDeg(SQUARE, SQUARE.arm.parkDeg)).toBeCloseTo(180 - 92.3, 5);
    });

    // 第 396–400 行：旋鈕左下、刻度 245°–380°、細掣 x 100
    it('should carry the knob, scale arc and small buttons of the mockup', () => {
        expect(SQUARE.knob).toEqual({ ...phone.knob, ...MOCKUP.knob });
        expect(SQUARE.scale).toEqual({
            ...phone.scale,
            fromDeg: MOCKUP.scaleArc.from,
            toDeg: MOCKUP.scaleArc.to,
        });
        expect(SQUARE.buttons).toEqual({
            ...phone.buttons,
            items: phone.buttons.items.map((item, index) => ({
                ...item,
                x: MOCKUP.columnX,
                y: MOCKUP.buttonY[index],
            })),
        });
        expect(SQUARE.dial).toEqual({
            ...phone.dial,
            current: FAR.dialCurrent,
            other: FAR.dialOther,
        });
    });

    /*
     * 刻度弧經過 0°／360°（手機 185°–376.25° 一樣經過）：角度唔使摺返 0–360，polar 同擰旋鈕（turnDelta）都接得落；
     * 字母盤（dialLetters）喺 T-093c 核對
     */
    it('should handle the scale arc crossing 0°', () => {
        const end = polar(SQUARE.knob, SQUARE.scale.long, SQUARE.scale.toDeg);
        const wrapped = polar(SQUARE.knob, SQUARE.scale.long, SQUARE.scale.toDeg - 360);
        expect(end.x).toBeCloseTo(wrapped.x, 9);
        expect(end.y).toBeCloseTo(wrapped.y, 9);
        const range = { fromDeg: SQUARE.scale.fromDeg, toDeg: SQUARE.scale.toDeg };
        const held = moveTurn({ ...startTurn(350), lastDeg: -10 }, 15, range);
        expect(held.pointerDeg).toBe(375);
    });

    /*
     * 第 532 行 SCREWS：左上、右上、右下（左下係旋鈕）。冇螺絲同控件共用一角：zoneIndex 指住離控件最近嗰粒（左上，
     * 細掣一列上面），淨空規則照驗；其他兩粒都要離控件 ≥ screwZone
     */
    it('should carry the three screws of the mockup and keep every screw clear of the controls', () => {
        const inset = MOCKUP.screwInset;
        const far = SQUARE_DESIGN_HEIGHT - inset;
        expect(SQUARE.screws.points).toEqual([
            { x: inset, y: inset },
            { x: DESIGN_WIDTH - inset, y: inset },
            { x: DESIGN_WIDTH - inset, y: far },
        ]);
        expect(SQUARE.screws.zoneIndex).toBe(0);
        const gaps = SQUARE.screws.points.map((_point, zoneIndex) =>
            screwGap({ ...SQUARE, screws: { ...SQUARE.screws, zoneIndex } }, positionsFor(30)),
        );
        expect(Math.min(...gaps)).toBe(gaps[0]);
        gaps.forEach((gap) => expect(gap).toBeGreaterThanOrEqual(SQUARE.clearance.screwZone));
    });

    // 第 402、403 行：左上資訊（連版本號）整組上移 72；歌名右界 900；第 2696 行 applyType() 歌名兩行
    it('should move the top-left info up and use the far type sizes', () => {
        const { info } = SQUARE;
        const dy = MOCKUP.infoDy;
        expect(info.title.latin).toEqual({
            ...phone.info.title.latin,
            y: 192 + dy,
            size: FAR.album,
        });
        expect(info.title.cjk).toEqual({
            ...phone.info.title.cjk,
            y: 188 + dy,
            size: FAR.albumCjk,
        });
        expect(info.year).toEqual({ ...phone.info.year, y: 244 + dy, size: FAR.sub });
        expect(info.rule).toEqual({ ...phone.info.rule, y: 234 + dy });
        expect(info.song).toEqual({
            ...phone.info.song,
            y: MOCKUP.songY + dy,
            size: FAR.song,
            minSize: FAR.songMin,
            maxRight: MOCKUP.songRight,
            lift: Math.round(FAR.songMin * MOCKUP.songTwoLines.liftPerSize),
            pitch: Math.round(FAR.songMin * MOCKUP.typePitch.song),
        });
        expect(info.listNumber).toEqual({ ...phone.info.listNumber, size: FAR.songMin });
    });

    // 第 2697 行：NOTE.y 跟歌名最細字級；歌號行、簡介、原本嗰隻碟同一個 y
    it('should place the track line, note and origin from the mockup formulas', () => {
        const { info } = SQUARE;
        expect(info.track).toEqual({ ...phone.info.track, y: TRACK_Y, size: FAR.meta });
        expect(info.note).toEqual({
            ...phone.info.note,
            y: TRACK_Y,
            size: FAR.note,
            pitch: Math.round(FAR.note * MOCKUP.typePitch.note),
        });
        // 原本嗰隻碟喺「第 nn 首」行下面：設計稿冇畫，行距跟字級按手機比例（36 / 22）
        const below = Math.round((FAR.meta * phone.info.origin.belowTrack) / phone.info.track.size);
        expect(info.origin).toEqual({
            ...phone.info.origin,
            y: TRACK_Y,
            size: FAR.meta,
            belowTrack: below,
        });
    });

    /*
     * 版本號喺左上資訊嗰組（設計稿 infoParts() 嘅 versionMark）跟住上移。版本掣：設計稿 updateButton() 冇跟住上移，
     * 用戶 2026-12-12 決定跟版本號一齊上移 72（同一個基線，掣同手機一樣跟 version.y；設計稿 ec30503）
     */
    it('should move the version and the update button up with the info', () => {
        const { version, update } = SQUARE.info;
        expect(version).toEqual({
            ...phone.info.version,
            y: MOCKUP.versionY + MOCKUP.infoDy,
            size: FAR.version,
        });
        // 設計稿 HV_UPDATE_PILL_RIGHT（ec30503）：上移之後同右上螺絲一樣高，右邊由 1034 收到 1016
        expect(update).toEqual({ ...phone.info.update, right: MOCKUP.updatePillRight });
    });

    /*
     * 掣（膠囊）右邊喺右上螺絲（連半徑）左邊，相隔 13（設計稿 HV_UPDATE_PILL_RIGHT）。明文例外（S-959）：感應範圍伸到
     * 畫面邊、蓋住螺絲（裝飾，唔係掣；用戶 2026-12-12 決定掣同版本號一樣高），見 updateBox.test
     */
    it('should keep the update pill clear of the top-right screw', () => {
        const pill = updatePillBox(SQUARE, UPDATE_TEXT_WIDTH);
        const [, topRight] = SQUARE.screws.points;
        expect(topRight).toBeDefined();
        expect((topRight?.x ?? 0) - SCREW_REAL.r - (pill.x + pill.w)).toBe(13);
        expect(pill.y).toBeLessThan((topRight?.y ?? 0) + SCREW_REAL.r);
    });

    // 用戶 2026-12-12：上移之後版本掣嘅感應範圍唔再疊細唱片機嘅感應範圍，亦唔出舞台頂
    it('should keep the update button touch area on stage and apart from the mini turntable', () => {
        const hit = updateHitBox(SQUARE, updatePillBox(SQUARE, UPDATE_TEXT_WIDTH));
        expect(hit.y).toBeGreaterThanOrEqual(0);
        expect(hit.h).toBeGreaterThanOrEqual(hitSizeUnits(SQUARE));
        expect(hit.y + hit.h).toBeLessThanOrEqual(miniHitBox(SQUARE).top);
    });

    /*
     * 碟名縮字：設計稿 info() 冇下限；最長碟名（Duo 設計稿 LONGEST_ALBUM_TITLES）拎住另一隻碟時
     *（MINI.x − MINI.r − 20）縮到約 37.7，手機下限 48 會截短（同 S-905 一樣做法）
     */
    it('should let the album title shrink as far as the mockup does for the longest titles', () => {
        const { title } = SQUARE.info;
        expect(title.maxRight).toBe(DESIGN_WIDTH - 70);
        expect(title.rightWhenHeld).toBe(MOCKUP.mini.x - MOCKUP.mini.r - 20);
        const smallest = smallestLongestTitleSize(SQUARE.info);
        expect(smallest).toBeCloseTo(37.7, 1);
        expect(title.minSize).toBeLessThanOrEqual(smallest);
    });

    // 第 404–407、1242 行：細唱片機；唱臂軸心 = 手機相對碟心嘅位移 × HV_SCALE + HomeView 碟心（P-7 #5）
    it('should carry the mini turntable of the mockup with the far type sizes', () => {
        const mini = phone.miniTurntable;
        const { pivot } = MOCKUP.phoneMiniArm;
        expect(SQUARE.miniTurntable).toEqual({
            ...mini,
            ...MOCKUP.mini,
            label: { ...mini.label, size: FAR.miniLabel },
            title: { ...mini.title, size: FAR.miniTitle, minSize: FAR.miniLabel },
            arm: {
                ...MOCKUP.phoneMiniArm,
                // W-175：設計稿 miniArm() 嘅 armScale = HV_SCALE（唔係大唱臂嘅 0.6）
                scale: MOCKUP.scale,
                pivot: {
                    x: MOCKUP.disc.x + (pivot.x - MOCKUP.phoneDisc.x) * MOCKUP.scale,
                    y: MOCKUP.disc.y + (pivot.y - MOCKUP.phoneDisc.y) * MOCKUP.scale,
                },
            },
        });
    });

    // 第 427、428、1343 行：歌單欄喺細掣右邊；位置條離歌號 22；第 2704 行行距跟字級
    it('should carry the held track column of the mockup', () => {
        const held = phone.heldTracks;
        expect(SQUARE.heldTracks).toEqual({
            ...held,
            ...MOCKUP.panel,
            size: FAR.panel,
            pitch: Math.round(FAR.panel * MOCKUP.typePitch.panel),
            bar: { ...held.bar, x: MOCKUP.panel.x - MOCKUP.panelBarGap },
            hitLeft: MOCKUP.panel.x - MOCKUP.panelBarGap,
        });
    });

    // 第 1416 行（W-107）：每行透明範圍由位置條（barX）起到 right + rowPad，唔遮左邊三粒細掣
    it('should start each held row touch area at the position bar, as the mockup does', () => {
        const barX = MOCKUP.panel.x - MOCKUP.panelBarGap;
        expect(heldRowHitLeft(SQUARE)).toBe(barX);
        expect(heldRowHitRight(SQUARE)).toBe(MOCKUP.panel.right + MOCKUP.panelRowPad);
    });

    // 第 414 行 HV_ARC；第 2698–2703 行：行距跟字級換算做角度、上下見幾多行由 topY 計
    it('should carry the arc list from the mockup formulas', () => {
        expect(ARC_STEP).toBe(11);
        expect(ARC_ROWS).toBe(4.8);
        expect(SQUARE.arc).toEqual({ r: MOCKUP.arc.r, stepDeg: ARC_STEP });
        expect(SQUARE.list).toEqual({
            ...phone.list,
            focusSize: FAR.listFocus,
            restSize: FAR.listRest,
            visible: Math.min(MOCKUP.phoneListVisible, ARC_ROWS),
        });
        // 第 409 行：弧線最左（碟心 x − r）喺細掣右邊、相隔 ≥ CONTROL_GAP
        const buttonRight = MOCKUP.columnX + buttonOuterRadius(SQUARE);
        expect(MOCKUP.disc.x - MOCKUP.arc.r - buttonRight).toBeGreaterThanOrEqual(
            SQUARE.clearance.controlGap,
        );
    });

    /*
     * 歌書歌詞（第 423、424、1851、2706–2709 行）：弧線字級 36／26、直身一欄、唱片夾窿前面留 12；上下見幾多行同歌單一樣。
     * 冇簡介：上下各 4.8 格（applyType() ROLL.visibleSteps）。W-176（用戶 2026-12-12「按情況決定」）：單曲簡介（D201）令
     *「第 nn 首」行移低一行，上面只見整數格（aboveNote）；D231：Favourites 單曲有簡介（左上四行）再少一行（aboveLowered）。
     * 直身一欄頂跟左上資訊向下移（infoDrop）：簡介 = 簡介行距（mockup NOTE.pitch = round(30 × 38 / 24)），原本嗰隻碟再加佢嘅行距
     */
    it('should carry the booklet lyrics of the mockup and step them clear of a single intro', () => {
        const { lyrics } = phone.booklet;
        expect(SQUARE.booklet.lyrics).toEqual({
            ...lyrics,
            hubGap: MOCKUP.plainHubGap,
            arc: { ...lyrics.arc, now: FAR.lyricNow, other: FAR.lyricOther },
            plain: {
                ...lyrics.plain,
                ...MOCKUP.plain,
                size: FAR.plain,
                infoDrop: { note: SQUARE.info.note.pitch, origin: SQUARE.info.origin.belowTrack },
            },
            roll: {
                ...lyrics.roll,
                visibleSteps: Math.min(MOCKUP.phoneRollVisible, ARC_ROWS),
                rows: {
                    above: ARC_ROWS,
                    below: ARC_ROWS,
                    aboveNote: Math.floor(ARC_ROWS),
                    aboveLowered: Math.floor(ARC_ROWS) - 1,
                },
            },
        });
        expect(SQUARE.info.note.pitch).toBe(Math.round(FAR.note * MOCKUP.typePitch.note));
    });

    /*
     * 曲詞編監（第 424 行 HV_CREDITS、第 1863 行 creditsOrigin()、第 2714 行 applyType()）：右下一欄，最長嗰行右邊 =
     * W − pad、最後一行基線 = H − pad；字級 21／24，行距 = round(24 × 48 / 26)，名離標籤 round(21 × 44 / 24)
     */
    it('should anchor the booklet credits at the bottom right of the mockup', () => {
        const { credits } = SQUARE.booklet;
        const { pad, labelGapPerSize } = MOCKUP.credits;
        const phoneCredits = phone.booklet.credits;
        expect(credits).toEqual({
            ...phoneCredits,
            x: DESIGN_WIDTH - pad,
            y: SQUARE_DESIGN_HEIGHT - pad,
            label: FAR.creditLabel,
            value: FAR.creditValue,
            pitch: Math.round(FAR.creditValue * MOCKUP.typePitch.credit),
            valueDx: Math.round(FAR.creditLabel * labelGapPerSize),
            minSize: Math.round((FAR.creditValue * phoneCredits.minSize) / phoneCredits.value),
            // 名太長（設計稿冇畫）停喺邊唔係設計稿數字：由 bookletClearance.test 驗（離弧線歌詞 ≥ controlGap、唔掂直身一欄）
            bottomRight: { minLeft: expect.any(Number) },
        });
        expect(SQUARE.booklet.veil).toBe(phone.booklet.veil);
    });

    // 電視（HV_TV_BODY、realistic.js HV_TV_LAYOUT；T-093f）：正面控制板款，成個舞台（squareTv.test 逐項驗）
    it('should use the front-panel TV across the whole stage', () => {
        expect(SQUARE.tv).not.toBe(phone.tv);
        expect(SQUARE.tvFit).toEqual({ x: 0, y: 0, scale: 1 });
    });

    /*
     * 第 418–419 行 HV_SWIPE_WASH、第 2299–2301 行 swipeArcPreview()（T-093d，D228）：弧線最左喺碟外面（淺色底），
     * 所以成個舞台（唱片壓碟留窿）壓暗 0.62；其他照手機 SWIPE_ARC（行數、字最光、icon）
     */
    it('should wash the whole stage while swiping, as the mockup does', () => {
        expect(SQUARE.skipPreview).toEqual({
            ...phone.skipPreview,
            wash: MOCKUP.swipeWash,
            washScope: 'stage',
        });
    });

    // 手機零改變：其他版面照舊淨係壓暗碟面
    it('should keep the disc wash on every other layout', () => {
        LAYOUTS.filter((layout) => layout !== SQUARE).forEach((layout) =>
            expect(layout.skipPreview.washScope).toBe('disc'),
        );
    });

    // 第 413、2152、2179–2190 行：Preload 喺正方形入面重新排；App 名、說明、副題用遠距離字級
    it('should carry the preload of the mockup', () => {
        const { preload } = SQUARE;
        const { preload: mockup } = MOCKUP;
        expect(preload.logo).toEqual({
            ...phone.preload.logo,
            y: mockup.logoY,
            width: mockup.logoW,
        });
        expect(preload.bar).toEqual({
            ...phone.preload.bar,
            x: (DESIGN_WIDTH - mockup.barW) / 2,
            y: mockup.barY,
            width: mockup.barW,
        });
        expect(preload.name).toEqual({ ...phone.preload.name, y: mockup.nameY, size: FAR.appName });
        expect(preload.notice).toEqual({
            ...phone.preload.notice,
            y: mockup.noteY,
            size: FAR.meta,
        });
        expect(preload.tagline).toEqual({ ...phone.preload.tagline, size: FAR.tagline });
    });

    /*
     * Preload 失敗（設計稿冇畫；D230 跟手機排法：提示 + 重試掣）。T-093g：正方形進度線去 App 名得 100 單位（手機 162），
     * 照手機離進度線嘅距離，重試掣會壓住「R Gram」；改為重試掣喺進度線嘅位、提示喺上面，兩樣都喺副題同 App 名中間
     */
    describe('preload failure (D230)', () => {
        const { preload } = SQUARE;
        const { message, retry } = preload.failure;
        /** logo-full.png 640 × 525 */
        const logoHeight = (preload.logo.width * 525) / 640;
        const taglineBaseline = preload.logo.y + logoHeight / 2 + preload.tagline.gap;

        it('should put the retry button where the progress line was', () => {
            expect(retry.y).toBe(MOCKUP.preload.barY);
            expect(retry.x).toBe(DESIGN_WIDTH / 2);
        });

        it('should keep the retry button at least 44 CSS px on the 544 px screen', () => {
            expect((retry.hit * SQUARE_WIDTH_PX) / DESIGN_WIDTH).toBeGreaterThanOrEqual(44);
        });

        it('should keep the retry frame clear of the app name below', () => {
            expect(retry.y + retry.height / 2).toBeLessThan(preload.name.y - preload.name.size);
        });

        it('should keep the message between the tagline and the retry frame', () => {
            expect(message.y - message.size).toBeGreaterThan(taglineBaseline);
            expect(message.y).toBeLessThan(retry.y - retry.height / 2);
        });
    });

    it('should keep the phone values the mockup does not override', () => {
        const same = [
            'typography',
            'hub',
            'discStyles',
            'spindlePin',
            'weight',
            'favouritesLogo',
            'favouritesLabel',
            'brandLabel',
            'skip',
        ] as const;
        same.forEach((key) => expect(SQUARE[key]).toEqual(phone[key]));
        expect(SQUARE.arcFocus).toBeUndefined();
        expect(SQUARE.fold).toBeUndefined();
    });

    // 淨空規則測試（clearance、bookletClearance、bleedClearance）逐份 LAYOUTS 跑
    it('should be one of the layouts the clearance rules cover', () => {
        expect(LAYOUTS).toContain(SQUARE);
    });
});
