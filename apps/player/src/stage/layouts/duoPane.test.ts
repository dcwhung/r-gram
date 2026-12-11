import { DESIGN_WIDTH } from '../fitStage';
import { DUO_PANE, DUO_PANE_HEIGHT, MACHINE_K, PANE_WIDTH_PX } from './duoPane';
import { LAYOUTS } from './index';
import { smallestLongestTitleSize } from './testing/mockupTitle';
import { PHONE_LAYOUT, SCREW_INSET } from './phone';

/*
 * Duo 闔上・直（CR-030 D220）：數值以設計稿 _mockups_/iphone-duo/src/template.html 嘅 DUO_CLOSED（約第 360–410 行）做準；
 * 冇列出嘅數字同手機一樣（設計稿 makeEngine() 用手機預設值）
 */
describe('DUO_PANE', () => {
    // 第 371、375、389 行：DUO_PX.closed = [426, 612]、MACHINE_K = 0.81、H 1552
    it('should carry the pane size and the machine scale of the mockup', () => {
        expect(DUO_PANE.id).toBe('duoPane');
        expect(DUO_PANE_HEIGHT).toBe(1552);
        expect(PANE_WIDTH_PX).toBe(426);
        expect(MACHINE_K).toBe(0.81);
        expect(SCREW_INSET).toBe(62);
    });

    // 第 390、391 行：DISC = { x: 967, y: 966, r: 567 }、PLATTER = { r: 580 }
    it('should carry the disc and platter of the mockup', () => {
        expect(DUO_PANE.disc).toEqual({ x: 967, y: 966, r: 567 });
        expect(DUO_PANE.platter).toEqual({ r: 580 });
    });

    // 第 392 行：ARM = { x: 935, y: 265, len: 518, base: 75, park: 170 }；播放角度同手機；唱臂跟 MACHINE_K 縮（realistic.js ARM_RS）
    it('should carry the tonearm of the mockup, scaled by MACHINE_K', () => {
        expect(DUO_PANE.arm).toEqual({
            x: 935,
            y: 265,
            base: 75,
            parkDeg: 170,
            playDeg: PHONE_LAYOUT.arm.playDeg,
            scale: 0.81,
        });
    });

    // 第 393 行：ORBIT = { r: 810 }（其他同手機）
    it('should carry the orbit radius of the mockup', () => {
        expect(DUO_PANE.orbit).toEqual({ ...PHONE_LAYOUT.orbit, r: 810 });
    });

    // 第 394、395 行：TITLE_RIGHT 800、SONG_FIT = { right: 772 }；info()：拎住碟時碟名到 MINI.x − MINI.r − 20
    it('should carry the title and song right edges of the mockup', () => {
        expect(DUO_PANE.info.title.maxRight).toBe(800);
        expect(DUO_PANE.info.title.rightWhenHeld).toBe(908 - 90 - 20);
        expect(DUO_PANE.info.song.maxRight).toBe(772);
    });

    /*
     * 最長碟名六格（EXTRA_VIEWS LONGEST_ALBUM_TITLES，用戶 2026-12-10）：設計稿 info() 碟名縮字冇下限，
     * 「We Are RubberBand (Greatest Hits)」喺 800／798 前面縮到 38.6 仍然成個顯示；手機下限 48 會截短
     */
    it('should let the album title shrink to the smallest size of the longest-title cells', () => {
        const smallest = smallestLongestTitleSize(DUO_PANE.info);
        expect(smallest).toBeCloseTo(38.6, 1);
        expect(DUO_PANE.info.title.minSize).toBeLessThanOrEqual(smallest);
    });

    /*
     * 「歌名好長 + 唱臂喺泊位」（VIEWS）：第二行連心形要喺泊位唱臂上面。設計稿 SONG_FIT.secondRight 用咗手機預設 470，
     * 但唱臂軸心上移、泊位 170 之後，第二行去到 470 時心形會疊住臂管；按淨空規則收到 400
     */
    it('should end the second song line before the parked tonearm of the pane', () => {
        expect(DUO_PANE.info.song.secondRight).toBe(400);
    });

    // 第 396、397 行：MINI = { x: 908, y: 292, r: 90, labelDy: −32, titleDy: 16 }；MINI_ARM = { pivot: (1508, 412), turnDeg: 40, parkDeg: 154 }
    it('should carry the mini turntable of the mockup', () => {
        const phone = PHONE_LAYOUT.miniTurntable;
        expect(DUO_PANE.miniTurntable).toEqual({
            ...phone,
            x: 908,
            y: 292,
            r: 90,
            label: { ...phone.label, dy: -32 },
            title: { ...phone.title, dy: 16 },
            arm: { pivot: { x: 1508, y: 412 }, turnDeg: 40, parkDeg: 154 },
        });
    });

    // 第 398 行 KNOB_Y 1416；第 756 行 KNOB.x = round(platterLeftAt(KNOB_Y) ÷ 2) = round(601.08 ÷ 2)
    it('should place the knob where the mockup does', () => {
        expect(DUO_PANE.knob).toEqual({ ...PHONE_LAYOUT.knob, x: 301, y: 1416 });
    });

    // 第 399 行：BUTTON_Y = [1056, 1186, 1316]（x 同手機 112）
    it('should carry the small buttons of the mockup', () => {
        expect(DUO_PANE.buttons.items).toEqual([
            { id: 'booklet', x: 112, y: 1056 },
            { id: 'mv', x: 112, y: 1186 },
            { id: 'mode', x: 112, y: 1316 },
        ]);
    });

    // 第 621 行：SCREWS 預設 [[62, 62], [62, H − 62], [W − 62, 62]]
    it('should put the three screws at the pane corners', () => {
        expect(DUO_PANE.screws).toEqual({
            points: [
                { x: 62, y: 62 },
                { x: 62, y: 1490 },
                { x: DESIGN_WIDTH - 62, y: 62 },
            ],
            zoneIndex: 1,
        });
    });

    // 第 400 行：TRACKLIST = { bottomIdle: 966, bottomOpen: 1102 }
    it('should carry the held track column bottoms of the mockup', () => {
        expect(DUO_PANE.heldTracks).toEqual({
            ...PHONE_LAYOUT.heldTracks,
            bottomIdle: 966,
            bottomOpen: 1102,
        });
    });

    // 第 401、402 行：LIST、ARC = { r: 450, step: 11.4 }
    it('should carry the list and booklet arc of the mockup', () => {
        expect(DUO_PANE.arc).toEqual({ r: 450, stepDeg: 11.4 });
    });

    // 「歌書（㩒 i）」：設計稿 booklet() 冇 LYRIC_ROWS，弧線上下各 3 行（LYRICS 7 行、LYRIC_NOW 3）
    it('should show three lyric rows above and below the focus like the mockup booklet', () => {
        expect(DUO_PANE.booklet.lyrics.roll).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.roll,
            visibleSteps: 3,
        });
    });

    // 第 403 行：PLAIN_LAYOUT = { bottom: 1282 }
    it('should end the plain lyrics where the mockup does', () => {
        expect(DUO_PANE.booklet.lyrics.plain).toEqual({
            ...PHONE_LAYOUT.booklet.lyrics.plain,
            bottom: 1282,
        });
    });

    // 第 404 行：PRELOAD = { logoY: 676, barW: 400, barUp: 280, nameUp: 118, noteUp: 74 }（由畫面底向上量）
    it('should carry the preload positions of the mockup, measured up from the pane bottom', () => {
        const { preload } = DUO_PANE;
        expect(preload.logo).toEqual({ ...PHONE_LAYOUT.preload.logo, y: 676 });
        expect(preload.bar).toEqual({ ...PHONE_LAYOUT.preload.bar, y: 1552 - 280 });
        expect(preload.name.y).toBe(1552 - 118);
        expect(preload.notice.y).toBe(1552 - 74);
    });

    // 設計稿冇畫 Preload 錯誤：同手機一樣，跟進度線嘅相對位置
    it('should keep the preload failure where the phone has it relative to the bar', () => {
        const phone = PHONE_LAYOUT.preload;
        const { preload } = DUO_PANE;
        expect(preload.failure.message.y - preload.bar.y).toBe(
            phone.failure.message.y - phone.bar.y,
        );
        expect(preload.failure.retry.y - preload.bar.y).toBe(phone.failure.retry.y - phone.bar.y);
    });

    // 第 405 行：TV_FIT = { x: (1080 − 1080 × 0.92) ÷ 2, y: 1552 − 992 × 0.92, scale: 0.92 }（電視貼底）
    it('should fit the phone TV at the bottom of the pane like the mockup', () => {
        expect(DUO_PANE.tv).toBe(PHONE_LAYOUT.tv);
        expect(DUO_PANE.tvFit?.scale).toBe(0.92);
        expect(DUO_PANE.tvFit?.x).toBeCloseTo((1080 - 1080 * 0.92) / 2);
        expect(DUO_PANE.tvFit?.y).toBeCloseTo(1552 - 992 * 0.92);
    });

    // 第 563 行：PT_PER_UNIT = PX_W ÷ W（闔上・直 426 px 闊）
    it('should size the 44pt touch targets for a 426 pt wide pane', () => {
        expect(DUO_PANE.clearance).toEqual({ ...PHONE_LAYOUT.clearance, viewportPt: 426 });
    });

    // 淨空規則測試（clearance、bookletClearance、bleedClearance）逐份 LAYOUTS 跑
    it('should be one of the layouts the clearance rules cover', () => {
        expect(LAYOUTS).toContain(DUO_PANE);
    });

    it('should keep every other table the same as the phone', () => {
        const same = [
            'typography',
            'hub',
            'discStyles',
            'spindlePin',
            'weight',
            'favouritesLogo',
            'favouritesLabel',
            'brandLabel',
            'scale',
            'dial',
            'list',
            'skip',
            'skipPreview',
        ] as const;
        same.forEach((key) => expect(DUO_PANE[key]).toEqual(PHONE_LAYOUT[key]));
        expect(DUO_PANE.booklet.credits).toEqual(PHONE_LAYOUT.booklet.credits);
        expect(DUO_PANE.info.version).toEqual(PHONE_LAYOUT.info.version);
    });
});
