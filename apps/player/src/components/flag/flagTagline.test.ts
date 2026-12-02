import { t } from '../../i18n/t';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { flagSceneFor } from './flagScene';
import { paintTagline, spreadOffsets, taglineBox } from './flagTagline';
import { TAGLINE_FONT, TAGLINE_GREY } from './taglineStyle';

interface Call {
    name: string;
    args: unknown[];
}

/** 假嘅 2D context：每個字闊 = 字級（中文字全形），記低 fillText 同設過嘅屬性 */
const fakeContext = (advance = (size: number) => size) => {
    const calls: Call[] = [];
    const state: Record<string, unknown> = {};
    const sizeOf = () => Number(/(\d+(?:\.\d+)?)px/.exec(String(state.font))?.[1] ?? 0);
    const ctx = new Proxy(state, {
        get: (target, name: string) => {
            if (name === 'measureText') return () => ({ width: advance(sizeOf()) });
            if (name in target) return target[name];
            return (...args: unknown[]) => calls.push({ name, args });
        },
        set: (target, name: string, value) => {
            target[name] = value;
            return true;
        },
    }) as unknown as CanvasRenderingContext2D;
    return { ctx, calls, state };
};

const scene = flagSceneFor(PHONE_LAYOUT.preload, 0);
const { tagline, logo } = scene;
/** logo-full.png 640 × 525 放到 560 闊 */
const LOGO_HEIGHT = (logo.width * 525) / 640;
const WORD_WIDTH = logo.width * (tagline.wordmark.to - tagline.wordmark.from);

/* Functional Spec D133；Technical Spec「CR-012 → Preload 副題」；設計稿第 21 版 preloadCard() */
describe('flagTagline', () => {
    it('should read the band tagline in written Chinese from the language file', () => {
        expect(t('preload.tagline')).toBe('來自香港的樂隊');
        expect(tagline.text).toBe(t('preload.tagline'));
    });

    // 設計稿：x = logo 左邊 + logo 闊 × LOGO_WORDMARK.from；基線 = logo 中心 + logo 高 ÷ 2 + taglineGap
    it('should line the tagline up under the RubberBand wordmark of the logo', () => {
        const box = taglineBox(scene, LOGO_HEIGHT);
        expect(box.left).toBeCloseTo(logo.x - logo.width / 2 + logo.width * (4 / 640), 6);
        expect(box.width).toBeCloseTo((logo.width * 631) / 640, 6);
        expect(box.baseline).toBeCloseTo(logo.y + LOGO_HEIGHT / 2 + 58, 6);
    });

    // 設計稿 textLength + lengthAdjust="spacing"：字距 ≈ (字樣闊 − 7 × 字級) ÷ 6
    it('should spread the characters so that the first starts at 0 and the last ends at the width', () => {
        const offsets = spreadOffsets([28, 28, 28], 100);
        expect(offsets).toEqual([0, 36, 72]);
        expect((offsets.at(-1) ?? 0) + 28).toBe(100);
    });

    it('should keep a lone character at the start', () => {
        expect(spreadOffsets([28], 100)).toEqual([0]);
        expect(spreadOffsets([], 100)).toEqual([]);
    });

    it('should draw each character in the small grey CJK type, spanning the wordmark width', () => {
        const { ctx, calls, state } = fakeContext();
        paintTagline(ctx, scene, LOGO_HEIGHT);
        expect(state.font).toBe(`400 ${tagline.size}px ${TAGLINE_FONT}`);
        expect(state.fillStyle).toBe(TAGLINE_GREY);
        expect(state.textAlign).toBe('left');
        expect(state.textBaseline).toBe('alphabetic');
        const box = taglineBox(scene, LOGO_HEIGHT);
        const drawn = calls.filter((call) => call.name === 'fillText');
        expect(drawn.map((call) => call.args[0])).toEqual(Array.from(t('preload.tagline')));
        expect(drawn.every((call) => call.args[2] === box.baseline)).toBe(true);
        const firstX = drawn[0]?.args[1] as number;
        const lastX = drawn.at(-1)?.args[1] as number;
        expect(firstX).toBeCloseTo(box.left, 6);
        // 總闊度（第一個字左邊 → 最後一個字右邊）= 字樣闊（驗收 A1：容許 2 %）
        expect(lastX + tagline.size - firstX).toBeCloseTo(WORD_WIDTH, 6);
    });

    // 字體量出嚟嘅闊度唔同（例如後備字體）：字距跟住變，總闊度不變
    it('should keep the total width whatever the font measures', () => {
        const narrow = (size: number) => size * 0.9;
        const { ctx, calls } = fakeContext(narrow);
        paintTagline(ctx, scene, LOGO_HEIGHT);
        const xs = calls.filter((call) => call.name === 'fillText').map((call) => call.args[1]);
        const span = (xs.at(-1) as number) + narrow(tagline.size) - (xs[0] as number);
        expect(span).toBeCloseTo(WORD_WIDTH, 6);
    });
});
