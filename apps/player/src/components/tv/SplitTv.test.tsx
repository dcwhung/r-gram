import { render, screen } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { fitSplitStage } from '../../stage/fitSplitStage';
import { SPLIT_TV, SPLIT_TV_FRAME, SPLIT_TV_SCALE } from '../../stage/layouts/splitTv';
import { StageContext } from '../../stage/StageContext';
import { SplitTv } from './SplitTv';
import { splitTvFit } from './splitTvFit';

/** Duo 打開・橫，上下有少少延伸 */
const STAGE = fitSplitStage(876, 640, { top: 10, bottom: 8 });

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

/* T-091f：打開・橫嘅電視：手機電視（同一套元件同行為）放喺佔滿舞台高度、左右置中嘅框 */
describe('splitTvFit', () => {
    it('should scale the stage to the TV frame and keep the bleed on screen', () => {
        const fit = splitTvFit(STAGE);
        expect(fit.unit).toBeCloseTo(STAGE.unit * SPLIT_TV_SCALE);
        expect(fit.heightUnits * fit.unit).toBeCloseTo(STAGE.heightUnits * STAGE.unit);
        expect(fit.extraUnits).toBe(0);
        expect(fit.offsetX).toBeCloseTo(STAGE.offsetX + SPLIT_TV_FRAME.x * STAGE.unit);
        expect(fit.offsetY).toBe(STAGE.offsetY);
        expect(fit.bleedTop * fit.unit).toBeCloseTo(STAGE.bleedTop * STAGE.unit);
        expect(fit.bleedBottom * fit.unit).toBeCloseTo(STAGE.bleedBottom * STAGE.unit);
    });
});

describe('SplitTv', () => {
    const renderTv = () =>
        render(
            <StageContext.Provider value={STAGE}>
                <SplitTv tv={view()} handlers={handlers()} />
            </StageContext.Provider>,
        );

    it('should place the TV frame across the middle of the stage in the TV units', () => {
        const { container } = renderTv();
        const frame = container.querySelector<HTMLElement>('[data-part="tv-frame"]');
        const unit = STAGE.unit * SPLIT_TV_SCALE;
        expect(frame?.style.getPropertyValue('--u')).toBe(`${unit.toFixed(4)}px`);
        expect(frame?.style.getPropertyValue('--stage-extra')).toBe('0');
        expect(frame?.style.getPropertyValue('--tv-frame-x')).toBe(
            `${(SPLIT_TV_FRAME.x * STAGE.unit).toFixed(4)}px`,
        );
        expect(frame?.style.getPropertyValue('--tv-stage-u')).toBe(`${STAGE.unit.toFixed(4)}px`);
    });

    it('should draw the phone TV standing under its antenna', () => {
        const { container } = renderTv();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        const svg = container.querySelector('.tv-svg');
        expect(svg).toHaveAttribute('viewBox', '0 0 1080 1332');
        const set = container.querySelector('[data-part="tv-set"]');
        expect(set).toHaveAttribute('transform', `translate(${SPLIT_TV.tv.x} ${SPLIT_TV.tv.y})`);
        ['播放 MV', '暫停 MV', '關閉電視'].forEach((name) =>
            expect(screen.getByRole('button', { name })).toBeInTheDocument(),
        );
    });
});
