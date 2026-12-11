import { render, screen } from '@testing-library/react';
import type { TvView } from '../../app/tvView';
import { fitSplitStage } from '../../stage/fitSplitStage';
import { hitSizeUnits } from '../../stage/geometry';
import { SIDE_TV_SKIN } from '../../stage/layouts/skin/tvSide';
import { SPLIT_TV } from '../../stage/layouts/splitTv';
import { StageContext } from '../../stage/StageContext';
import { ratio } from '../svgNumber';
import { SplitTv } from './SplitTv';
import { tvPicture } from './tvShapes';

/** 設計稿 tvK()：1080 ÷ 366.2 */
const K = 1080 / 366.2;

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

const renderTv = (tv: TvView = view(), risen = false) => {
    const { container } = render(
        <StageContext.Provider value={fitSplitStage(876, 612)}>
            <SplitTv tv={tv} handlers={handlers()} risen={risen} />
        </StageContext.Provider>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    return { container, part };
};

/*
 * T-091f（W-150 用戶揀 B）：Duo 打開・橫嘅側板電視（設計稿 SPLIT_TV、realistic.js tvSetRealSide）：
 * 同手機電視一樣嘅行為（Tv），零件換成側板款：冇天線、腳、機身下面嗰條；控件喺右邊直板；MV 資訊喺片下面嘅黑邊
 */
describe('SplitTv', () => {
    it('should draw a 1080 × 755 side TV across the whole split stage', () => {
        const { container, part } = renderTv();
        expect(screen.getByRole('group', { name: 'MV 電視' })).toBeInTheDocument();
        expect(container.querySelector('.tv-svg')).toHaveAttribute('viewBox', '0 0 1080 755');
        expect(part('tv-set')).toHaveAttribute('transform', 'translate(0 0)');
        expect(part('tv-side-body')).not.toBeNull();
        expect(part('tv-side-panel')).not.toBeNull();
        ['tv-shell-skin', 'tv-antenna', 'tv-leg', 'tv-strip', 'tv-panel'].forEach((name) =>
            expect(part(name)).toBeNull(),
        );
    });

    it('should keep the phone TV controls with 44 pt hit areas for the 876 px stage', () => {
        const { container } = renderTv();
        ['播放 MV', '暫停 MV', '關閉電視'].forEach((name) =>
            expect(screen.getByRole('button', { name })).toBeInTheDocument(),
        );
        expect(screen.getAllByRole('slider')).toHaveLength(2);
        const ring = container.querySelector('[data-part="tv-play"] [data-focus-ring]');
        expect(Number(ring?.getAttribute('width'))).toBeCloseTo(hitSizeUnits(SPLIT_TV), 3);
    });

    // SIDE_TV_LAYOUT.knobs：icon 喺旋鈕右邊（iconDx 23、縮 0.85），唔係手機嘅下面
    it('should put the knob icons to the right of the knobs and show mute', () => {
        const { part } = renderTv(view({ muted: true }));
        const glyph = part('tv-volume-glyph');
        const x = ratio((268 + 31.8 + SIDE_TV_SKIN.knobIcon.dx) * K);
        expect(glyph?.getAttribute('transform')).toMatch(new RegExp(`^translate\\(${x} `));
        expect(glyph).toHaveAttribute('data-muted', 'true');
        expect(part('tv-seek-glyph')).not.toBeNull();
    });

    // tvScreenInfo：指示燈 + MV + 時間、歌名、進度線，喺片下面嘅黑邊，跟開機熄機
    it('should show the MV info in the black band under the picture', () => {
        const { part } = renderTv();
        const info = part('tv-screen-info');
        expect(info).toHaveTextContent('MV');
        expect(part('tv-screen-title')).toHaveTextContent('Room 1');
        expect(part('tv-screen-time')).toHaveTextContent('0:07');
        expect(part('tv-screen-led')).toHaveAttribute('fill', '#ff8a6a');
        expect(part('tv-screen-progress')).toHaveAttribute('fill', '#c8442b');
    });

    it('should lay the video over the picture inside the glass', () => {
        const { part } = renderTv();
        const picture = tvPicture(SPLIT_TV.tv);
        const style = (part('tv-screen') as HTMLElement).style;
        expect(Number(style.getPropertyValue('--tv-screen-x'))).toBeCloseTo(picture.x);
        expect(Number(style.getPropertyValue('--tv-screen-w'))).toBeCloseTo(picture.w);
    });

    // S-866：轉機時電視已經開住 = 一出就係升完嘅樣（唔再由下面升起）
    it('should start risen when it is put back up after a rotation', () => {
        renderTv(view(), true);
        expect(screen.getByRole('group', { name: 'MV 電視' })).toHaveClass('tv--risen');
    });
});
