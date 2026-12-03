import { creditRows } from '../../components/booklet/creditRows';
import { plainColumn } from '../../lyrics/plainColumn';
import { dimHoleRadius, hubKindFor } from '../../components/spindle/hubKind';
import { rollRowSpan, rollTextWidth } from '../../lyrics/rollLayout';
import { rollRowPoint } from '../../lyrics/rollPose';
import { DESIGN_WIDTH } from '../fitStage';
import { buttonOuterRadius } from '../geometry';
import { LAYOUTS } from './index';

/** 字形喺基線上面最多伸幾多（字級嘅比例） */
const ASCENT_EM = 1;
/** 每個字一個字級闊（最闊嘅估法） */
const perChar = (text: string, size: number) => [...text].length * size;
const FOUR_CREDITS = { composer: '甲', lyricist: '乙', arranger: '丙', producer: '丁' };
/**
 * T-138 A6（R-040）建議嘅最多列數：設計稿冇上限；框嘅左邊半圓頭（半徑 = 框高一半）到 5 列仍然同歌書掣
 * 留 controlGap，6 列就撞到。呢個係建議（未入 app），由 Technical Spec「CR-017」記低
 */
const PROPOSED_MAX_ROWS = 5;

/*
 * T-072、T-082：歌書嘅淨空（Technical Spec「歌書歌詞版面」嘅測試：直身一欄嘅右邊界同頂底入幾何表，唔入唱片夾窿、
 * 唔掂三粒細掣同旋鈕刻度）。高身手機用最矮（冇多出嚟嘅高度）嘅情況，最緊
 */
describe.each(LAYOUTS.map((layout) => [layout.id, layout] as const))(
    'booklet of layout %s',
    (_id, layout) => {
        const column = plainColumn(layout, 0);
        const hubClear = layout.disc.r * layout.hub.clear;

        it('should stop the plain column before the spindle (hub window − 20)', () => {
            expect(column.right).toBe(layout.disc.x - hubClear - layout.booklet.lyrics.hubGap);
        });

        it('should keep the plain column right of the small buttons with the control gap', () => {
            const buttonRight = Math.max(...layout.buttons.items.map((button) => button.x));
            expect(column.x - (buttonRight + buttonOuterRadius(layout))).toBeGreaterThanOrEqual(
                layout.clearance.controlGap,
            );
        });

        // 刻度弧跨過旋鈕正上面（185°–376.25°），所以最高嘅刻度線頂 = 旋鈕中心 − 長刻度
        it('should end the plain column above the knob scale', () => {
            expect(column.bottom).toBeLessThan(layout.knob.y - layout.scale.long);
        });

        it('should start the plain column below the last credit line', () => {
            const rows = creditRows(FOUR_CREDITS, layout, perChar);
            const last = rows.at(-1);
            expect(last).toBeDefined();
            expect(column.top - ASCENT_EM * column.size).toBeGreaterThan(last?.y ?? 0);
        });

        // T-138（CR-017 D155、A5）：見到嘅每一列（離框 ≤ visibleSteps 格），用最大嘅樣（44 粗、成個行闊）計
        it('should keep every visible row on the stage, off the record weight, below the credits and above the knob', () => {
            const { disc, booklet } = layout;
            const width = rollTextWidth(layout);
            const half = booklet.lyrics.arc.now / 2;
            const weight = dimHoleRadius(layout, hubKindFor()) + booklet.lyrics.rim;
            const lastCredit = creditRows(FOUR_CREDITS, layout, perChar).at(-1)?.y ?? 0;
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
                expect(box.top).toBeGreaterThan(lastCredit);
                expect(box.bottom).toBeLessThan(layout.knob.y - layout.scale.long);
                // 列嘅長方形同唱片壓碟（圓）最近嘅一點喺圓外面
                const nearX = Math.min(Math.max(disc.x, box.left), box.right);
                const nearY = Math.min(Math.max(disc.y, box.top), box.bottom);
                expect(Math.hypot(nearX - disc.x, nearY - disc.y)).toBeGreaterThan(weight);
            }
        });

        // A6：框（左邊半圓頭，圓心喺弧線左邊 frame.gap 之外）到 PROPOSED_MAX_ROWS 列都唔撞三粒細掣、曲詞編監、旋鈕
        const frameHalf = (rows: number) =>
            ((rows - 1) * rollRowSpan(layout) + layout.booklet.frame.height) / 2;
        const buttonGap = (rows: number) => {
            const cap = {
                x: layout.disc.x - layout.arc.r - layout.booklet.frame.gap,
                y: layout.disc.y,
            };
            const nearest = Math.min(
                ...layout.buttons.items.map((button) =>
                    Math.hypot(button.x - cap.x, button.y - cap.y),
                ),
            );
            return nearest - frameHalf(rows) - buttonOuterRadius(layout);
        };

        it('should keep the frame of the longest proposed line clear of the controls', () => {
            const half = frameHalf(PROPOSED_MAX_ROWS);
            const lastCredit = creditRows(FOUR_CREDITS, layout, perChar).at(-1)?.y ?? 0;
            expect(layout.disc.y - half).toBeGreaterThan(lastCredit);
            expect(layout.disc.y + half).toBeLessThan(layout.knob.y - layout.knob.r);
            expect(buttonGap(PROPOSED_MAX_ROWS)).toBeGreaterThanOrEqual(
                layout.clearance.controlGap,
            );
            expect((PROPOSED_MAX_ROWS - 1) / 2).toBeLessThanOrEqual(
                layout.booklet.lyrics.roll.visibleSteps,
            );
        });

        it('should show why the proposal stops there: one more row reaches the booklet button', () => {
            expect(buttonGap(PROPOSED_MAX_ROWS + 1)).toBeLessThan(layout.clearance.controlGap);
        });
    },
);
