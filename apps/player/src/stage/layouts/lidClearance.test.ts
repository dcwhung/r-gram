import { DESIGN_WIDTH } from '../fitStage';
import { polar } from '../geometry';
import { DUO_LID, LID_HEIGHT } from './duoLid';

/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/*
 * B-164 ②（QA mockup-iphone-duo S-848，Chromium 量度）：機蓋歌書 D201／D203 嘅「第 02 首」（基線 368、字 22）
 * 底 375.1；有時間標記歌詞第一行（k = −3，中心 ≈ 389.9、字 24、dominant-baseline central）頂 376.7：
 * 只差 1.6 單位（冇重疊）。由量度換算嘅字形比例：基線下面 7.1 ÷ 22；中心上面 (389.9 − 376.7) ÷ 24
 */
const QA_TRACK_DESCENT_EM = 7.1 / 22;
const QA_ROW_HALF_EM = 0.548;
const B164_GAP = 1.6;
/** S-849（review 已接受）：D203 歌詞成組落一行之後，最尾一行（+3）底 683.3，入漸變（LID_FADE_Y 680）3.3 單位 */
const S849_FADE_OVERLAP = 3.3;
/** 上面兩個字形比例係由量度反推，同 review 量度差少少 */
const MEASURE_TOLERANCE = 0.2;
/** 曲、詞、編、監 */
const CREDIT_ROWS = 4;

const { info, booklet, disc, arc, arcFocus } = DUO_LID;
const { credits, lyrics } = booklet;
const rows = lyrics.roll.visibleSteps;

/** 第 k 行（離而家嗰行 k 行）嘅中心（設計稿 arcDeg(k) = ARC_BASE + ARC_DIR × k × step） */
const rowCentre = (k: number, drop = 0) => {
    const point = polar(disc, arc.r, arcFocus.deg + arcFocus.dir * k * arc.stepDeg);
    return { x: point.x, y: point.y + drop };
};
/** 一行嘅頂同底（`size` = 嗰行嘅字級） */
const rowTop = (k: number, size: number, drop = 0) => rowCentre(k, drop).y - size * QA_ROW_HALF_EM;
const lastCreditY = credits.y + (CREDIT_ROWS - 1) * credits.pitch;

/*
 * T-167a：打開・直機蓋（DUO_LID，1080 × 773）嘅淨空：全部喺機蓋入面；歌名唔伸入右邊嘅曲詞編監；
 * 冇時間標記欄喺曲詞編監下面、漸變（LID_FADE_Y）之前完；B-164 ② 鎖住「第 02 首」同歌詞第一行嘅距離
 */
describe('lid booklet (DUO_LID)', () => {
    it('should keep the song name (with its heart) left of the credits column', () => {
        expect(info.song.maxRight).toBeLessThan(credits.x);
        expect(info.song.secondRight).toBeLessThan(credits.x);
    });

    it('should keep the credits on the lid', () => {
        expect(credits.maxRight).toBeLessThanOrEqual(DESIGN_WIDTH);
        expect(credits.y - Math.max(credits.label, credits.value)).toBeGreaterThan(0);
    });

    it('should keep the plain column on the lid, below the last credit line, ending at the fade', () => {
        const { plain } = lyrics;
        expect(plain.top - ASCENT_EM * plain.size).toBeGreaterThan(lastCreditY);
        expect(plain.right).toBeLessThanOrEqual(DESIGN_WIDTH);
        expect(plain.bottom).toBeLessThan(LID_HEIGHT);
    });

    // B-164 ②：D201（單曲有簡介）「第 nn 首」行移低一行之後，同有時間標記歌詞第一行只差 1.6 單位：唔好再近
    it('should keep the moved track line at least 1.6 units above the first timed row', () => {
        const { track, note } = info;
        const trackBottom = track.y + note.pitch + track.size * QA_TRACK_DESCENT_EM;
        expect(track.y + note.pitch).toBe(368);
        expect(rowTop(-rows, lyrics.arc.other) - trackBottom).toBeGreaterThanOrEqual(B164_GAP);
    });

    // D203（B-161 A）：原本嗰隻碟行（396）下面，歌詞成組落 lyricDrop；曲詞編監唔落
    it('should keep the original-album line above the dropped first timed row', () => {
        const { track, note, origin } = info;
        const originBottom =
            track.y + note.pitch + origin.belowTrack + origin.size * QA_TRACK_DESCENT_EM;
        const top = rowTop(-rows, lyrics.arc.other, DUO_LID.lyricDrop);
        expect(top - originBottom).toBeGreaterThanOrEqual(B164_GAP);
    });

    // 每一行（而家嗰行用 now 字級）喺機蓋入面、喺弧線歌詞欄左邊（130）附近起；冇落：最尾一行喺漸變之前完
    it('should keep every timed row on the lid and before the fade', () => {
        for (let k = -rows; k <= rows; k += 1) {
            const size = k === 0 ? lyrics.arc.now : lyrics.arc.other;
            const centre = rowCentre(k);
            expect(centre.x).toBeGreaterThan(0);
            expect(centre.x).toBeLessThanOrEqual(lyrics.plain.x);
            expect(rowTop(k, size)).toBeGreaterThan(0);
            expect(centre.y + size * QA_ROW_HALF_EM).toBeLessThan(lyrics.plain.bottom);
        }
    });

    // S-849：D203 落咗一行，最尾一行入漸變約 3（已接受），唔可以再多
    it('should let the dropped last row reach into the fade by no more than the accepted amount', () => {
        const bottom = rowCentre(rows, DUO_LID.lyricDrop).y + lyrics.arc.other * QA_ROW_HALF_EM;
        expect(bottom).toBeGreaterThan(lyrics.plain.bottom);
        expect(bottom - lyrics.plain.bottom).toBeLessThanOrEqual(
            S849_FADE_OVERLAP + MEASURE_TOLERANCE,
        );
    });
});
