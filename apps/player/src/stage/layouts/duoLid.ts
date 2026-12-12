import { DUO_OPEN_FOLD_Y, OPEN_PORTRAIT_BASE } from './duoOpenPortrait';
import { sideTvLayout } from './splitTv';
import type { LidPanelLayout } from './splitTypes';

/*
 * Duo 打開・直機蓋（CR-030 D220；設計稿 _mockups_/iphone-duo/src/template.html 嘅 LID_PANEL）：機蓋自己嘅
 * 1080 × 773 座標（畫喺打開・直畫布頂半，一單位 = 畫布一單位）。歌書同 MV 電視喺度出：
 * - 歌書：歌資訊同歌詞縮細 25%（用戶 2026-12-10）；曲詞編監放右邊，唔撞弧線；歌詞弧線圓心喺左邊遠處，行距收窄（約 40）
 *   先放得落；冇時間標記欄喺曲詞編監下面開始、漸變（LID_FADE_Y 680）之前完；機蓋唔畫底色同暗層（PANEL_BARE）
 * - D203（B-161 用戶揀 A）：原本嗰隻碟行 y 396、字 18；歌詞成組落一行（≈ 40.1），曲詞編監唔落
 * - MV：側板電視用盡闊度、貼實機蓋四角（1080 × 773，TV_FIT 0, 0, 1）
 * 冇列出嘅數字同打開・直一樣（設計稿 `...DUO_OPEN_PORTRAIT`；摺位、歌資訊卡、暗底漸變唔帶入）
 */

/** 機蓋高度（設計稿 LID_PANEL.H = OPEN_FOLD_Y） */
export const LID_HEIGHT = DUO_OPEN_FOLD_Y;

/** 歌書弧線（設計稿 LID_ARC）：中心行 (130, 510)；第一行 ≈ 390，行距 1000 × sin 2.3° ≈ 40 */
const LID_ARC = { r: 1000, centreRowX: 130, centreY: 510, stepDeg: 2.3 } as const;
/** 虛擬碟半徑（設計稿 LID_PANEL.DISC.r） */
const LID_DISC_R = 350;
/** 版面表一個小數位（設計稿 n1） */
const ONE_DECIMAL = 10;
const DEG = Math.PI / 180;
/** D203 歌詞成組落一行（設計稿 ORIGIN_LYRIC_DROP = n1(r × sin step)） */
const LYRIC_DROP =
    Math.round(LID_ARC.r * Math.sin(LID_ARC.stepDeg * DEG) * ONE_DECIMAL) / ONE_DECIMAL;
/** 設計稿 NOTE：簡介基線同行距（「第 nn 首」行喺 NOTE.y，有簡介落一個 pitch） */
const NOTE = { y: 340, pitch: 28, size: 18 } as const;
/** 設計稿 ORIGIN：原本嗰隻碟行（= 「第 nn 首」368 + NOTE.pitch） */
const ORIGIN = { y: 396, size: 18 } as const;
/** 設計稿 booklet()：冇 LYRIC_ROWS = 上下各 3 行（LYRICS 7 行、LYRIC_NOW 3） */
const LYRIC_ROWS_EACH_SIDE = 3;

/** 機蓋左欄右邊（設計稿 SONG_FIT.right）：歌名同有時間標記嘅歌詞都唔伸入右邊嘅曲詞編監（620） */
const LEFT_COLUMN_RIGHT = 590;

const { info, booklet } = OPEN_PORTRAIT_BASE;
const { lyrics } = booklet;
/** 設計稿 ARC = { now: 33, other: 24 }；冇歌詞嘅提示字級設計稿冇畫，跟手機（32 = other）用 other */
const LYRIC_SIZE = { now: 33, other: 24 } as const;

export const DUO_LID: LidPanelLayout = {
    ...OPEN_PORTRAIT_BASE,
    id: 'duoLid',
    disc: { x: LID_ARC.centreRowX - LID_ARC.r, y: LID_ARC.centreY, r: LID_DISC_R },
    arc: { r: LID_ARC.r, stepDeg: LID_ARC.stepDeg },
    list: { ...OPEN_PORTRAIT_BASE.list, visible: 3.3 },
    info: {
        ...info,
        // 歌名唔好伸入右邊嘅曲詞編監
        song: {
            ...info.song,
            x: 110,
            y: 300,
            size: 33,
            minSize: 24,
            maxRight: LEFT_COLUMN_RIGHT,
            pitch: 28,
        },
        bars: { ...info.bars, step: 10, width: 6, height: 22 },
        note: { ...info.note, ...NOTE },
        track: { ...info.track, y: NOTE.y },
        origin: { ...info.origin, size: ORIGIN.size, belowTrack: ORIGIN.y - NOTE.y - NOTE.pitch },
    },
    booklet: {
        ...booklet,
        credits: { ...booklet.credits, x: 620, y: 296, pitch: 36, label: 18, value: 20 },
        lyrics: {
            ...lyrics,
            arc: { ...lyrics.arc, ...LYRIC_SIZE, nowMin: LYRIC_SIZE.other },
            // 喺曲詞編監（右邊 296–404）下面先開始；漸變（LID_FADE_Y）之前完
            plain: { ...lyrics.plain, x: 130, right: 1000, top: 430, bottom: 680, size: 22 },
            // S-923：第 −3 行（y ≈ 390）同曲詞編監（296–404）同高，長句會伸入 x ≥ 620；斷行停喺左欄（設計稿冇畫長句，
            // 跟「曲詞編監放右邊，唔撞弧線」同歌名嘅右邊界）
            roll: { ...lyrics.roll, visibleSteps: LYRIC_ROWS_EACH_SIDE, right: LEFT_COLUMN_RIGHT },
        },
    },
    tv: sideTvLayout(LID_HEIGHT),
    tvFit: { x: 0, y: 0, scale: 1 },
    arcFocus: { deg: 0, dir: 1 },
    lyricDrop: LYRIC_DROP,
    creditShift: false,
    panelInfo: true,
    dimHole: false,
    backdrop: false,
    outerVeil: true,
};
