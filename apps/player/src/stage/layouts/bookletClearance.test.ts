import { creditRows } from '../../components/booklet/creditRows';
import { plainColumn, plainForInfo } from '../../lyrics/plainColumn';
import { dimHoleRadius, hubKindFor } from '../../components/spindle/hubKind';
import { rollItemPos, rollItems, rollTextWidth } from '../../lyrics/rollLayout';
import { rollLayoutFor, rollLook, rollRowPoint } from '../../lyrics/rollPose';
import { DESIGN_WIDTH } from '../fitStage';
import { buttonOuterRadius } from '../geometry';
import { LAYOUTS } from './index';
import { SQUARE_DESIGN_HEIGHT } from './square';
import type { LayoutId, StageLayout } from './types';

/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/** 每個字一個字級闊（最闊嘅估法） */
const perChar = (text: string, size: number) => [...text].length * size;
const FOUR_CREDITS = { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' };
interface Box {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

/** 長方形去圓邊最近嘅距離（負 = 重疊） */
const boxToCircle = (box: Box, centre: { x: number; y: number }, radius: number) => {
    const nearX = Math.min(Math.max(centre.x, box.left), box.right);
    const nearY = Math.min(Math.max(centre.y, box.top), box.bottom);
    return Math.hypot(nearX - centre.x, nearY - centre.y) - radius;
};

/** 佔位長句：2–3 段、每段 7–9 個中文字、段與段之間全形空格（唔係真歌詞） */
const PH = (count: number) => '歌詞佔位文字示範'.repeat(4).slice(0, count);
const LONG_LINES = [
    `${PH(8)}\u3000${PH(9)}`,
    `${PH(7)}\u3000${PH(8)}\u3000${PH(9)}`,
    PH(6),
    `${PH(9)}\u3000${PH(7)}`,
    `${PH(9)}\u3000${PH(9)}\u3000${PH(9)}`,
    '',
    `${PH(8)}\u3000${PH(8)}`,
];
/** 捲動位置每次行幾多格 */
const SWEEP_STEP = 0.05;

/*
 * T-072、T-082：歌書嘅淨空（Technical Spec「歌書歌詞版面」嘅測試：直身一欄嘅右邊界同頂底入幾何表，唔入唱片夾窿、
 * 唔掂三粒細掣同旋鈕刻度）。高身手機用最矮（冇多出嚟嘅高度）嘅情況，最緊。
 * 分區（T-167a）：有 `fold`（Duo 打開・直）嘅版面歌書喺機蓋（DUO_LID，lidClearance.test），唱盤嗰區冇歌書
 */
const BOOKLET_ON_STAGE = LAYOUTS.filter((layout) => !layout.fold);

/**
 * HomeView（CR-031 D227、D231；T-093e）：曲詞編監喺右下（設計稿 HV_CREDITS），唔喺歌詞上面：「喺最後一行曲詞編監下面」
 * 嗰套左上規則唔適用，改驗曲詞編監（用最長嘅名，成欄去到左邊界）唔掂歌詞、直身一欄，左上四行（D203）就弧線上面少見一行
 */
const atBottomRight = (layout: StageLayout) => Boolean(layout.booklet.credits.bottomRight);
/** 好長嘅名：縮到最細再截短，成欄去到最闊 */
const LONGEST_NAME = '名'.repeat(40);
const LONG_CREDITS = {
    composer: LONGEST_NAME,
    lyricist: LONGEST_NAME,
    arranger: LONGEST_NAME,
    producer: LONGEST_NAME,
};
/** 右下曲詞編監佔嘅長方形（字頂 = 基線 − 字級） */
const creditsBox = (layout: StageLayout): Box => {
    const rows = creditRows(LONG_CREDITS, layout, perChar);
    const { credits } = layout.booklet;
    return {
        left: Math.min(...rows.map((row) => row.x)),
        right: credits.x,
        top: (rows[0]?.y ?? 0) - ASCENT_EM * Math.max(credits.label, credits.value),
        bottom: rows.at(-1)?.y ?? 0,
    };
};
/** 停定時（整數格）框上面見到嘅最高一格 */
const topSlot = (layout: StageLayout) => {
    let k = 0;
    while (!rollRowPoint(k - 1, layout).hidden) k -= 1;
    return k;
};
const overlaps = (a: Box, b: Box) =>
    a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

/**
 * 直身一欄嘅例外（用戶 2026-12-12 接受）：HomeView 設計稿 HV_PLAIN（x 185、y 330–1040）離細掣光圈 28.5（< controlGap 40）、
 * 底去到旋鈕刻度旁邊；歌書暗層蓋住細掣同旋鈕，所以唔驗「細掣右邊留 controlGap」同「旋鈕刻度上面」，淨驗唔掂細掣光圈
 */
const PLAIN_COLUMN_EXCEPTION: readonly LayoutId[] = ['square'];
const plainException = (layout: StageLayout) => PLAIN_COLUMN_EXCEPTION.includes(layout.id);
/** 最後一行曲詞編監嘅基線（落咗一行 = D203） */
const lastCreditY = (layout: StageLayout) =>
    creditRows(FOUR_CREDITS, layout, perChar, true).at(-1)?.y ?? 0;
/** 一列歌詞唔掂曲詞編監：左上 = 喺最後一行（落咗一行）下面；右下 = 唔疊最長嘅名嗰欄 */
const clearOfCredits = (layout: StageLayout) => {
    if (atBottomRight(layout)) {
        const credits = creditsBox(layout);
        return (box: Box) => !overlaps(box, credits);
    }
    const last = lastCreditY(layout);
    return (box: Box) => box.top > last;
};

describe.each(BOOKLET_ON_STAGE.map((layout) => [layout.id, layout] as const))(
    'booklet of layout %s',
    (_id, layout) => {
        const column = plainColumn(layout, 0);
        const hubClear = layout.disc.r * layout.hub.clear;

        // 例外（用戶 2026-12-12）：細掣喺暗層下面，直身一欄淨係唔掂細掣光圈
        if (plainException(layout)) {
            it('should keep the plain column off the small button rings (accepted exception: the booklet veil covers buttons and knob)', () => {
                const buttonRight = Math.max(...layout.buttons.items.map((button) => button.x));
                expect(column.x).toBeGreaterThan(buttonRight + buttonOuterRadius(layout));
            });
        }

        // T-093e（D227）：右下曲詞編監（最長嘅名）喺舞台入面、直身一欄右邊、唱片夾窿外面（暗層個窿睇得清播／停）
        if (atBottomRight(layout)) {
            it('should keep the bottom-right credits on the stage, right of the plain column and off the hub window', () => {
                const box = creditsBox(layout);
                expect(box.right).toBeLessThan(DESIGN_WIDTH);
                expect(box.bottom).toBeLessThan(SQUARE_DESIGN_HEIGHT);
                expect(box.left).toBeGreaterThan(column.right);
                expect(boxToCircle(box, layout.disc, hubClear)).toBeGreaterThan(0);
            });

            /*
             * D231、D201、W-176：捲動中（唔止停定）最高嗰列都喺左上最低嗰行下面。冇簡介 = 設計稿 4.8 格，喺「第 nn 首」行
             * 下面；有簡介 =「第 nn 首」行移低咗一行，4.8 嘅零碎格會掂到，所以淨見整數格（aboveNote）；Favourites 單曲有簡介 =
             * 再加原本嗰隻碟（第四行）：上面再少一行（aboveLowered）
             */
            it('should keep the highest timed row below the lowest top-left line while rolling, fewer rows under more lines', () => {
                const { track, note, origin } = layout.info;
                const moved = track.y + note.pitch;
                const fourth = moved + origin.belowTrack;
                const noted = rollLayoutFor(layout, false, true);
                const lowered = rollLayoutFor(layout, true, true);
                const rowTop = (at: StageLayout, k: number) =>
                    at.disc.y + rollRowPoint(k, at).y - at.booklet.lyrics.arc.now / 2;
                const highest = (at: StageLayout) =>
                    rowTop(at, -(at.booklet.lyrics.roll.rows?.above ?? 0));
                expect(highest(layout)).toBeGreaterThan(track.y);
                expect(highest(layout)).toBeLessThan(moved);
                expect(highest(noted)).toBeGreaterThan(moved);
                expect(highest(noted)).toBeLessThan(fourth);
                expect(highest(lowered)).toBeGreaterThan(fourth);
                expect(topSlot(lowered)).toBe(topSlot(noted) + 1);
            });

            // 直身一欄（冇時間標記、暫停直排）頂跟左上資訊向下移：唔疊「第 nn 首」行（有簡介移低咗）同原本嗰隻碟
            it('should start the plain column below the lowest top-left line, intro or not', () => {
                const { track, note, origin } = layout.info;
                const topOf = (noted: boolean, lowered: boolean) =>
                    plainColumn(plainForInfo(layout, noted, lowered), 0).top;
                expect(topOf(false, false)).toBeGreaterThan(track.y);
                expect(topOf(true, false)).toBeGreaterThan(track.y + note.pitch);
                expect(topOf(true, true)).toBeGreaterThan(track.y + note.pitch + origin.belowTrack);
                expect(topOf(true, false) - topOf(false, false)).toBe(note.pitch);
            });

            /*
             * CUI-0004（W-178）：Favourites 單曲冇簡介，原本嗰隻碟喺「第 nn 首」行下面（第三行，track.y + origin.belowTrack）：
             * 弧線上面一樣少見一行（aboveLowered），直身一欄頂移低 origin.belowTrack（設計稿 330 + 49）
             */
            it('should clear the original-album line of a Favourites single without an intro', () => {
                const { track, origin } = layout.info;
                const third = track.y + origin.belowTrack;
                const originOnly = rollLayoutFor(layout, true, false);
                const highest = originOnly.booklet.lyrics.roll.rows?.above ?? 0;
                const rowTop =
                    originOnly.disc.y +
                    rollRowPoint(-highest, originOnly).y -
                    originOnly.booklet.lyrics.arc.now / 2;
                expect(rowTop).toBeGreaterThan(third);
                const plainTop = plainColumn(plainForInfo(layout, false, true), 0).top;
                expect(plainTop).toBeGreaterThan(third);
                expect(plainTop - plainColumn(layout, 0).top).toBe(origin.belowTrack);
            });

            // S-969：弧線歌詞每一列（成首歌捲動，最低嗰列去到 visibleSteps）右邊同右下曲詞編監（最長嘅名）相隔 ≥ controlGap
            it('should keep the bottom-right credits a control gap right of every arc row in their band', () => {
                const box = creditsBox(layout);
                const width = rollTextWidth(layout);
                const half = layout.booklet.lyrics.arc.now / 2;
                const steps = layout.booklet.lyrics.roll.visibleSteps;
                for (let k = -steps; k <= steps; k += SWEEP_STEP) {
                    const point = rollRowPoint(k, layout);
                    const top = layout.disc.y + point.y - half;
                    const bottom = layout.disc.y + point.y + half;
                    if (point.hidden || bottom < box.top || top > box.bottom) continue;
                    const right = layout.disc.x + point.x + width;
                    expect(box.left - right).toBeGreaterThanOrEqual(layout.clearance.controlGap);
                }
            });
        }

        it('should stop the plain column before the spindle (hub window − 20)', () => {
            expect(column.right).toBe(layout.disc.x - hubClear - layout.booklet.lyrics.hubGap);
        });

        it.skipIf(plainException(layout))(
            'should keep the plain column right of the small buttons with the control gap',
            () => {
                const buttonRight = Math.max(...layout.buttons.items.map((button) => button.x));
                expect(column.x - (buttonRight + buttonOuterRadius(layout))).toBeGreaterThanOrEqual(
                    layout.clearance.controlGap,
                );
            },
        );

        // 刻度弧跨過旋鈕正上面（185°–376.25°），所以最高嘅刻度線頂 = 旋鈕中心 − 長刻度
        it.skipIf(plainException(layout))(
            'should end the plain column above the knob scale',
            () => {
                expect(column.bottom).toBeLessThan(layout.knob.y - layout.scale.long);
            },
        );

        // 以下四條係左上曲詞編監嘅規則：右下（HomeView）嘅對應規則喺上面（atBottomRight）
        // T-159（D201）：歌書左上有簡介時「第 nn 首」行下移一行，都要喺第一行曲詞編監上面
        it.skipIf(atBottomRight(layout))(
            'should keep the moved track line above the first credit line',
            () => {
                const { track, note } = layout.info;
                const { credits } = layout.booklet;
                const firstTop = credits.y - Math.max(credits.label, credits.value);
                expect(track.y + note.pitch).toBeLessThan(firstTop);
            },
        );

        // D203（B-129）：Favourites 單曲有簡介：原本嗰隻碟行（第 nn 首行下面）喺移低咗嘅第一行曲詞編監上面
        it.skipIf(atBottomRight(layout))(
            'should keep the original-album line above the lowered first credit line',
            () => {
                const { track, note, origin } = layout.info;
                const first = creditRows(FOUR_CREDITS, layout, perChar, true)[0];
                const { label, value } = layout.booklet.credits;
                const firstTop = (first?.y ?? 0) - Math.max(label, value);
                expect(first?.y).toBe(layout.booklet.credits.y + layout.booklet.credits.pitch);
                expect(track.y + note.pitch + origin.belowTrack).toBeLessThan(firstTop);
            },
        );

        it.skipIf(atBottomRight(layout))(
            'should start the plain column below the lowered last credit line',
            () => {
                const last = creditRows(FOUR_CREDITS, layout, perChar, true).at(-1);
                expect(last).toBeDefined();
                expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
            },
        );

        it.skipIf(atBottomRight(layout))(
            'should start the plain column below the last credit line',
            () => {
                const rows = creditRows(FOUR_CREDITS, layout, perChar);
                const last = rows.at(-1);
                expect(last).toBeDefined();
                expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
            },
        );

        // T-138（CR-017 D155、A5）；D203（B-129）：曲詞編監用移低咗嗰個（最緊）。見到嘅每一列（離框 ≤ visibleSteps 格），用最大嘅樣（44 粗、成個行闊）計
        it('should keep every visible row on the stage, off the record weight, clear of the credits and above the knob', () => {
            const { disc, booklet } = layout;
            const width = rollTextWidth(layout);
            const half = booklet.lyrics.arc.now / 2;
            const weight = dimHoleRadius(layout, hubKindFor()) + booklet.lyrics.rim;
            const clear = clearOfCredits(layout);
            const steps = booklet.lyrics.roll.visibleSteps;
            for (let k = -steps; k <= steps; k += 1) {
                const point = rollRowPoint(k, layout);
                const box = {
                    left: disc.x + point.x,
                    right: disc.x + point.x + width,
                    top: disc.y + point.y - half,
                    bottom: disc.y + point.y + half,
                };
                expect(box.left).toBeGreaterThan(0);
                expect(box.right).toBeLessThan(DESIGN_WIDTH);
                expect(clear(box)).toBe(true);
                // 旋鈕刻度（圓心旋鈕、半徑 = 長刻度）同唱片壓碟（圓）都喺列嘅長方形外面
                expect(boxToCircle(box, layout.knob, layout.scale.long)).toBeGreaterThan(0);
                expect(boxToCircle(box, disc, weight)).toBeGreaterThan(0);
            }
        });

        // iPhone（T-135）：長句喺壓碟上下被橫切、框外仲有一條淡嘅重影。T-138：冇 mask、冇交替；成首歌每個位置
        // 每列（中心內外，用佢嗰刻嘅大細）都唔掂唱片壓碟（dimHoleRadius + rim）、曲詞編監、旋鈕，唔出舞台
        it('should keep every row off the record weight and on the stage across a whole song', () => {
            const { disc, booklet } = layout;
            const now = booklet.lyrics.arc.now;
            const measure = (text: string, size: number) => perChar(text, size);
            const items = rollItems(LONG_LINES, layout, measure);
            const weight = dimHoleRadius(layout, hubKindFor()) + booklet.lyrics.rim;
            const clear = clearOfCredits(layout);
            const slots = (items.at(-1)?.slot0 ?? 0) + (items.at(-1)?.rows.length ?? 0);
            expect(items.some((item) => item.rows.length >= 3)).toBe(true);
            for (let p = -1; p <= slots; p += SWEEP_STEP) {
                const q = rollItemPos(items, p);
                items.forEach((item, index) => {
                    const { scale } = rollLook(Math.abs(index - q), layout);
                    item.rows.forEach((row, at) => {
                        const point = rollRowPoint(item.slot0 + at - p, layout);
                        if (point.hidden || row === '') return;
                        const half = (now * scale) / 2;
                        const box = {
                            left: disc.x + point.x,
                            right: disc.x + point.x + measure(row, now) * scale,
                            top: disc.y + point.y - half,
                            bottom: disc.y + point.y + half,
                        };
                        expect(boxToCircle(box, disc, weight)).toBeGreaterThan(0);
                        expect(boxToCircle(box, layout.knob, layout.scale.long)).toBeGreaterThan(0);
                        expect(clear(box)).toBe(true);
                        expect(box.right).toBeLessThan(DESIGN_WIDTH);
                        expect(box.left).toBeGreaterThan(0);
                    });
                });
            }
        });
    },
);
