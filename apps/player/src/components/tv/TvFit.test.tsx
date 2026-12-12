import { render } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { fitPaneStage, fitStage } from '../../stage/fitStage';
import { hitSizeUnits } from '../../stage/geometry';
import { PHONE_LAYOUT, type StageLayout } from '../../stage/layouts';
import { DUO_PANE, DUO_PANE_HEIGHT, PANE_WIDTH_PX } from '../../stage/layouts/duoPane';
import { StageContext } from '../../stage/StageContext';
import { tvPicture } from './tvShapes';
import { Tv } from './Tv';

/** 44pt 感應範圍（Functional Spec CR-002） */
const HIT_PT = 44;

const view = (): TvView => ({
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

/** Duo 闔上・直（426 × 612 = 冇多出嚟；466 × 678 = 多出少少）同手機嘅舞台 */
const CLOSED = fitPaneStage(426, 612, DUO_PANE_HEIGHT);
const CLOSED_TALL = fitPaneStage(466, 678, DUO_PANE_HEIGHT);
const PHONE = fitStage(393, 852);

const renderTv = (layout: StageLayout, fit = CLOSED) => {
    const { container } = render(
        <StageContext.Provider value={fit}>
            <Tv layout={layout} tv={view()} handlers={handlers()} />
        </StageContext.Provider>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const screenVar = (name: string) =>
        Number(
            container
                .querySelector<HTMLElement>('[data-part="tv-screen"]')
                ?.style.getPropertyValue(`--tv-screen-${name}`),
        );
    return { container, part, screenVar };
};

const { tv, tvFit } = DUO_PANE;
const scale = tvFit?.scale ?? 1;
const fitX = (tvFit?.x ?? 0) + tv.x * scale;
const fitY = tvFit?.y ?? 0;

/*
 * T-166c：闔上・直嘅電視照設計稿 tvFit()：喺 (tv.x, 0) 畫，再 translate(TV_FIT) scale(TV_SCALE)；
 * 貼底（高身跟 extraUnits 落）；▶ ❚❚ ■ 同旋鈕嘅感應範圍喺舞台上保持 44pt（唔跟電視縮細）
 */
describe('Tv fitted on the Duo closed pane', () => {
    it('should draw the whole set scaled into the closed pane fit', () => {
        const { part } = renderTv(DUO_PANE);
        expect(part('tv-set')).toHaveAttribute(
            'transform',
            `translate(${fitX} ${fitY}) scale(${scale})`,
        );
    });

    it('should move the set down with the extra height of a taller closed Duo', () => {
        const { part } = renderTv(DUO_PANE, CLOSED_TALL);
        expect(part('tv-set')).toHaveAttribute(
            'transform',
            `translate(${fitX} ${fitY + CLOSED_TALL.extraUnits}) scale(${scale})`,
        );
    });

    it('should keep the play, pause and stop touch targets at 44pt on the stage', () => {
        const { container } = renderTv(DUO_PANE);
        const rects = container.querySelectorAll('.tv-button [data-focus-ring]');
        expect(rects).toHaveLength(3);
        const ptPerUnit = PANE_WIDTH_PX / 1080;
        rects.forEach((rect) => {
            const onStage = Number(rect.getAttribute('width')) * scale;
            expect(onStage).toBeCloseTo(hitSizeUnits(DUO_PANE));
            expect(onStage * ptPerUnit).toBeGreaterThanOrEqual(HIT_PT - 1e-9);
        });
        const [first, second] = tv.buttons.xs;
        expect(Number(rects[0]?.getAttribute('width'))).toBeLessThanOrEqual(
            (second ?? 0) - (first ?? 0),
        );
    });

    it('should keep the knob touch circles at least 44pt on the stage', () => {
        const { part } = renderTv(DUO_PANE);
        const radius = Number(part('tv-volume-hit')?.getAttribute('r'));
        expect(radius * 2 * scale).toBeGreaterThanOrEqual(hitSizeUnits(DUO_PANE) - 1e-9);
    });

    it('should place the video picture inside the fitted glass', () => {
        const { screenVar } = renderTv(DUO_PANE);
        const picture = tvPicture(tv);
        expect(screenVar('x')).toBeCloseTo(fitX + picture.x * scale);
        expect(screenVar('y')).toBeCloseTo(fitY + picture.y * scale);
        expect(screenVar('w')).toBeCloseTo(picture.w * scale);
        expect(screenVar('h')).toBeCloseTo(picture.h * scale);
    });

    it('should keep the phone set where it was, unscaled', () => {
        const { part, screenVar } = renderTv(PHONE_LAYOUT, PHONE);
        const phone = PHONE_LAYOUT.tv;
        expect(part('tv-set')).toHaveAttribute(
            'transform',
            `translate(${phone.x} ${phone.y + PHONE.extraUnits})`,
        );
        const picture = tvPicture(phone);
        expect(screenVar('x')).toBe(phone.x + picture.x);
        expect(screenVar('y')).toBe(phone.y + picture.y);
        expect(screenVar('w')).toBe(picture.w);
    });
});
