import { render } from '@testing-library/react';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { fitPaneStage, type StageFit } from '../stage/fitStage';
import { DUO_OPEN_PORTRAIT, DUO_OPEN_PORTRAIT_HEIGHT } from '../stage/layouts/duoOpenPortrait';
import { StageContext } from '../stage/StageContext';
import { estimateTextWidth } from '../utils/textMeasure';
import { homeView } from './homeView';
import { OpenPortraitScene } from './OpenPortraitScene';
import { INITIAL_STAGE, type StageState } from './stageReducer';
import type { UpdateAction } from './TopGroup';

const handlers = {
    onSpindle: vi.fn(),
    onBooklet: vi.fn(),
    onMv: vi.fn(),
    onMode: vi.fn(),
    onCloseList: vi.fn(),
    onTurnStart: vi.fn(),
    onTurn: vi.fn(),
    onTurnEnd: vi.fn(),
    onTurnCancel: vi.fn(),
    onFavourites: vi.fn(),
    onReturnToLoaded: vi.fn(),
    onFavourite: vi.fn(),
    onOpenList: vi.fn(),
    onFocusListTrack: vi.fn(),
    onPlayListTrack: vi.fn(),
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};
const PAUSED: PlaybackState = { ...PLAYING, status: 'paused' };

/** 打開・直（612 × 876，設計比例）：一單位 = 一 SVG 單位、冇多出嚟嘅高度 */
const DESIGN_FIT = fitPaneStage(612, 876, DUO_OPEN_PORTRAIT_HEIGHT);
const layout = DUO_OPEN_PORTRAIT;

interface SceneOptions {
    playback?: PlaybackState;
    fit?: StageFit;
    update?: UpdateAction | null;
}

const renderScene = (stage: Partial<StageState> = {}, options: SceneOptions = {}) => {
    const { playback = IDLE_PLAYBACK, fit = DESIGN_FIT, update = null } = options;
    const view = homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );
    const { container } = render(
        <StageContext.Provider value={fit}>
            <OpenPortraitScene
                view={view}
                handlers={handlers}
                measure={estimateTextWidth}
                update={update}
            />
        </StageContext.Provider>,
    );
    const top = container.querySelector('[data-anchor="top"]') as SVGGElement;
    const bottom = container.querySelector('[data-anchor="bottom"]') as SVGGElement;
    const part = (name: string, within: ParentNode = container) =>
        within.querySelector<SVGElement>(`[data-part="${name}"]`);
    return { container, top, bottom, part };
};

/* ---------- 量 render 出嚟嘅位置（jsdom 冇 getBBox：自己沿 transform 計） ---------- */

type Matrix = readonly [number, number, number, number, number, number];
const IDENTITY: Matrix = [1, 0, 0, 1, 0, 0];
const DEG = Math.PI / 180;

const multiply = (m: Matrix, n: Matrix): Matrix => [
    m[0] * n[0] + m[2] * n[1],
    m[1] * n[0] + m[3] * n[1],
    m[0] * n[2] + m[2] * n[3],
    m[1] * n[2] + m[3] * n[3],
    m[0] * n[4] + m[2] * n[5] + m[4],
    m[1] * n[4] + m[3] * n[5] + m[5],
];

/** 一個 transform function（SVG 屬性或者 CSS：translate、rotate、scale） */
const step = (name: string, args: readonly number[]): Matrix => {
    const [a = 0, b] = args;
    if (name === 'translate') return [1, 0, 0, 1, a, b ?? 0];
    if (name === 'scale') return [a, 0, 0, b ?? a, 0, 0];
    if (name === 'rotate') {
        const [cos, sin] = [Math.cos(a * DEG), Math.sin(a * DEG)];
        return [cos, sin, -sin, cos, 0, 0];
    }
    throw new Error(`unexpected transform ${name}`);
};

const parse = (text: string | null | undefined): Matrix =>
    [...(text ?? '').matchAll(/(\w+)\(([^)]*)\)/g)].reduce<Matrix>(
        (matrix, [, name = '', args = '']) =>
            multiply(
                matrix,
                step(
                    name,
                    args
                        .split(/[\s,]+/)
                        .filter(Boolean)
                        .map(parseFloat),
                ),
            ),
        IDENTITY,
    );

/** 元件自己嘅座標 → 舞台座標（由舞台 SVG 一路乘到元件，CSS transform 蓋過屬性） */
const toStage = (element: Element): Matrix => {
    const chain: Element[] = [];
    for (let node: Element | null = element; node && node.tagName !== 'svg';) {
        chain.unshift(node);
        node = node.parentElement;
    }
    return chain.reduce<Matrix>((matrix, node) => {
        const css = node instanceof SVGElement ? node.style.transform : '';
        return multiply(matrix, parse(css || node.getAttribute('transform')));
    }, IDENTITY);
};

const apply = (m: Matrix, x: number, y: number) => ({
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
});

/** 一個 rect 四角最高嗰點（舞台 y） */
const rectTop = (rect: Element) => {
    const m = toStage(rect);
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((key) =>
        Number(rect.getAttribute(key)),
    ) as [number, number, number, number];
    return Math.min(
        ...[
            [x, y],
            [x + w, y],
            [x, y + h],
            [x + w, y + h],
        ].map(([px = 0, py = 0]) => apply(m, px, py).y),
    );
};

/* ---------- 畫布同摺位 ---------- */

/*
 * T-167b（CR-030 D220；設計稿 _mockups_/iphone-duo/src/template.html 嘅 openPortraitInner()、lidLook()）：
 * 一塊 1080 × 1546 畫布；貼頂組 = 機蓋、貼底組 = 唱盤；摺位一條幼線 + 陰影，喺所有嘢上面、唔接觸控
 */
describe('OpenPortraitScene canvas', () => {
    it('should draw one stage canvas of 1080 × 1546 units', () => {
        const { container } = renderScene();
        const svgs = container.querySelectorAll('svg.stage-svg');
        expect(svgs).toHaveLength(1);
        expect(svgs[0]).toHaveAttribute('viewBox', '0 0 1080 1546');
    });

    // lidLook()：rect y = FOLD_Y − 1、高 2、#000 0.14；rect y = FOLD_Y、高 28、漸變 0.10 → 0
    it('should draw the fold as one thin line and a shade below it', () => {
        const { part } = renderScene();
        const fold = part('fold');
        expect(fold).toHaveAttribute('aria-hidden', 'true');
        expect(fold).toHaveAttribute('pointer-events', 'none');
        const line = part('fold-line');
        expect(line).toHaveAttribute('y', '772');
        expect(line).toHaveAttribute('height', '2');
        expect(line).toHaveAttribute('width', '1080');
        expect(line).toHaveAttribute('opacity', '0.14');
        const shade = part('fold-shade');
        expect(shade).toHaveAttribute('y', '773');
        expect(shade).toHaveAttribute('height', '28');
        const stops = [...(fold?.querySelectorAll('stop') ?? [])];
        expect(stops.map((stop) => stop.getAttribute('stop-opacity'))).toEqual(['0.1', '0']);
    });

    // 設計稿 foldLine()：粉紅虛線係設計稿自己嘅輔助線，app 唔畫
    it('should leave out the dashed guide of the mockup', () => {
        const { part } = renderScene();
        expect(part('fold')?.querySelector('[stroke-dasharray]')).toBeNull();
    });

    it('should paint the fold above the lid and the turntable', () => {
        const { container } = renderScene();
        const svg = container.querySelector('svg.stage-svg') as SVGSVGElement;
        expect(svg.lastElementChild).toHaveAttribute('data-part', 'fold');
    });

    // 開放問題 v1.37 ④（PM 建議）：多出嚟嘅高度平均分落摺位上下；唱盤貼底
    it('should keep the fold centred on a taller screen while the turntable sits at the bottom', () => {
        const fit = fitPaneStage(612, 976, DUO_OPEN_PORTRAIT_HEIGHT);
        const { bottom, part } = renderScene({}, { fit });
        const extra = fit.extraUnits;
        expect(extra).toBeGreaterThan(0);
        expect(bottom).toHaveAttribute('transform', `translate(0 ${extra})`);
        expect(Number(part('fold-line')?.getAttribute('y'))).toBeCloseTo(772 + extra / 2, 1);
    });
});

/* ---------- 唱盤（貼底組） ---------- */

describe('OpenPortraitScene turntable', () => {
    it('should centre the disc at (630, 1164)', () => {
        const { bottom, part } = renderScene();
        expect(part('pin-steel', bottom)).toHaveAttribute('cx', '630');
        expect(part('pin-steel', bottom)).toHaveAttribute('cy', '1164');
    });

    // 設計稿 bigArm()：translate(970 904) rotate(39.2) scale(−1 1)；唱臂形狀 × ARM_SCALE 0.504
    it('should mirror the tonearm with the J head to the left, turned 39.2° and scaled 0.504', () => {
        const { bottom, part } = renderScene();
        expect(part('arm-side', bottom)).toHaveAttribute('data-side', 'left');
        expect(part('arm-side', bottom)).toHaveAttribute(
            'transform',
            'translate(970 904) rotate(39.2) scale(-0.504 0.504)',
        );
    });

    it('should park the arm at 131.5° and lower it at 99.2° when playing', () => {
        expect(renderScene().part('arm')?.style.transform).toBe(
            'translate(0px, 0px) rotate(131.5deg)',
        );
        const playing = renderScene({ selectedTrackId: 'apollo-18-01' }, { playback: PLAYING });
        expect(playing.part('arm')?.style.transform).toBe('translate(0px, 0px) rotate(99.2deg)');
    });

    it('should put the knob at the bottom left, at (215, 1360)', () => {
        const { bottom, part } = renderScene();
        expect(part('knob-hit', bottom)).toHaveAttribute('cx', '215');
        expect(part('knob-hit', bottom)).toHaveAttribute('cy', '1360');
    });

    it('should stack the three small buttons on the left at 905, 1035 and 1165', () => {
        const { container } = renderScene();
        const hits = [
            ...container.querySelectorAll('[data-part="small-buttons"] [data-part="hit"]'),
        ];
        expect(hits.map((hit) => hit.getAttribute('cx'))).toEqual(['112', '112', '112']);
        expect(hits.map((hit) => hit.getAttribute('cy'))).toEqual(['905', '1035', '1165']);
    });

    // 貼頂組入面嘅細掣跟唱盤貼底（同手機一樣加返多出嚟嘅高度）
    it('should move the small buttons down with the turntable on a taller screen', () => {
        const fit = fitPaneStage(612, 976, DUO_OPEN_PORTRAIT_HEIGHT);
        const { container } = renderScene({}, { fit });
        const hit = container.querySelector('[data-icon="info"] [data-part="hit"]') as Element;
        expect(apply(toStage(hit), 0, Number(hit.getAttribute('cy'))).y).toBeCloseTo(
            905 + fit.extraUnits,
            1,
        );
    });

    it('should screw all four corners', () => {
        const { container } = renderScene();
        const screws = [...container.querySelectorAll('[data-part="screw"] > circle:first-child')];
        // 歌單欄嘅淺色層上面再畫一次左下、右下兩粒（同手機一樣，唔好俾層遮淡），所以去重
        const points = screws.map(
            (circle) => `${circle.getAttribute('cx')},${circle.getAttribute('cy')}`,
        );
        expect([...new Set(points)].sort()).toEqual(['1018,1484', '1018,62', '62,1484', '62,62']);
    });

    // 設計稿 ORBIT：碟疊弧線圓心喺碟正下面，前後嘅碟喺兩邊、唔會過摺位
    it('should keep every shown disc of the open stack below the fold', () => {
        const { container } = renderScene({ scene: 'discChange' }, { playback: PLAYING });
        const shown = [
            ...container.querySelectorAll<SVGGElement>('[data-part="stack-disc"]'),
        ].filter((disc) => Number(disc.style.opacity || 1) > 0);
        expect(shown.length).toBeGreaterThan(1);
        shown.forEach((disc) => {
            const m = toStage(disc);
            const scale = Math.hypot(m[0], m[1]);
            expect(apply(m, 0, 0).y - layout.disc.r * scale).toBeGreaterThan(layout.fold.y);
        });
    });

    /*
     * T-167a review S-925：設計稿「底座頂離摺位 60」量嘅係配重頂（設計稿 tonearm() 配重 x = −base × 1.62），
     * 唔係底座圓。連配重量 render 出嚟嘅唱臂：泊位、播放、升針同轉緊（泊位 ↔ 播放之間每一度）都要喺摺位下面
     */
    describe('S-925 tonearm below the fold', () => {
        /** S-926：配重頂實測最高 820.8（摺位 773 下面約 48）；鎖住最少 45，唔好再貼近摺位 */
        const COUNTERWEIGHT_CLEARANCE = 45;
        const lowest = layout.fold.y + COUNTERWEIGHT_CLEARANCE;
        const armTop = (container: HTMLElement) => {
            const body = container.querySelector('[data-part="arm-body"]') as Element;
            const rects = [...body.querySelectorAll('rect')];
            const base = container.querySelector('[data-part="arm-base"] circle:last-of-type');
            const m = toStage(base as Element);
            const centre = apply(
                m,
                Number(base?.getAttribute('cx')),
                Number(base?.getAttribute('cy')),
            );
            const baseTop = centre.y - Number(base?.getAttribute('r')) * Math.hypot(m[0], m[1]);
            return Math.min(baseTop, ...rects.map(rectTop));
        };

        it.each<[string, Partial<StageState>, PlaybackState]>([
            ['parked', {}, IDLE_PLAYBACK],
            ['playing', { selectedTrackId: 'apollo-18-01' }, PLAYING],
            ['lifted while paused', { selectedTrackId: 'apollo-18-01' }, PAUSED],
        ])('should keep the counterweight below the fold when %s', (_name, stage, playback) => {
            const { container } = renderScene(stage, { playback });
            expect(armTop(container)).toBeGreaterThan(lowest);
        });

        it('should keep the counterweight below the fold all the way between park and play', () => {
            const { container, part } = renderScene();
            const arm = part('arm') as SVGGElement;
            const { playDeg, parkDeg } = layout.arm;
            for (let deg = playDeg; deg <= parkDeg; deg += 0.5) {
                arm.style.transform = `translate(0px, 0px) rotate(${deg}deg)`;
                expect(armTop(container)).toBeGreaterThan(lowest);
            }
        });
    });
});

/* ---------- 機蓋（貼頂組） ---------- */

describe('OpenPortraitScene lid', () => {
    it('should write the album title, the year and the version in the lid', () => {
        const { top, part } = renderScene();
        expect(part('album-title', top)).toHaveTextContent('APOLLO-18');
        expect(part('album-rule', top)).not.toBeNull();
        expect(part('version', top)).toHaveTextContent(/^v\d/);
        expect(Number(part('album-title', top)?.getAttribute('y'))).toBeLessThan(layout.fold.y);
    });

    it('should turn the version into the update button when an update waits', () => {
        const onApply = vi.fn();
        const { top, part } = renderScene({}, { update: { onApply } });
        expect(part('version', top)).toBeNull();
        expect(part('update-button', top)).not.toBeNull();
    });

    it('should show the mini turntable centred at (908, 278) in the lid while holding another disc', () => {
        const { top, part } = renderScene({ viewAlbumId: 'room' }, { playback: PLAYING });
        const mini = part('mini-machine', top) as SVGGElement;
        const centre = apply(toStage(mini), layout.disc.x, layout.disc.y);
        expect(centre.x).toBeCloseTo(layout.miniTurntable.x, 0);
        expect(centre.y).toBeCloseTo(layout.miniTurntable.y, 0);
        expect(part('mini-machine', renderScene().top)).toBeNull();
    });

    it('should keep the lid at the top of a taller screen', () => {
        const fit = fitPaneStage(612, 976, DUO_OPEN_PORTRAIT_HEIGHT);
        const { top } = renderScene({}, { fit });
        expect(top.getAttribute('transform')).toBeNull();
    });
});
