import { act, createEvent, fireEvent, render } from '@testing-library/react';
import type { DialEntry } from '../../app/dialView';
import { MOTION } from '../../config/motion';
import { orbitTransform } from '../../stage/geometry';
import { PHONE_LAYOUT as LAYOUT } from '../../stage/layouts';
import { DISC_STYLE } from '../disc/discStyle';
import { DiscStack } from './DiscStack';
import { createLiveTurn } from './liveTurn';

const entry = (albumId: string): DialEntry => ({
    albumId,
    key: albumId.charAt(0).toUpperCase(),
    title: albumId,
    accent: '#c8442b',
    coverUrl: `https://img.example/${albumId}.webp`,
    thumbUrl: `https://img.example/${albumId}-thumb.webp`,
    face: albumId === 'j' ? 'favourites' : 'cover',
    discStyle: albumId === 'e' ? DISC_STYLE.PICTURE_DISC : DISC_STYLE.VINYL_LABEL,
    identity: null,
});
const ENTRIES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map(entry);

const renderStack = (props: { current?: number; open?: boolean; spinning?: boolean } = {}) =>
    render(
        <svg>
            <DiscStack
                layout={LAYOUT}
                entries={ENTRIES}
                current={props.current ?? 5}
                open={props.open ?? true}
                spinning={props.spinning ?? false}
            >
                <g data-part="slot" />
            </DiscStack>
        </svg>,
    ).container;

const stackAt = (current: number, entries: readonly DialEntry[] = ENTRIES) => (
    <svg>
        <DiscStack layout={LAYOUT} entries={entries} current={current} open spinning={false}>
            <g data-part="slot" />
        </DiscStack>
    </svg>
);

/** 由 current = from 轉去 to：有邊隻碟嘅元素俾拎走再插返（React 搬佢喺 DOM 嘅位置，CSS 過場會冇咗） */
const reinsertedDiscs = (from: number, to: number, entries: readonly DialEntry[] = ENTRIES) => {
    const { container, rerender } = render(stackAt(from, entries));
    const observer = new MutationObserver(() => {});
    observer.observe(container, { childList: true, subtree: true });
    rerender(stackAt(to, entries));
    const records = observer.takeRecords();
    observer.disconnect();
    const discsIn = (pick: (record: MutationRecord) => NodeList) =>
        records
            .flatMap((record) => [...pick(record)])
            .filter((node): node is Element => node instanceof Element)
            .filter((node) => node.getAttribute('data-part') === 'stack-disc')
            .map((node) => node.getAttribute('data-album'));
    const removed = discsIn((record) => record.removedNodes);
    return discsIn((record) => record.addedNodes).filter((album) => removed.includes(album));
};

const discIds = (container: HTMLElement) =>
    [...container.querySelectorAll('[data-part="stack-disc"]')].map((disc) =>
        disc.getAttribute('data-album'),
    );

/* 設計稿 discs()：其他碟沿弧線排，右邊嗰張永遠最頂（按次序畫）；唱片夾緊接喺而家隻碟後面 */
/** jsdom 冇 TransitionEvent：自己補 propertyName */
const transitionEnd = (target: Element, propertyName: string) => {
    const event = createEvent.transitionEnd(target);
    Object.defineProperty(event, 'propertyName', { value: propertyName });
    fireEvent(target, event);
};

describe('DiscStack', () => {
    // T-131：碟疊入面每隻碟嘅落影都係共用嘅靜止圖（冇模糊濾鏡）
    it('should draw every stack disc shadow from the shared still image', () => {
        const shadows = [
            ...renderStack().querySelectorAll('[data-part="stack-disc"] [data-part="shadow"]'),
        ];
        expect(shadows.length).toBeGreaterThan(0);
        shadows.forEach((shadow) => expect(shadow.tagName.toLowerCase()).toBe('image'));
    });

    // T-119（S-299）：而家隻碟嘅位置過場完咗先算碟停定（唔理其他碟、淡入淡出同入面嘅元素）
    it('should report the landing when the current disc ends its move', () => {
        const onLanded = vi.fn();
        const { container } = render(
            <svg>
                <DiscStack
                    layout={LAYOUT}
                    entries={ENTRIES}
                    current={5}
                    open={false}
                    spinning={false}
                    onLanded={onLanded}
                />
            </svg>,
        );
        const current = container.querySelector('[data-current="true"]') as Element;
        const other = container.querySelector('[data-current="false"]') as Element;
        transitionEnd(current, 'opacity');
        transitionEnd(other, 'transform');
        transitionEnd(current.querySelector('.stack-veil') as Element, 'transform');
        expect(onLanded).not.toHaveBeenCalled();
        transitionEnd(current, 'transform');
        expect(onLanded).toHaveBeenCalledTimes(1);
    });

    // T-119（D123）：轉碟時兩款碟可以同時出現，各按自己嘅類別；白紗跟碟孔（黑膠嘅細孔）
    it('should press every disc in its own style and veil it up to its own hole', () => {
        const container = renderStack();
        const styleOf = (album: string) =>
            container
                .querySelector(`[data-album="${album}"] [data-part="disc-art"]`)
                ?.getAttribute('data-style');
        expect(styleOf('e')).toBe(DISC_STYLE.PICTURE_DISC);
        expect(styleOf('f')).toBe(DISC_STYLE.VINYL_LABEL);
        const veil = container.querySelector('[data-album="g"] .stack-veil');
        const hole = LAYOUT.disc.r * LAYOUT.discStyles.vinylLabel.hole;
        expect(veil?.getAttribute('d')).toContain(`M-${hole} 0`);
    });

    it('should draw the discs around the current one in dial order', () => {
        expect(discIds(renderStack())).toEqual(['d', 'e', 'f', 'g', 'h', 'i']);
    });

    // CR-012 D131（設計稿第 21 版）：碟疊唔再頭尾相接：第一隻碟前面冇碟，♥ 後面冇碟
    it('should stop at the ends of the dial', () => {
        expect(discIds(renderStack({ current: 0 }))).toEqual(['a', 'b', 'c', 'd']);
        expect(discIds(renderStack({ current: 9 }))).toEqual(['h', 'i', 'j']);
    });

    it('should put the slot right after ♥ with nothing drawn on top of it', () => {
        const container = renderStack({ current: 9 });
        const current = container.querySelector('[data-current="true"]');
        expect(current?.getAttribute('data-album')).toBe('j');
        expect(current?.nextElementSibling).toHaveAttribute('data-part', 'slot');
        expect(current?.nextElementSibling?.nextElementSibling).toBeNull();
    });

    it('should put the slot (the spindle) right after the current disc', () => {
        const container = renderStack();
        const current = container.querySelector('[data-current="true"]');
        expect(current?.getAttribute('data-album')).toBe('f');
        expect(current?.nextElementSibling).toHaveAttribute('data-part', 'slot');
    });

    // W-037：碟喺範圍入面就一直係同一個元素（唔會俾 React 拎走再插返），由轉盤滑去弧線先有過場
    it.each([
        ['back', 5, 4],
        ['forward', 5, 6],
        ['forward onto ♥', 8, 9],
        ['back onto the first disc', 1, 0],
    ])('should keep every disc element in place when turning one step %s', (_, from, to) => {
        expect(reinsertedDiscs(from, to)).toEqual([]);
    });

    it('should give the current disc its cover over its thumbnail, and the others thumbnails only', () => {
        const container = renderStack();
        const hrefs = (albumId: string) =>
            [
                ...container.querySelectorAll(
                    `[data-album="${albumId}"] [data-part="cover"] image`,
                ),
            ].map((image) => image.getAttribute('href'));
        expect(hrefs('f')).toEqual([
            'https://img.example/f-thumb.webp',
            'https://img.example/f.webp',
        ]);
        expect(hrefs('g')).toEqual(['https://img.example/g-thumb.webp']);
    });

    it('should spin the current disc only', () => {
        const container = renderStack({ spinning: true });
        const spinning = [...container.querySelectorAll('[data-spinning="true"]')];
        expect(spinning).toHaveLength(1);
        expect(spinning[0]?.closest('[data-part="stack-disc"]')).toHaveAttribute('data-album', 'f');
    });

    it('should hide the other discs while the dial is closed', () => {
        const container = renderStack({ open: false });
        const opacity = (albumId: string) =>
            (container.querySelector(`[data-album="${albumId}"]`) as SVGElement).style.opacity;
        expect(opacity('f')).toBe('1');
        expect(opacity('g')).toBe('0');
    });

    it('should show one disc before and two after the current one while open', () => {
        const container = renderStack();
        const shown = [...container.querySelectorAll<SVGElement>('[data-part="stack-disc"]')]
            .filter((disc) => disc.style.opacity === '1')
            .map((disc) => disc.getAttribute('data-album'));
        expect(shown).toEqual(['e', 'f', 'g', 'h']);
    });

    /*
     * 第 22 版補二、補三（T-129）：每隻碟同而家隻碟一樣大，位置寫做圍住弧心轉（orbitTransform），
     * 過場中間每格都喺弧線上（唔會「縮埋一齊」）
     */
    describe('on the orbit', () => {
        const { orbit } = LAYOUT;
        const transformOf = (container: HTMLElement, albumId: string) =>
            container.querySelector<SVGElement>(`[data-album="${albumId}"]`)?.style.transform;

        it('should put the current disc on the platter and the others along the arc at full size', () => {
            const container = renderStack();
            expect(transformOf(container, 'f')).toBe(orbitTransform(LAYOUT, orbit.startDeg, 1));
            expect(transformOf(container, 'g')).toBe(
                orbitTransform(LAYOUT, orbit.startDeg + orbit.stepDeg, 1),
            );
            expect(transformOf(container, 'e')).toBe(
                orbitTransform(LAYOUT, orbit.startDeg - orbit.stepDeg, 1),
            );
        });

        // 擰緊旋鈕：碟疊連續跟手指（小數位置）；放手（null）就吸附返而家隻碟
        it('should follow a live stack position while the knob turns, then snap back', () => {
            const live = createLiveTurn();
            const view = render(
                <svg>
                    <DiscStack
                        layout={LAYOUT}
                        entries={ENTRIES}
                        current={5}
                        open
                        spinning={false}
                        liveTurn={live}
                    />
                </svg>,
            );
            act(() => live.write(5.5));
            expect(transformOf(view.container, 'f')).toBe(
                orbitTransform(LAYOUT, orbit.startDeg - orbit.stepDeg / 2, 1),
            );
            expect(view.container.querySelector('[data-album="f"]')).toHaveAttribute(
                'data-current',
                'true',
            );
            act(() => live.write(null));
            expect(transformOf(view.container, 'f')).toBe(
                orbitTransform(LAYOUT, orbit.startDeg, 1),
            );
        });

        it('should fade the far ends of the stack by their fractional distance', () => {
            const live = createLiveTurn();
            const view = render(
                <svg>
                    <DiscStack
                        layout={LAYOUT}
                        entries={ENTRIES}
                        current={5}
                        open
                        spinning={false}
                        liveTurn={live}
                    />
                </svg>,
            );
            act(() => live.write(5.5));
            const opacity = (albumId: string) =>
                view.container.querySelector<SVGElement>(`[data-album="${albumId}"]`)?.style
                    .opacity;
            expect(opacity('e')).toBe('0.5');
            expect(opacity('h')).toBe('1');
            expect(opacity('i')).toBe('0.5');
        });

        /*
         * W-081（設計稿 template.html:161）：擰緊時碟疊直接跟手指（data-live → CSS 冇過場）；
         * 鬆手先用過場沿弧線吸附，同時話畀壓碟層知碟再滑緊（onSnap，T-119 等停定）
         */
        describe('while the knob turns', () => {
            const renderLive = () => {
                const live = createLiveTurn();
                const onSnap = vi.fn();
                const view = render(
                    <svg>
                        <DiscStack
                            layout={LAYOUT}
                            entries={ENTRIES}
                            current={5}
                            open
                            spinning={false}
                            liveTurn={live}
                            onSnap={onSnap}
                        />
                    </svg>,
                );
                const flags = () =>
                    [...view.container.querySelectorAll('[data-part="stack-disc"]')].map((disc) =>
                        disc.getAttribute('data-live'),
                    );
                return { live, onSnap, flags };
            };

            it('should follow the finger directly, with no transition', () => {
                const { live, flags } = renderLive();
                expect(new Set(flags())).toEqual(new Set(['false']));
                act(() => live.write(5.3));
                expect(new Set(flags())).toEqual(new Set(['true']));
            });

            it('should snap with the transition once let go, and say so once', () => {
                const { live, onSnap, flags } = renderLive();
                act(() => live.write(5.3));
                act(() => live.write(5.6));
                expect(onSnap).not.toHaveBeenCalled();
                act(() => live.write(null));
                expect(new Set(flags())).toEqual(new Set(['false']));
                expect(onSnap).toHaveBeenCalledTimes(1);
            });

            it('should not snap when it was never turned', () => {
                const { onSnap } = renderLive();
                expect(onSnap).not.toHaveBeenCalled();
            });
        });
    });

    it('should keep the other discs out of reach of the pointer and screen readers', () => {
        const other = renderStack().querySelector('[data-album="g"]');
        expect(other).toHaveAttribute('pointer-events', 'none');
        expect(other).toHaveAttribute('aria-hidden', 'true');
    });

    // 冇頭尾相接：碟少都唔使搬碟喺 DOM 嘅位（S-217 嘅限制冇咗）
    it.each([2, 3, 5])('should never move a disc node with %d entries', (count) => {
        const entries = ENTRIES.slice(0, count);
        const moved = entries.some((_, current) =>
            [1, -1].some((step) => {
                const next = current + step;
                if (next < 0 || next >= count) return false;
                return reinsertedDiscs(current, next, entries).length > 0;
            }),
        );
        expect(moved).toBe(false);
    });

    // T-070：♥ 格（呢度係最尾嗰隻 j）用 Favourites 碟面，其他碟用封面
    it('should draw the Favourites face for the heart disc only', () => {
        const container = renderStack({ current: 9 });
        const faces = [...container.querySelectorAll('[data-part="stack-disc"]')].map((disc) => [
            disc.getAttribute('data-album'),
            disc.querySelector('[data-part="favourites-face"]') !== null,
        ]);
        expect(faces).toContainEqual(['j', true]);
        expect(faces.filter(([, logo]) => logo)).toHaveLength(1);
    });

    /*
     * W-078（設計稿第 22 版 discs() 嘅 absent：template.html 1153-1156）：♥ 碟收埋時唔會即刻冇咗，
     * 留喺碟疊淡出（opacity 0，chromeFade），淡出期間唔接 pointer、讀屏唔讀；淡出完先拎走
     */
    describe('an absent disc', () => {
        const withHeart = (absent: boolean) => [...ENTRIES.slice(0, -1), { ...entry('j'), absent }];
        const heart = (container: HTMLElement) =>
            container.querySelector<SVGElement>('[data-album="j"]');

        beforeEach(() => {
            vi.useFakeTimers();
        });
        afterEach(() => {
            vi.useRealTimers();
        });

        it('should fade the disc out where it was, out of reach, then drop it', () => {
            const { container, rerender } = render(stackAt(8, withHeart(false)));
            expect(heart(container)?.style.opacity).toBe('1');
            rerender(stackAt(8, withHeart(true)));
            const leaving = heart(container);
            expect(leaving?.style.opacity).toBe('0');
            expect(leaving).toHaveAttribute('pointer-events', 'none');
            expect(leaving).toHaveAttribute('aria-hidden', 'true');
            expect(leaving).toHaveAttribute('data-absent', 'true');
            act(() => vi.advanceTimersByTime(MOTION.scene.chromeFadeMs));
            expect(heart(container)).toBeNull();
        });

        it('should never draw a disc that is absent from the start', () => {
            const { container } = render(stackAt(8, withHeart(true)));
            expect(heart(container)).toBeNull();
        });

        it('should bring the disc back when it returns while fading out', () => {
            const { container, rerender } = render(stackAt(8, withHeart(false)));
            rerender(stackAt(8, withHeart(true)));
            rerender(stackAt(8, withHeart(false)));
            act(() => vi.advanceTimersByTime(MOTION.scene.chromeFadeMs));
            expect(heart(container)?.style.opacity).toBe('1');
            expect(heart(container)).toHaveAttribute('data-absent', 'false');
        });
    });
});
