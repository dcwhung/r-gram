import { act, fireEvent, render, screen } from '@testing-library/react';
import { foldLineY } from '../../stage/foldLine';
import type { TvView } from '../../app/tvView';
import { MOTION } from '../../config/motion';
import { fitPaneStage, type StageFit } from '../../stage/fitStage';
import { hitSizeUnits } from '../../stage/geometry';
import { DUO_LID, LID_HEIGHT } from '../../stage/layouts/duoLid';
import {
    DUO_OPEN_PORTRAIT,
    DUO_OPEN_PORTRAIT_HEIGHT,
    OPEN_PORTRAIT_WIDTH_PX,
} from '../../stage/layouts/duoOpenPortrait';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { estimateTextWidth } from '../../utils/textMeasure';
import { LidTv } from './LidTv';
import { tvPicture } from './tvShapes';

const view = (overrides: Partial<TvView> = {}): TvView => ({
    phase: 'open',
    title: 'Room 1',
    accent: '#c8442b',
    glow: '#ff8a6a',
    active: 'play',
    progress: 0.25,
    timeText: '0:07',
    failed: false,
    video: document.createElement('video'),
    volume: 1,
    muted: false,
    volumeSupported: true,
    positionSec: 7,
    durationSec: 200,
    ...overrides,
});

const handlers = () => ({
    onPlay: vi.fn(),
    onPause: vi.fn(),
    onStop: vi.fn(),
    onVolume: vi.fn(),
    onToggleMute: vi.fn(),
    onSeekBy: vi.fn(),
    onSeekTo: vi.fn(),
});

/** 打開・直設計比例（612 × 876）；高身（多 100 px、上下有安全區）：摺位向下移、上下有延伸 */
const DESIGN_FIT = fitPaneStage(OPEN_PORTRAIT_WIDTH_PX, 876, DUO_OPEN_PORTRAIT_HEIGHT);
const TALL_FIT = fitPaneStage(OPEN_PORTRAIT_WIDTH_PX, 1000, DUO_OPEN_PORTRAIT_HEIGHT, {
    top: 24,
    bottom: 12,
});
const { fold } = DUO_OPEN_PORTRAIT;

const renderLidTv = (tv: TvView = view(), fit: StageFit = DESIGN_FIT) => {
    const on = handlers();
    const { container } = render(
        <StageContext.Provider value={fit}>
            <LidTv
                layout={DUO_OPEN_PORTRAIT}
                tv={tv}
                handlers={on}
                measure={estimateTextWidth}
                risen={false}
            />
        </StageContext.Provider>,
    );
    const part = (name: string) => container.querySelector<HTMLElement>(`[data-part="${name}"]`);
    return { container, part, on };
};

/** `a` 喺 DOM 次序上喺 `b` 前面（後面嘅畫喺上面） */
const before = (a: Element | null, b: Element | null) =>
    a !== null &&
    b !== null &&
    (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;

/*
 * T-167f（Duo 設計稿 打開・直 MV：openPortraitInner() 嘅機蓋 `<svg viewBox="0 0 1080 773">`、
 * LID_PANEL 側板電視 1080 × 773、splitPanel() 嘅 `stageBg() + tvFit()`、之後 lidLook()）：
 * 電視喺機蓋，貼實機蓋四角；由摺位升起、收返摺位下面（機蓋 <svg> 裁走）；唱盤唔模糊（冇薄紗）；
 * 機蓋底色即時出（蓋住機蓋原本嘅字）；摺位畫喺電視上面（S-928）
 */
describe('LidTv', () => {
    it('should draw the 1080 × 773 side TV flush with the lid corners', () => {
        const { container, part } = renderLidTv();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(container.querySelector('.tv-svg')).toHaveAttribute(
            'viewBox',
            `0 0 1080 ${LID_HEIGHT}`,
        );
        expect(part('tv-set')).toHaveAttribute('transform', 'translate(0 0)');
        expect(part('tv-side-body')).not.toBeNull();
        expect(part('tv-side-panel')).not.toBeNull();
        ['tv-antenna', 'tv-leg', 'tv-strip', 'tv-panel'].forEach((name) =>
            expect(part(name)).toBeNull(),
        );
    });

    // 機蓋貼頂：高身畫面多出嚟嘅高度喺摺位上下，電視唔跟貼底組向下移
    it('should keep the TV at the top of a tall screen', () => {
        const { part } = renderLidTv(view(), TALL_FIT);
        expect(TALL_FIT.extraUnits).toBeGreaterThan(0);
        expect(part('tv-set')).toHaveAttribute('transform', 'translate(0 0)');
        expect(part('lid-tv')?.style.getPropertyValue('--stage-extra')).toBe('0');
    });

    it('should not blur the turntable half', () => {
        const { part } = renderLidTv();
        expect(part('tv-veil')).toBeNull();
    });

    // 設計稿機蓋 <svg> 裁走機蓋以外：升起由摺位出、收埋落摺位下面
    it.each([
        ['design', DESIGN_FIT],
        ['tall', TALL_FIT],
    ])('should clip the rising TV at the fold (%s)', (_name, fit) => {
        const { part } = renderLidTv(view(), fit);
        const clip = part('tv-clip');
        expect(Number(clip?.style.getPropertyValue('--tv-clip-bottom'))).toBeCloseTo(
            foldLineY(fit, fold.y),
        );
        expect(clip?.querySelector('.tv-motion')).not.toBeNull();
    });

    // 機蓋 stageBg()：由螢幕頂（連延伸）到摺位，喺電視下面
    it('should paint the lid background from the screen top to the fold under the TV', () => {
        const { part } = renderLidTv(view(), TALL_FIT);
        const backdrop = part('lid-tv-backdrop');
        const rect = backdrop?.querySelector('rect');
        const top = 0 - TALL_FIT.bleedTop;
        expect(Number(rect?.getAttribute('y'))).toBeCloseTo(top);
        expect(Number(rect?.getAttribute('height'))).toBeCloseTo(foldLineY(TALL_FIT, fold.y) - top);
        expect(backdrop).toHaveAttribute('aria-hidden', 'true');
        expect(before(backdrop, part('tv'))).toBe(true);
    });

    // S-928：設計稿喺機蓋電視之後先畫 lidLook()
    it('should draw the fold over the TV', () => {
        const { part } = renderLidTv(view(), TALL_FIT);
        const line = part('fold-line');
        expect(Number(line?.getAttribute('y'))).toBeCloseTo(
            foldLineY(TALL_FIT, fold.y) - fold.line.width / 2,
        );
        expect(before(part('tv'), part('fold'))).toBe(true);
        expect(part('lid-tv-fold')).toHaveAttribute('aria-hidden', 'true');
    });

    // 玻璃跟機蓋高（T-167a sideTvSkin(773)）：片喺較高嘅玻璃入面上下置中
    it('should lay the video over the picture of the taller lid glass', () => {
        const { part } = renderLidTv();
        const picture = tvPicture(DUO_LID.tv);
        const style = part('tv-screen')?.style;
        expect(Number(style?.getPropertyValue('--tv-screen-y'))).toBeCloseTo(picture.y);
        expect(Number(style?.getPropertyValue('--tv-screen-h'))).toBeCloseTo(picture.h);
    });

    it('should give the TV buttons 44 pt hit areas at the open-portrait scale', () => {
        const { container } = renderLidTv();
        const ring = container.querySelector('[data-part="tv-play"] [data-focus-ring]');
        const width = Number(ring?.getAttribute('width'));
        expect(width).toBeCloseTo(hitSizeUnits(DUO_LID), 3);
        const pt = (width * OPEN_PORTRAIT_WIDTH_PX) / 1080;
        expect(pt).toBeGreaterThanOrEqual(PHONE_LAYOUT.clearance.hitPt - 1e-9);
    });

    // S-875：靜音 icon = 喇叭 + ×
    it('should show the muted speaker with a cross', () => {
        const { part } = renderLidTv(view({ muted: true }));
        expect(part('tv-volume-glyph')).toHaveAttribute('data-muted', 'true');
    });

    // 同手機一樣（U-34）：㩒電視以外 = ■（機蓋電視以外即係唱盤嗰半）
    it('should switch the TV off when the turntable half is tapped', () => {
        vi.useFakeTimers();
        try {
            const { part, on } = renderLidTv();
            act(() => vi.advanceTimersByTime(MOTION.input.tvVeilArmMs));
            const root = part('tv');
            if (!root) throw new Error('missing tv');
            fireEvent.pointerDown(root, { button: 0, pointerId: 1 });
            fireEvent.pointerUp(root, { button: 0, pointerId: 1 });
            fireEvent.click(root, { button: 0 });
            expect(on.onStop).toHaveBeenCalledTimes(1);
        } finally {
            vi.useRealTimers();
        }
    });
});
