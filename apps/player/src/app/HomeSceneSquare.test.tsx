import type { CatalogDocument } from '@r-gram/catalog';
import { render, screen } from '@testing-library/react';
import { makeAlbum, makeDocument, sampleDocument } from '../catalog/testing/catalogFixtures';
import { SONG_WEIGHT } from '../components/info-block/songFit';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { armScreenDeg, hitSizeUnits } from '../stage/geometry';
import { SQUARE } from '../stage/layouts/square';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

/*
 * T-093c（CR-031 D225、D226）：HomeView 主頁 = HomeScene layout={SQUARE}（未接入 App，T-093g 接）。
 * 逐格對設計稿 _mockups_/home-view/src/template.html：期望值由設計稿常數同公式計（S-906），唔抄 app 結果。
 */
const MOCKUP = {
    /** HV_ARM：軸心、轉、縮放；泊位喺畫面上「垂直向下」（92.3 + turnDeg 嘅註，即畫面 87.7°） */
    arm: { x: 980, y: 330, scale: 0.6, turnDeg: 39.2, park: 131.5, play: 99.2 },
    /** 泊位離垂直最多幾度（設計稿 HV_ARM 註：泊位 92.3° 喺唱臂入面，換到畫面約 87.7°） */
    parkTolerance: 3,
    knob: { x: 140, y: 950 },
    scaleArc: { from: 245, to: 380 },
    disc: { x: 575, y: 640 },
    orbitR: 500,
    screwInset: 40,
    size: 1080,
    /** HV_INFO_DY；碟名 y 192、歌名 y 318、版本號 y 118（手機，未上移） */
    infoDy: -72,
    albumY: 192,
    songY: 318,
    versionY: 118,
    versionRight: 1008,
    updatePillRight: 1016,
    /** SONG_FIT.x、secondRight（HomeView 冇改）、HV_SONG_TWO_LINES、HV_TYPE_PITCH.song */
    songX: 128,
    secondRight: 470,
    liftPerSize: 22 / 32,
    metaGapPerSize: 50 / 32,
    songPitchPerSize: 38 / 32,
    notePitchPerSize: 38 / 24,
    mini: { x: 900, y: 250, r: 100 },
    panel: { x: 200, right: 500, barGap: 22, rowPad: 20 },
} as const;

/** HV_TYPE「建議」一欄 */
const FAR = { song: 52, songMin: 40, meta: 30, note: 30, version: 28, sub: 34 } as const;

const shift = (y: number) => y + MOCKUP.infoDy;
const LONG_TITLE = '歌名好長好長嘅示範一行點都放唔落 (Live 2021)';
const NOTE = '電影《逆流大叔》主題曲';

const handlers = new Proxy({}, { get: () => vi.fn() }) as Parameters<
    typeof HomeScene
>[0]['handlers'];

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};
const PAUSED: PlaybackState = { ...PLAYING, status: 'paused', pauseReason: 'user' };

/** 設計稿嘅碟數（字母盤、刻度用；每隻碟名第一個字母唔同） */
const MANY = 'ABCDEFGHIJKLMNOPQRSTU'
    .split('')
    .map((key) => makeAlbum(`${key.toLowerCase()}-disc`, ['x/01.m4a']));

/** 設計稿嘅年份（「2026」）：fixture 冇年份就冇年份行 */
const YEAR = 2026;

const withTrack = (patch: { title?: string; note?: string } = {}): CatalogDocument => {
    const document = sampleDocument();
    const [album] = document.albums;
    if (album) album.year = YEAR;
    const first = album?.tracks[0];
    if (first) Object.assign(first, patch);
    return document;
};

const renderSquare = (
    stage: Partial<StageState> = {},
    playback: PlaybackState = IDLE_PLAYBACK,
    document: CatalogDocument = sampleDocument(),
) => {
    const view = homeView(document, { ...INITIAL_STAGE, scene: 'home', ...stage }, playback);
    const { container } = render(
        <HomeScene view={view} handlers={handlers} measure={estimateTextWidth} layout={SQUARE} />,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    const parts = (name: string) => [...container.querySelectorAll(`[data-part="${name}"]`)];
    return { container, part, parts };
};

/** CSS transform 入面嘅數字（translate、rotate、scale 逐個） */
const numbers = (style: string | null | undefined) =>
    [...(style ?? '').matchAll(/-?\d+(?:\.\d+)?/g)].map(([value]) => Number(value));

/** 唱臂嘅數字：`style="transform: …"` 入面 */
const styleNumbers = (element: Element | null) =>
    numbers(element?.getAttribute('style')?.replace('transform:', ''));

describe('HomeView turntable (T-093c)', () => {
    // 設計稿 HV_ARM：J 頭向左（左右反轉）、軸心右上、× 0.6
    it('should mirror the big tonearm to the left around the top-right pivot', () => {
        const { part } = renderSquare();
        const { x, y, turnDeg, scale } = MOCKUP.arm;
        expect(part('arm-side')).toHaveAttribute('data-side', 'left');
        expect(part('arm-side')).toHaveAttribute(
            'transform',
            `translate(${x} ${y}) rotate(${turnDeg}) scale(${-scale} ${scale})`,
        );
    });

    // 設計稿「未揀歌」：泊位喺畫面上垂直向下、靠右
    it('should park the arm upright on the right before a song is chosen', () => {
        const { part } = renderSquare();
        const [, , deg] = styleNumbers(part('arm'));
        expect(deg).toBe(MOCKUP.arm.park);
        expect(Math.abs(armScreenDeg(SQUARE, MOCKUP.arm.park) - 90)).toBeLessThan(
            MOCKUP.parkTolerance,
        );
    });

    // 設計稿「暫停」：唱針留喺碟上面，略升
    it('should lift the needle slightly over the disc when paused', () => {
        const { part } = renderSquare({ viewAlbumId: 'apollo-18' }, PAUSED);
        expect(styleNumbers(part('arm'))[2]).toBe(MOCKUP.arm.play);
        expect(styleNumbers(part('arm-lift'))[0]).toBeGreaterThan(1);
    });

    // 設計稿「MV 收返之後」：開過 MV 嘅唱臂返泊位（FR-040）
    it('should park the arm while the MV is up', () => {
        const { part } = renderSquare({ viewAlbumId: 'apollo-18', overlay: 'mv' }, PAUSED);
        expect(styleNumbers(part('arm'))[2]).toBe(MOCKUP.arm.park);
    });

    /*
     * D213：光喺右上，影落左下。落影位移喺反向外層入面：換返畫面方向 = rotate(turnDeg) · scale(−s, s)
     */
    it('should drop the arm shadow to the lower left on screen', () => {
        const { part } = renderSquare();
        const [dx = 0, dy = 0] = styleNumbers(part('arm-shadow'));
        const { turnDeg, scale } = MOCKUP.arm;
        const rad = (turnDeg * Math.PI) / 180;
        const mx = -dx * scale;
        const my = dy * scale;
        const screenX = mx * Math.cos(rad) - my * Math.sin(rad);
        const screenY = mx * Math.sin(rad) + my * Math.cos(rad);
        expect(screenX).toBeLessThan(0);
        expect(screenY).toBeGreaterThan(0);
    });

    // HV_SCREW_INSET：左上、右上（貼頂組）、右下（跟唱片機）；左下角係旋鈕
    it('should put three screws 40 from the edges: top left, top right and bottom right', () => {
        const { container } = renderSquare();
        const at = (anchor: string) =>
            [...container.querySelectorAll(`[data-anchor="${anchor}"] [data-part="screw"]`)]
                // 半透明層上面再畫一次嘅螺絲（scrim-screws）唔計
                .filter((screw) => !screw.closest('[data-part="scrim-screws"]'))
                .map((screw) => {
                    const circle = screw.querySelector('circle');
                    return [Number(circle?.getAttribute('cx')), Number(circle?.getAttribute('cy'))];
                });
        const { screwInset: near, size } = MOCKUP;
        const far = size - near;
        expect(at('top')).toEqual([
            [near, near],
            [far, near],
        ]);
        expect(at('bottom')).toEqual([[far, far]]);
    });

    // HV_ORBIT_R：碟疊沿 r 500 弧線，而家隻碟喺弧上嘅中心 = 碟心
    it('should keep the current disc of the stack on the r 500 arc at the disc centre', () => {
        const { container } = renderSquare();
        const current = container.querySelector('[data-part="stack-disc"][data-current="true"]');
        const [px, py, turn, radius] = styleNumbers(current);
        expect(radius).toBe(MOCKUP.orbitR);
        const rad = ((turn ?? 0) * Math.PI) / 180;
        expect((px ?? 0) + MOCKUP.orbitR * Math.cos(rad)).toBeCloseTo(MOCKUP.disc.x, 0);
        expect((py ?? 0) + MOCKUP.orbitR * Math.sin(rad)).toBeCloseTo(MOCKUP.disc.y, 0);
    });

    // 冇封面同封面載入唔到：碟面係品牌面（R 標誌 + 碟名）
    it('should show the brand face on a disc without a cover', () => {
        const { container } = renderSquare();
        const current = container.querySelector('[data-part="stack-disc"][data-current="true"]');
        expect(current?.querySelector('[data-part="brand-face"]')).not.toBeNull();
    });
});

describe('HomeView knob and dial (T-093c)', () => {
    // HV_KNOB、HV_SCALE_ARC：旋鈕左下；刻度由 245° 經頂去到 380°（♥）
    it('should put the knob bottom left with its scale from 245° over the top to 380°', () => {
        const { part, parts } = renderSquare();
        expect(part('knob-hit')).toHaveAttribute('cx', String(MOCKUP.knob.x));
        expect(part('knob-hit')).toHaveAttribute('cy', String(MOCKUP.knob.y));
        const shown = parts('scale-tick').filter(
            (tick) => tick.getAttribute('data-shown') === 'true',
        );
        const angles = shown.map((tick) => styleNumbers(tick)[2]);
        expect(angles[0]).toBe(MOCKUP.scaleArc.from);
        expect(angles.at(-1)).toBe(MOCKUP.scaleArc.to);
    });

    // ♥ 嘅感應方格（設計稿 HV_SCALE_ARC 註）唔可以疊旋鈕嘅感應範圍
    it('should keep the heart touch square off the knob', () => {
        const { part } = renderSquare();
        const [hx = 0, hy = 0] = styleNumbers(part('heart-hit'));
        const knobR = Number(part('knob-hit')?.getAttribute('r'));
        const half = hitSizeUnits(SQUARE) / 2;
        const dx = Math.max(Math.abs(hx - MOCKUP.knob.x) - half, 0);
        const dy = Math.max(Math.abs(hy - MOCKUP.knob.y) - half, 0);
        expect(Math.hypot(dx, dy)).toBeGreaterThanOrEqual(knobR);
    });

    /*
     * 設計稿「轉碟中」：字母盤字母跟刻度同一條弧（經過 0°）；21 隻碟時最左（第一格，245°）同最低（380°）嘅字母都喺畫面入面
     */
    it('should keep every dial letter on screen along the same arc', () => {
        const { parts } = renderSquare(
            { scene: 'discChange', viewAlbumId: 'a-disc' },
            IDLE_PLAYBACK,
            makeDocument(MANY),
        );
        const keys = parts('dial-key');
        expect(keys.length).toBeGreaterThan(1);
        const size = SQUARE.dial.current / 2;
        const atOpen = keys.map((key) => {
            const [x = 0, y = 0, k = 1] = styleNumbers(key);
            // 收埋時 scale(keyFrom)：打開時位置 = ÷ keyFrom
            return { x: MOCKUP.knob.x + x / k, y: MOCKUP.knob.y + y / k };
        });
        atOpen.forEach(({ x, y }) => {
            expect(x - size).toBeGreaterThanOrEqual(0);
            expect(y + size).toBeLessThanOrEqual(MOCKUP.size);
        });
        expect(Math.min(...atOpen.map(({ x }) => x))).toBeCloseTo(atOpen[0]?.x ?? 0, 6);
    });
});

describe('HomeView info block (T-093c)', () => {
    // 設計稿「播緊」：左上整組上移 72；歌名用遠距離字級 52
    it('should lift the info block by 72 and use the far type sizes', () => {
        const { part } = renderSquare({ viewAlbumId: 'apollo-18' }, PLAYING, withTrack());
        expect(part('album-title')).toHaveAttribute('y', String(shift(MOCKUP.albumY)));
        expect(part('song-title')).toHaveAttribute('font-size', String(FAR.song));
        expect(part('song-title')?.querySelector('tspan')).toHaveAttribute(
            'y',
            String(shift(MOCKUP.songY)),
        );
        expect(part('album-year')).toHaveAttribute('font-size', String(FAR.sub));
    });

    /*
     * 設計稿「歌名好長（斷兩行）」「歌名好長 + 唱臂喺泊位」：最細字（40）都放唔落就斷兩行，第一行上移
     * round(40 × 22/32)，第二行喺下面 round(40 × 38/32)，第二行唔過 secondRight 470（唱臂泊位）
     */
    it('should break a very long title into two lines with a shorter second line', () => {
        const { part } = renderSquare(
            { viewAlbumId: 'apollo-18' },
            PAUSED,
            withTrack({ title: LONG_TITLE }),
        );
        const title = part('song-title');
        expect(title).toHaveAttribute('font-size', String(FAR.songMin));
        const rows = [...(title?.querySelectorAll('tspan') ?? [])];
        expect(rows).toHaveLength(2);
        const first = shift(MOCKUP.songY) - Math.round(FAR.songMin * MOCKUP.liftPerSize);
        const pitch = Math.round(FAR.songMin * MOCKUP.songPitchPerSize);
        expect(rows.map((row) => Number(row.getAttribute('y')))).toEqual([first, first + pitch]);
        const second = rows[1]?.textContent ?? '';
        expect(
            estimateTextWidth(second, {
                family: 'cjk',
                size: FAR.songMin,
                weight: SONG_WEIGHT,
                spacing: 0,
            }),
        ).toBeLessThanOrEqual(MOCKUP.secondRight - MOCKUP.songX);
    });

    // 設計稿「單曲簡介」：歌號行嘅位置（NOTE.y = 歌名 y + round(40 × 50/32)）出一行簡介；歌號行向下移 round(30 × 38/24)
    it('should show the single note where the track line was and move the track line down', () => {
        const { part } = renderSquare(
            { viewAlbumId: 'apollo-18' },
            PLAYING,
            withTrack({ note: NOTE }),
        );
        const noteY = shift(MOCKUP.songY + Math.round(FAR.songMin * MOCKUP.metaGapPerSize));
        expect(part('song-note')).toHaveTextContent(NOTE);
        expect(part('song-note')).toHaveAttribute('y', String(noteY));
        expect(part('song-note')).toHaveAttribute('font-size', String(FAR.note));
        expect(part('track-line')).toHaveAttribute(
            'y',
            String(noteY + Math.round(FAR.note * MOCKUP.notePitchPerSize)),
        );
    });

    // 版本號跟左上資訊上移；有新版本時版本掣右邊 1016（HV_UPDATE_PILL_RIGHT，收入右上螺絲左邊）
    it('should lift the version mark and keep the update pill left of the top-right screw', () => {
        const { part } = renderSquare();
        expect(part('version')).toHaveAttribute('x', String(MOCKUP.versionRight));
        expect(part('version')).toHaveAttribute('y', String(shift(MOCKUP.versionY)));
        expect(part('version')).toHaveAttribute('font-size', String(FAR.version));
        const view = homeView(sampleDocument(), { ...INITIAL_STAGE, scene: 'home' }, IDLE_PLAYBACK);
        const { container } = render(
            <HomeScene
                view={view}
                handlers={handlers}
                measure={estimateTextWidth}
                layout={SQUARE}
                update={{ onApply: vi.fn() }}
            />,
        );
        const pill = container.querySelector('[data-part="update-pill"]');
        const right = Number(pill?.getAttribute('x')) + Number(pill?.getAttribute('width'));
        expect(right).toBeCloseTo(MOCKUP.updatePillRight, 1);
    });
});

describe('HomeView holding another disc (T-093c)', () => {
    const holding = () => renderSquare({ viewAlbumId: 'room' }, PLAYING);

    // HV_MINI：細唱片機 (900, 250, r 100)；反向唱臂 × HV_SCALE（W-175）
    it('should show the mini turntable top right with its own arm', () => {
        const { part } = holding();
        expect(part('mini-turntable')).toHaveAttribute('data-hidden', 'false');
        const miniArm = part('mini-turntable')?.querySelector('[data-part="arm-side"]');
        expect(numbers(miniArm?.getAttribute('transform')).slice(-2)).toEqual([-0.5, 0.5]);
        expect(screen.getByRole('button', { name: /播放中/ })).toBeInTheDocument();
    });

    /*
     * HV_PANEL：歌單欄歌號喺 x 200，位置條喺歌號左邊 22；每行嘅透明範圍由位置條起到 right + rowPad
     *（設計稿 W-107：唔遮左邊三粒細掣）
     */
    it('should list the held disc right of the small buttons, rows touchable from the bar', () => {
        holding();
        const row = screen.getByRole('listitem', { name: '第 1 首：room 1' });
        expect(row.querySelector('[data-part="held-number"]')).toHaveAttribute(
            'x',
            String(MOCKUP.panel.x),
        );
        const barX = MOCKUP.panel.x - MOCKUP.panel.barGap;
        const hit = row.querySelector('[data-part="held-hit"]');
        expect(hit).toHaveAttribute('x', String(barX));
        expect(hit).toHaveAttribute(
            'width',
            String(MOCKUP.panel.right + MOCKUP.panel.rowPad - barX),
        );
    });
});
