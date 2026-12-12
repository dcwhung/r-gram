import { DESIGN_WIDTH } from '../fitStage';
import { DUO_LID, LID_HEIGHT } from './duoLid';
import { DUO_OPEN_FOLD_Y, DUO_OPEN_PORTRAIT } from './duoOpenPortrait';

const lid = DUO_LID;
const open = DUO_OPEN_PORTRAIT;

/*
 * T-167a：Duo 打開・直機蓋（設計稿 _mockups_/iphone-duo/src/template.html 嘅 LID_PANEL，約第 445–474 行）：
 * 機蓋自己嘅 1080 × 773 座標（畫喺打開・直畫布頂半，一單位 = 畫布一單位）；歌書同 MV 電視喺度出。
 * 冇列出嘅數字同打開・直一樣（設計稿 `...DUO_OPEN_PORTRAIT`）
 */
describe('DUO_LID', () => {
    // 第 454 行：H = OPEN_FOLD_Y；PX_W 跟打開・直（612）
    it('should be the top half of the open portrait canvas', () => {
        expect(lid.id).toBe('duoLid');
        expect(LID_HEIGHT).toBe(DUO_OPEN_FOLD_Y);
        expect(lid.clearance).toEqual(open.clearance);
    });

    // 第 452、455–456 行：LID_ARC = { r: 1000, centreRowX: 130, centreY: 510, step: 2.3 }；
    // DISC = { x: centreRowX − r, y: centreY, r: 350 }；ARC_BASE 0、ARC_DIR 1（圓心喺左邊遠處）
    it('should put the virtual disc far left of the lid like the mockup', () => {
        expect(lid.disc).toEqual({ x: -870, y: 510, r: 350 });
        expect(lid.arc).toEqual({ r: 1000, stepDeg: 2.3 });
        expect(lid.arcFocus).toEqual({ deg: 0, dir: 1 });
    });

    // 第 457 行：LIST = { r, step, visible: 3.3 }
    it('should carry the list visibility of the mockup', () => {
        expect(lid.list).toEqual({ ...open.list, visible: 3.3 });
    });

    // 第 459 行：CREDITS = { x: 620, y: 296, pitch: 36, label: 18, value: 20 }（曲詞編監喺右邊）
    it('should carry the credits on the right like the mockup', () => {
        expect(lid.booklet.credits).toEqual({
            ...open.booklet.credits,
            x: 620,
            y: 296,
            pitch: 36,
            label: 18,
            value: 20,
        });
    });

    // 第 460–462 行：SONG_FIT = { x: 110, y: 300, size: 33, min: 24, right: 590, pitch: 28 }；
    // EQ = { pitch: 10, w: 6, h: 22 }；NOTE = { y: 340, pitch: 28, size: 18 }；「第 nn 首」行喺 NOTE.y
    it('should carry the smaller song info of the mockup', () => {
        const { info } = lid;
        expect(info.song).toEqual({
            ...open.info.song,
            x: 110,
            y: 300,
            size: 33,
            minSize: 24,
            maxRight: 590,
            pitch: 28,
        });
        expect(info.bars).toEqual({ ...open.info.bars, step: 10, width: 6, height: 22 });
        expect(info.note).toEqual({ ...open.info.note, y: 340, pitch: 28, size: 18 });
        expect(info.track).toEqual({ ...open.info.track, y: 340 });
    });

    // 第 471–473 行（B-161 用戶揀 A）：ORIGIN = { y: 396, size: 18 }（= 「第 nn 首」368 + NOTE.pitch 28）；
    // ORIGIN_LYRIC_DROP = n1(r × sin 2.3°) ≈ 40.1；NO_CREDIT_SHIFT
    it('should drop the lyrics, not the credits, under the original-album line', () => {
        const { track, note, origin } = lid.info;
        expect(origin.size).toBe(18);
        expect(track.y + note.pitch + origin.belowTrack).toBe(396);
        expect(lid.lyricDrop).toBe(40.1);
        expect(lid.creditShift).toBe(false);
    });

    // 第 463–464 行：ARC = { now: 33, other: 24 }；PLAIN_LAYOUT = { x: 130, right: 1000, top: 430, bottom: LID_FADE_Y 680, size: 22 }；
    // booklet()：冇 LYRIC_ROWS = 上下各 3 行（LYRICS 7 行、LYRIC_NOW 3）
    it('should carry the smaller lyrics of the mockup', () => {
        const { lyrics } = lid.booklet;
        expect(lyrics.arc).toEqual({ ...open.booklet.lyrics.arc, now: 33, other: 24, nowMin: 24 });
        expect(lyrics.plain).toEqual({
            ...open.booklet.lyrics.plain,
            x: 130,
            right: 1000,
            top: 430,
            bottom: 680,
            size: 22,
        });
        expect(lyrics.roll.visibleSteps).toBe(3);
        expect(lyrics.roll.rows).toBeUndefined();
    });

    // T-167e（交接 S-923，第 −3 行長歌詞撞 x ≥ 620 嘅曲詞編監）：有時間標記嘅句同歌名一樣停喺機蓋左欄
    //（SONG_FIT.right 590），唔伸入右邊嘅曲詞編監
    it('should stop the timed lyrics at the left column edge like the song name', () => {
        expect(lid.booklet.lyrics.roll.right).toBe(590);
        expect(lid.booklet.lyrics.roll.right).toBe(lid.info.song.maxRight);
    });

    // 第 454、469 行：PANEL_INFO；PANEL_BARE（機蓋唔畫底色同暗層，由打開・直畫布畫 LID_FADE）
    it('should leave the veil to the open portrait canvas', () => {
        expect(lid.panelInfo).toBe(true);
        expect(lid.dimHole).toBe(false);
        expect(lid.backdrop).toBe(false);
        expect(lid.outerVeil).toBe(true);
    });

    // 第 467–468 行：TV_STYLE 'side'、TV = { x: 0, w: W }、TV_ASPECT = FOLD_Y ÷ W；TV_FIT = { x: 0, y: 0, scale: 1 }
    it('should fill the lid with the side tv', () => {
        expect(lid.tv).toMatchObject({ x: 0, y: 0, w: DESIGN_WIDTH, h: LID_HEIGHT });
        expect(lid.tvFit).toEqual({ x: 0, y: 0, scale: 1 });
    });

    it('should keep the open portrait title and version', () => {
        expect(lid.info.title).toEqual(open.info.title);
        expect(lid.info.version).toEqual(open.info.version);
    });
});
