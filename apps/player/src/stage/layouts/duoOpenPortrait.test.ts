import { DESIGN_WIDTH } from '../fitStage';
import { PANE_BASE, PANE_TITLE_MIN_SIZE, TV_BOX, TV_LEFT, TV_SCALE } from './duoPane';
import {
    DUO_OPEN_FOLD_Y,
    DUO_OPEN_PORTRAIT,
    DUO_OPEN_PORTRAIT_HEIGHT,
    OPEN_PORTRAIT_WIDTH_PX,
} from './duoOpenPortrait';
import { LAYOUTS } from './index';
import { PHONE_LAYOUT } from './phone';
import { smallestLongestTitleSize } from './testing/mockupTitle';

const layout = DUO_OPEN_PORTRAIT;

/*
 * T-167a：Duo 打開・直（CR-030 D220）。數值以設計稿 _mockups_/iphone-duo/src/template.html 嘅 DUO_OPEN_PORTRAIT
 *（約第 410–444 行）、nowCard()（第 1751 行）、LID_FADE 同 lidLook()（第 2917–2920 行）做準；
 * 冇列出嘅數字同闔上・直一樣（設計稿 `...DUO_CLOSED`），所以由 PANE_BASE 展開
 */
describe('DUO_OPEN_PORTRAIT', () => {
    // 第 371、415–417 行：DUO_PX.openPortrait = [612, 876]、H 1546、FOLD_Y = 1546 ÷ 2
    it('should carry the canvas size and the fold of the mockup', () => {
        expect(layout.id).toBe('duoOpenPortrait');
        expect(DUO_OPEN_PORTRAIT_HEIGHT).toBe(1546);
        expect(OPEN_PORTRAIT_WIDTH_PX).toBe(612);
        expect(DUO_OPEN_FOLD_Y).toBe(773);
        expect(layout.fold.y).toBe(DUO_OPEN_FOLD_Y);
        expect(layout.clearance).toEqual({ ...PHONE_LAYOUT.clearance, viewportPt: 612 });
    });

    // 第 2918–2920 行 lidLook()：摺位下面 28 高嘅陰影（0.10 → 0）、摺位一條 2 高嘅線（0.14）
    it('should carry the fold shade and line of the mockup', () => {
        expect(layout.fold).toEqual({
            y: 773,
            shade: { height: 28, opacity: 0.1 },
            line: { width: 2, opacity: 0.14 },
        });
    });

    // 第 2917 行：LID_FADE = { below: 200, stops: [[0, .8], [.4, .8], [.55, .7], [.7, .5], [.85, .24], [.95, .07], [1, 0]] }
    it('should carry the booklet fade over the lid of the mockup', () => {
        expect(layout.lidFade).toEqual({
            below: 200,
            stops: [
                [0, 0.8],
                [0.4, 0.8],
                [0.55, 0.7],
                [0.7, 0.5],
                [0.85, 0.24],
                [0.95, 0.07],
                [1, 0],
            ],
        });
    });

    // 第 421–422 行：MACHINE_K 0.42；DISC = { x: 630, y: 1164, r: 294 }、PLATTER = { r: 301 }
    it('should carry the turntable of the mockup', () => {
        expect(layout.disc).toEqual({ x: 630, y: 1164, r: 294 });
        expect(layout.platter).toEqual({ r: 301 });
    });

    // 第 425–426 行：ARM = { x: 970, y: 904, len: 323, base: 46, park: 131.5, play: 99.2, turnDeg: 39.2 }、ARM_SCALE 0.504
    it('should carry the mirrored tonearm of the mockup', () => {
        expect(layout.arm).toEqual({
            x: 970,
            y: 904,
            base: 46,
            parkDeg: 131.5,
            playDeg: 99.2,
            side: 'left',
            turnDeg: 39.2,
            scale: 0.504,
        });
    });

    // 第 427 行：ORBIT = { r: 800, a0: −90, step: 28.5 }
    it('should carry the disc orbit of the mockup', () => {
        expect(layout.orbit).toEqual({
            ...PHONE_LAYOUT.orbit,
            r: 800,
            startDeg: -90,
            stepDeg: 28.5,
        });
    });

    // 第 430–433 行：KNOB_Y 1360、KNOB_X 215；SCALE = { from: 225, to: 382 }；
    // SCREWS 四粒；BUTTON_Y = [905, 1035, 1165]
    it('should carry the knob, scale, screws and small buttons of the mockup', () => {
        expect(layout.knob).toEqual({ ...PHONE_LAYOUT.knob, x: 215, y: 1360 });
        expect(layout.scale).toEqual({ ...PHONE_LAYOUT.scale, fromDeg: 225, toDeg: 382 });
        expect(layout.screws).toEqual({
            points: [
                { x: 62, y: 62 },
                { x: 1018, y: 62 },
                { x: 62, y: 1484 },
                { x: 1018, y: 1484 },
            ],
            zoneIndex: 2,
        });
        expect(layout.buttons.items).toEqual([
            { id: 'booklet', x: 112, y: 905 },
            { id: 'mv', x: 112, y: 1035 },
            { id: 'mode', x: 112, y: 1165 },
        ]);
    });

    // 第 435–436 行：MINI = { x: 908, y: 278, r: 75, labelDy: −18, titleDy: 30 }；
    // MINI_ARM = { pivot: (911, 877), turnDeg: 40, parkDeg: 154 }
    it('should carry the mini turntable of the mockup', () => {
        expect(layout.miniTurntable).toEqual({
            ...PHONE_LAYOUT.miniTurntable,
            x: 908,
            y: 278,
            r: 75,
            label: { ...PHONE_LAYOUT.miniTurntable.label, dy: -18 },
            title: { ...PHONE_LAYOUT.miniTurntable.title, dy: 30 },
            arm: { pivot: { x: 911, y: 877 }, turnDeg: 40, parkDeg: 154 },
        });
    });

    // 第 428–429 行：SONG_FIT.right 1000、TITLE_RIGHT W − 70；info()：拎住碟時碟名到 MINI.x − MINI.r − 20
    it('should carry the full-width title and song of the mockup', () => {
        expect(layout.info.title.maxRight).toBe(DESIGN_WIDTH - 70);
        expect(layout.info.title.rightWhenHeld).toBe(908 - 75 - 20);
        expect(layout.info.song.maxRight).toBe(1000);
        expect(layout.info.song.secondRight).toBe(PHONE_LAYOUT.info.song.secondRight);
    });

    // S-905 做法：設計稿碟名縮字冇下限，最長碟名喺拎住另一隻碟（右界 813）時縮到約 39.4
    it('should let the longest album titles shrink as far as the mockup', () => {
        const smallest = smallestLongestTitleSize(layout.info);
        expect(smallest).toBeCloseTo(39.4, 1);
        expect(layout.info.title.minSize).toBe(PANE_TITLE_MIN_SIZE);
        expect(layout.info.title.minSize).toBeLessThanOrEqual(smallest);
    });

    // 第 437 行：TRACKLIST = { x: 74, right: 1006, top: 290, topAway: 360, bottomIdle: FOLD_Y − 33,
    // bottomOpen: FOLD_Y − 33, size: 24, pitch: 46, numberW: 46, gridRows: 8, gridCols: 4, colGap: 16 }；
    // trackGrid()：widthCols 冇 = gridCols；solidHaloFrom 冇 = 全部漸變；冇 topSong = 照用 top
    it('should carry the lid track grid of the mockup', () => {
        expect(layout.heldTracks).toEqual({
            ...PHONE_LAYOUT.heldTracks,
            x: 74,
            right: 1006,
            top: 290,
            topAway: 360,
            bottomIdle: 740,
            bottomOpen: 740,
            size: 24,
            pitch: 46,
            number: { ...PHONE_LAYOUT.heldTracks.number, width: 46 },
            grid: {
                rows: 8,
                cols: 4,
                widthCols: 4,
                colGap: 16,
                solidHaloFrom: 4,
                // S-924：設計稿冇 solidHaloFrom 時歌號冇白邊
                numberHalo: false,
                topSong: 290,
                // S-938：設計稿淨打開・橫（floatTop）欄頂轉位先飄；打開・直即時跳
                floatTop: false,
            },
        });
    });

    it('should fit eight rows between the column top and the bottom, above the fold', () => {
        const { grid, pitch, top, topAway, bottomIdle } = layout.heldTracks;
        expect(top + (grid?.rows ?? 0) * pitch).toBeLessThanOrEqual(bottomIdle);
        // 拎住另一隻碟：欄頂讓位畀細唱片機（topAway），八行照放得落
        expect((topAway ?? 0) + (grid?.rows ?? 0) * pitch).toBeLessThanOrEqual(bottomIdle);
        expect(bottomIdle).toBe(DUO_OPEN_FOLD_Y - 33);
    });

    // 第 439 行：NOW_CARD（label* 同 progress 係示範／冇用：碟名・年份細字拎走咗）；
    // nowCard()：落影 translate(−8 18)、0.28、fShadowL 26；音量條 rx 2；歌名每次縮 2；meta 字距 1；進度線底 0.07
    it('should carry the now-playing card of the mockup', () => {
        expect(layout.nowCard).toEqual({
            x: 74,
            right: 1006,
            centreY: 480,
            cover: {
                size: 280,
                corner: 6,
                art: 0.72,
                shadow: { dx: -8, dy: 18, opacity: 0.28, blur: 26 },
            },
            gap: 44,
            blockUp: 52,
            songGap: 86,
            song: { size: 66, minSize: 44, step: 2 },
            bars: { width: 10, step: 16, height: 44, gap: 18, corner: 2 },
            heart: { gap: 46, room: 80 },
            meta: { gap: 54, size: 28, spacing: 1 },
            progress: { gap: 40, height: 5, trackOpacity: 0.07 },
        });
    });

    // nowCard()：卡（封面頂到進度線底）喺機蓋入面、碟名年份下面
    it('should keep the now-playing card inside the lid, below the year line', () => {
        const card = layout.nowCard;
        const coverTop = card.centreY - card.cover.size / 2;
        const songY = card.centreY - card.blockUp + card.songGap;
        const barBottom = songY + card.meta.gap + card.progress.gap + card.progress.height;
        expect(coverTop).toBeGreaterThan(layout.info.year.y);
        expect(card.centreY + card.cover.size / 2).toBeLessThan(DUO_OPEN_FOLD_Y);
        expect(barBottom).toBeLessThan(DUO_OPEN_FOLD_Y);
        expect(card.right).toBeLessThanOrEqual(DESIGN_WIDTH);
    });

    // 第 440 行：LIST = { r: 330, step: 15.5 }（弧線歌單全畫面，沿唱盤嘅碟）
    it('should carry the list arc of the mockup', () => {
        expect(layout.arc).toEqual({ r: 330, stepDeg: 15.5 });
        expect(layout.list).toEqual(PHONE_LAYOUT.list);
    });

    // 第 443 行：PRELOAD = { logoY: 673, barW: 400, barUp: 280, nameUp: 118, noteUp: 74 }
    it('should carry the preload of the mockup', () => {
        const { preload } = layout;
        expect(preload.logo).toEqual({ ...PHONE_LAYOUT.preload.logo, y: 673 });
        expect(preload.bar.y).toBe(1546 - 280);
        expect(preload.name.y).toBe(1546 - 118);
        expect(preload.notice.y).toBe(1546 - 74);
    });

    // 第 444 行：TV_FIT = { x: (W − W × TV_SCALE) ÷ 2, y: 1546 − TV_BOX.body × TV_SCALE, scale: TV_SCALE }
    it('should carry the tv fit of the mockup', () => {
        expect(layout.tvFit).toEqual({
            x: TV_LEFT,
            y: 1546 - TV_BOX.body * TV_SCALE,
            scale: TV_SCALE,
        });
    });

    it('should keep the closed pane for everything the mockup does not override', () => {
        const same = ['typography', 'hub', 'discStyles', 'weight', 'dial', 'skip', 'tv'] as const;
        same.forEach((key) => expect(layout[key]).toEqual(PANE_BASE[key]));
    });

    // 淨空規則測試（clearance、bookletClearance、bleedClearance）逐份 LAYOUTS 跑（分區：唱盤、機蓋）
    it('should be one of the layouts the clearance rules cover', () => {
        expect(LAYOUTS).toContain(DUO_OPEN_PORTRAIT);
    });
});
