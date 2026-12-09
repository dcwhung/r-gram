import { createEvent, fireEvent, render, screen } from '@testing-library/react';
import type { TrackRow } from '../../app/heldTracksView';
import type { ArcListView } from '../../app/listView';
import { arcRowPitch, arcRowSpec } from '../../stage/arcRows';
import { spindleHitRadius } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { estimateTextWidth, type TextMeasure } from '../../utils/textMeasure';
import { ArcTrackList } from './ArcTrackList';

const ACCENT = '#2f8f57';
/** 測試冇 <Stage>：1 設計單位 = 1 px */
const PITCH = arcRowPitch(arcRowSpec(PHONE_LAYOUT));
const { dragThresholdPx } = PHONE_LAYOUT.list;

const row = (no: number, playable = true, title = `歌 ${no}`): TrackRow => ({
    id: `komorebi-${String(no).padStart(2, '0')}`,
    no,
    number: String(no).padStart(2, '0'),
    title,
    playable,
    note: null,
});

const view = (rows: readonly TrackRow[], focusIndex = 0): ArcListView => ({
    albumId: 'komorebi',
    accent: ACCENT,
    rows,
    focusIndex,
    emptyText: '尚未有歌曲',
});

/** 30 首、歌號跳號（每 7 首冇一個號）：同真資料一樣 */
const LONG = Array.from({ length: 30 }, (_, index) => row(index + 1 + Math.floor(index / 7)));

const renderList = (
    list: ArcListView,
    measure: TextMeasure = estimateTextWidth,
    entering = false,
) => {
    const handlers = { onClose: vi.fn(), onFocusTrack: vi.fn(), onPlay: vi.fn() };
    const result = render(
        <svg>
            <ArcTrackList
                layout={PHONE_LAYOUT}
                list={list}
                albumTitle="KOMOREBI"
                measure={measure}
                entering={entering}
                {...handlers}
            />
        </svg>,
    );
    const listbox = () => screen.getByRole('listbox', { name: 'KOMOREBI 的歌曲' });
    const option = (name: string) => screen.getByRole('option', { name });
    const part = (element: Element, name: string) =>
        element.querySelector<SVGElement>(`[data-part="${name}"]`);
    const selected = () => screen.getByRole('option', { selected: true });
    return { ...result, ...handlers, listbox, option, part, selected };
};

/* T-037：弧線歌單（設計稿第 18 版「歌單（㩒碟面）」listLayer()；Functional Spec US-004、D23、D25、D39、D60） */
describe('ArcTrackList', () => {
    it('should be a listbox named after the album, with the focused row selected', () => {
        const { listbox, selected } = renderList(view([row(1), row(2), row(3)], 1));
        expect(listbox()).toHaveAttribute('tabindex', '0');
        expect(selected()).toHaveAccessibleName('第 2 首：歌 2');
        expect(listbox()).toHaveAttribute('aria-activedescendant', selected().id);
        expect(screen.getAllByRole('option')).toHaveLength(3);
    });

    it('should place the rows on the arc of the mockup, the focused one in the frame', () => {
        const { option, part } = renderList(view([row(1), row(2), row(3)], 0));
        const focused = part(option('第 1 首：歌 1'), 'arc-number');
        expect(focused).toHaveAttribute('x', '384');
        expect(focused).toHaveAttribute('y', '1196');
        expect(focused).toHaveAttribute('fill', ACCENT);
        expect(focused).toHaveAttribute('font-size', '30.2');
        const title = part(option('第 1 首：歌 1'), 'arc-title');
        expect(title).toHaveAttribute('font-size', '42');
        // 歌名 x = 歌號 x + 歌號字級 × 1.25 + 18（設計稿 listLayer()）
        expect(title).toHaveAttribute('x', '439.8');
        const next = part(option('第 2 首：歌 2'), 'arc-number');
        expect(next).toHaveAttribute('x', '391.2');
        expect(next).toHaveAttribute('y', '1284.9');
        expect(option('第 2 首：歌 2')).toHaveAttribute('opacity', '0.4168');
    });

    /*
     * 設計稿第 23 版補四（owner 2026-12-03：「同時所有地方都唔再用 highlight 框」）：冇白色框線；
     * 揀中嗰首照舊突出：粗、最光、歌號專輯色
     */
    it('should draw no frame round the focused row, which still stands out', () => {
        const { container, option, part } = renderList(view([row(1), row(2)]));
        expect(container.querySelector('[data-part="arc-frame"]')).toBeNull();
        expect(container.querySelector('.arc-frame, .arc-frame-motion')).toBeNull();
        expect(part(option('第 1 首：歌 1'), 'arc-title')).toHaveClass('arc-title--focus');
        expect(part(option('第 1 首：歌 1'), 'arc-number')).toHaveAttribute('fill', ACCENT);
        expect(option('第 1 首：歌 1')).toHaveAttribute('opacity', '1');
        expect(part(option('第 2 首：歌 2'), 'arc-title')).not.toHaveClass('arc-title--focus');
    });

    // 行嘅感應範圍左邊不變：弧線左邊（384）之前 50（以前框左邊圓頭嘅最左：圓頭前面 6 + 半高 44）
    it('should start the row touch area 50 before the left of the arc', () => {
        const { option, part } = renderList(view([row(1)]));
        expect(part(option('第 1 首：歌 1'), 'arc-hit')).toHaveAttribute('x', '334');
    });

    /*
     * 鍵盤 focus 標示（Functional Spec D161、Plan T-139 A5；U-31 owner 揀白色）：中心位置嗰首字下面一條白色短線
     *（同歌名一樣用 --color-paper，喺 arcList.css；元件唔再畀專輯色）（歌名 x 439.8 起，長 list.focusLine.length，
     * 喺碟心下面 dy）；平時透明，歌單 :focus-visible 先出（arcList.css）
     */
    it('should keep a white line, not the album colour, under the centre title for keyboard focus', () => {
        const { container } = renderList(view([row(1), row(2)]));
        const line = container.querySelector('[data-part="arc-focus-line"]');
        const { dy, length, width } = PHONE_LAYOUT.list.focusLine;
        expect(line).toHaveClass('arc-focus-line');
        expect(line).toHaveAttribute('aria-hidden', 'true');
        expect(line).not.toHaveAttribute('stroke');
        expect(line).toHaveAttribute('stroke-width', String(width));
        expect(line).toHaveAttribute('d', `M439.8 ${1196 + dy}h${length}`);
        expect(line?.closest('[role="listbox"]')).toBeNull();
    });

    it('should draw no focus line for an album without tracks', () => {
        const { container } = renderList(view([]));
        expect(container.querySelector('[data-part="arc-focus-line"]')).toBeNull();
    });

    it('should leave a hole in the veil just bigger than the record weight', () => {
        const { container } = renderList(view([row(1)]));
        const veil = container.querySelector('[data-part="arc-veil"]');
        expect(veil?.getAttribute('d')).toContain('M859.6 1196a80.4 80.4 0 1 0 160.8 0');
    });

    // 唱片壓碟嘅感應範圍不變（D124）：行嘅感應範圍停喺佢之前，唔會搶走壓碟邊嗰少少
    it('should stop the row touch area before the touch area of the record weight', () => {
        const { option, part } = renderList(view([row(1)]));
        const hit = part(option('第 1 首：歌 1'), 'arc-hit');
        const right = Number(hit?.getAttribute('x')) + Number(hit?.getAttribute('width'));
        expect(right).toBeCloseTo(940 - spindleHitRadius(PHONE_LAYOUT), 0);
    });

    // CR-006 D60：歌號照 track.no（可以跳號）
    it('should show the real track numbers, skipping where the album skips', () => {
        const { container } = renderList(view(LONG, 15));
        const numbers = [...container.querySelectorAll('[data-part="arc-number"]')].map(
            (node) => node.textContent,
        );
        expect(numbers).toEqual(['13', '14', '15', '17', '18', '19', '20', '21', '22']);
        expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-setsize', '30');
    });

    // D23：歌名約 8 個中文字，再長用「…」；讀屏讀全名
    it('should cut a long title with an ellipsis and keep the full title in its name', () => {
        const long = '戀人日常（的直線抽擊）再加長啲';
        const { option, part } = renderList(view([row(1, true, long)]));
        const title = part(option(`第 1 首：${long}`), 'arc-title');
        expect(title?.textContent?.endsWith('…')).toBe(true);
        expect(title?.textContent?.length).toBeLessThanOrEqual(PHONE_LAYOUT.list.titleChars + 1);
    });

    // W-053 ②：截短闊度 = titleChars 個全形字（揀中字級）：啱啱 8 個字原樣，9 個字先「…」
    it('should keep a title of exactly eight full-width characters and cut one of nine', () => {
        const eight = '長夜漫漫我的愛晚';
        const nine = `${eight}安`;
        const { option, part } = renderList(view([row(1, true, eight), row(2, true, nine)]));
        expect(part(option(`第 1 首：${eight}`), 'arc-title')).toHaveTextContent(eight);
        const cut = part(option(`第 2 首：${nine}`), 'arc-title');
        expect(cut?.textContent?.endsWith('…')).toBe(true);
    });

    // D11：未有音檔 = 灰色、㩒唔到；鍵盤同吸附都唔停喺佢
    it('should grey out a row without audio, ignore presses on it and skip it', () => {
        const { option, onPlay, listbox, selected } = renderList(
            view([row(1), row(2, false), row(3)]),
        );
        const grey = option('第 2 首：歌 2（未有音檔）');
        expect(grey).toHaveAttribute('aria-disabled', 'true');
        expect(grey).toHaveClass('arc-row--off');
        fireEvent.click(grey);
        expect(onPlay).not.toHaveBeenCalled();
        fireEvent.keyDown(listbox(), { key: 'ArrowDown' });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3');
    });

    it('should move the frame with the arrow, page, home and end keys and report the track', () => {
        const { listbox, selected, onFocusTrack } = renderList(view(LONG, 0));
        fireEvent.keyDown(listbox(), { key: 'ArrowDown' });
        expect(selected()).toHaveAccessibleName('第 2 首：歌 2');
        fireEvent.keyDown(listbox(), { key: 'PageDown' });
        expect(selected()).toHaveAccessibleName('第 6 首：歌 6');
        fireEvent.keyDown(listbox(), { key: 'End' });
        expect(selected()).toHaveAccessibleName('第 34 首：歌 34');
        fireEvent.keyDown(listbox(), { key: 'Home' });
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
        expect(onFocusTrack.mock.calls.map(([id]) => id)).toEqual([
            'komorebi-02',
            'komorebi-06',
            'komorebi-34',
            'komorebi-01',
        ]);
    });

    it('should play the focused row with Enter or Space', () => {
        const { listbox, onPlay } = renderList(view([row(1), row(2), row(3)], 1));
        fireEvent.keyDown(listbox(), { key: 'Enter' });
        fireEvent.keyDown(listbox(), { key: ' ' });
        expect(onPlay.mock.calls).toEqual([['komorebi-02'], ['komorebi-02']]);
    });

    // W-051（用戶決定）：行唔㩒得：㩒框入面或者淡色嗰行都冇反應（唔播、唔收、唔移）；播歌經唱片夾或者 Enter
    it('should do nothing when a row is tapped, framed or dim', () => {
        const { option, onPlay, onClose, onFocusTrack, selected } = renderList(view(LONG, 0));
        const framed = option('第 1 首：歌 1');
        const dim = option('第 4 首：歌 4');
        for (const target of [framed, dim]) {
            const hit = target.querySelector('[data-part="arc-hit"]');
            if (!hit) throw new Error('no hit band');
            fireEvent.pointerDown(hit, { pointerId: 1, clientY: 600 });
            fireEvent.pointerUp(hit, { pointerId: 1, clientY: 600 });
            fireEvent.click(hit);
        }
        expect(onPlay).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
        expect(onFocusTrack).not.toHaveBeenCalled();
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
    });

    it('should not present the rows as buttons', () => {
        const { option } = renderList(view([row(1), row(2)]));
        expect(screen.queryByRole('button', { name: /第 2 首/ })).toBeNull();
        expect(option('第 2 首：歌 2')).not.toHaveAttribute('tabindex');
        expect(option('第 2 首：歌 2')).not.toHaveClass('pressable');
    });

    // D25：㩒暗位收返；Esc 一樣
    it('should close from the dimmed area or with Escape', () => {
        const { onClose } = renderList(view([row(1)]));
        const veil = screen.getByRole('button', { name: '關閉歌單' });
        fireEvent.click(veil);
        fireEvent.keyDown(document.body, { key: 'Escape' });
        expect(onClose).toHaveBeenCalledTimes(2);
    });

    it('should take the keyboard focus when it opens', () => {
        const { listbox } = renderList(view([row(1)]));
        expect(document.activeElement).toBe(listbox());
    });

    it('should keep Tab inside the open list', () => {
        const { listbox } = renderList(view([row(1)]));
        const veil = screen.getByRole('button', { name: '關閉歌單' });
        fireEvent.keyDown(listbox(), { key: 'Tab' });
        expect(document.activeElement).toBe(veil);
        fireEvent.keyDown(veil, { key: 'Tab' });
        expect(document.activeElement).toBe(listbox());
        fireEvent.keyDown(listbox(), { key: 'Tab', shiftKey: true });
        expect(document.activeElement).toBe(veil);
    });

    it('should drag the rows along the arc and snap to the nearest row, without a press', () => {
        const { container, selected, onPlay, onClose, onFocusTrack } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        fireEvent.pointerDown(root, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(root, { pointerId: 1, clientY: 1000 - PITCH * 2.3 });
        fireEvent.pointerUp(root, { pointerId: 1 });
        fireEvent.click(screen.getByRole('button', { name: '關閉歌單' }));
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3');
        expect(onFocusTrack).toHaveBeenLastCalledWith('komorebi-03');
        expect(onPlay).not.toHaveBeenCalled();
        expect(onClose).not.toHaveBeenCalled();
    });

    // W-050：第二隻手指（或者手掌）唔好取消第一隻手指嘅拖動；拖完一定停喺一行
    it('should keep the first finger dragging when a second finger touches, and snap to a row', () => {
        const { container, selected, onFocusTrack } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        fireEvent.pointerDown(root, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(root, { pointerId: 1, clientY: 1000 - PITCH * 1.25 });
        fireEvent.pointerDown(root, { pointerId: 2, clientY: 400 });
        fireEvent.pointerUp(root, { pointerId: 2 });
        fireEvent.pointerMove(root, { pointerId: 1, clientY: 1000 - PITCH * 2.25 });
        fireEvent.pointerUp(root, { pointerId: 1 });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3');
        expect(onFocusTrack).toHaveBeenLastCalledWith('komorebi-03');
        const number = selected().querySelector('[data-part="arc-number"]');
        expect(number).toHaveAttribute('y', '1196');
    });

    it('should snap to a row when the drag is cancelled or loses the pointer', () => {
        const { container, selected, onFocusTrack } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        fireEvent.pointerDown(root, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(root, { pointerId: 1, clientY: 1000 - PITCH * 1.4 });
        fireEvent.lostPointerCapture(root, { pointerId: 1 });
        expect(onFocusTrack).toHaveBeenLastCalledWith('komorebi-02');
        fireEvent.pointerDown(root, { pointerId: 3, clientY: 1000 });
        fireEvent.pointerMove(root, { pointerId: 3, clientY: 1000 - PITCH * 0.8 });
        fireEvent.pointerCancel(root, { pointerId: 3 });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3');
        expect(onFocusTrack).toHaveBeenLastCalledWith('komorebi-03');
    });

    // W-050：手指嘅隱含 capture 由行轉去成個歌單（setPointerCapture）時，行收到 lostpointercapture：唔係拖完
    it('should keep dragging when the capture moves from a row to the list', () => {
        const { container, option, selected } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        const row = option('第 1 首：歌 1');
        fireEvent.pointerDown(row, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerMove(row, { pointerId: 1, clientY: 1000 - PITCH });
        fireEvent.lostPointerCapture(row, { pointerId: 1 });
        fireEvent.pointerMove(root, { pointerId: 1, clientY: 1000 - PITCH * 2 });
        fireEvent.pointerUp(root, { pointerId: 1 });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3');
    });

    it('should let a new press replace one that never started dragging', () => {
        const { container, selected } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        fireEvent.pointerDown(root, { pointerId: 1, clientY: 1000 });
        fireEvent.pointerDown(root, { pointerId: 2, clientY: 1000 });
        fireEvent.pointerMove(root, { pointerId: 2, clientY: 1000 - PITCH });
        fireEvent.pointerUp(root, { pointerId: 2 });
        expect(selected()).toHaveAccessibleName('第 2 首：歌 2');
    });

    it('should neither scroll nor play on a small movement over a row', () => {
        const { option, onPlay, selected } = renderList(view([row(1), row(2)]));
        const target = option('第 2 首：歌 2');
        fireEvent.pointerDown(target, { pointerId: 1, clientY: 600 });
        fireEvent.pointerMove(target, { pointerId: 1, clientY: 600 - (dragThresholdPx - 1) });
        fireEvent.pointerUp(target, { pointerId: 1 });
        fireEvent.click(target);
        expect(onPlay).not.toHaveBeenCalled();
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
    });

    it('should step a row per wheel row and keep the page from scrolling', () => {
        const { container, selected } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        const wheel = createEvent.wheel(root, { deltaY: PITCH * 0.6 });
        fireEvent(root, wheel);
        expect(wheel.defaultPrevented).toBe(true);
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
        fireEvent.wheel(root, { deltaY: PITCH * 0.6 });
        expect(selected()).toHaveAccessibleName('第 2 首：歌 2');
        fireEvent.wheel(root, { deltaY: -1, deltaMode: 1 });
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
    });

    // S-198：Ctrl + 滾輪 / 觸控板 pinch 係縮放：留畀瀏覽器，歌單唔捲
    it('should leave a pinch-zoom wheel to the browser', () => {
        const { container, selected } = renderList(view(LONG, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        const wheel = createEvent.wheel(root, { deltaY: 3, deltaMode: 1, ctrlKey: true });
        fireEvent(root, wheel);
        expect(wheel.defaultPrevented).toBe(false);
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
    });

    // 效能：歌名只喺開歌單時量一次；捲動唔再量字
    it('should not measure titles again while scrolling', () => {
        const measure = vi.fn(estimateTextWidth);
        const { listbox } = renderList(view(LONG, 0), measure);
        const before = measure.mock.calls.length;
        fireEvent.keyDown(listbox(), { key: 'PageDown' });
        fireEvent.keyDown(listbox(), { key: 'ArrowDown' });
        expect(measure.mock.calls.length - before).toBe(0);
    });

    // D39：冇歌嘅專輯：框入面「尚未有歌曲」，冇行，照樣收得返
    it('should show the empty text in the frame for an album without tracks', () => {
        const { container, onClose } = renderList(view([]));
        const empty = container.querySelector('[data-part="arc-empty"]');
        expect(empty).toHaveTextContent('尚未有歌曲');
        expect(empty).toHaveAttribute('x', '384');
        expect(empty).toHaveAttribute('y', '1196');
        expect(empty).toHaveAttribute('font-size', '42');
        expect(screen.queryByRole('listbox')).toBeNull();
        const veil = screen.getByRole('button', { name: '關閉歌單' });
        expect(document.activeElement).toBe(veil);
        fireEvent.keyDown(veil, { key: 'Enter' });
        expect(onClose).toHaveBeenCalledTimes(1);
    });

    // 暗層中間留返唱片壓碟個窿（設計稿第 21 版補一 dimLayer()）：壓碟（play）喺下面照㩒得
    it('should dim the stage with a hole over the record weight', () => {
        renderList(view([row(1)]));
        const shown = screen.getByRole('button', { name: '關閉歌單' });
        expect(shown).toHaveAttribute('fill-rule', 'evenodd');
        expect(shown).toHaveAttribute('opacity', '0.8');
        expect(shown.getAttribute('d')).toContain('a80.4 80.4 0 1 0 160.8 0');
    });

    // 全部都未有音檔：滾輪同方向鍵一樣逐行捲（S-204），但冇嘢播
    it('should still scroll a disc where nothing can play, and play nothing', () => {
        const silent = [row(1, false), row(2, false), row(3, false)];
        const { container, listbox, selected, onPlay } = renderList(view(silent, 0));
        const root = container.querySelector('[data-part="arc-list"]');
        if (!root) throw new Error('no list');
        fireEvent.wheel(root, { deltaY: 1, deltaMode: 1 });
        expect(selected()).toHaveAccessibleName('第 2 首：歌 2（未有音檔）');
        fireEvent.keyDown(listbox(), { key: 'ArrowDown' });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3（未有音檔）');
        fireEvent.keyDown(listbox(), { key: 'Home' });
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1（未有音檔）');
        fireEvent.keyDown(listbox(), { key: 'End' });
        expect(selected()).toHaveAccessibleName('第 3 首：歌 3（未有音檔）');
        fireEvent.keyDown(listbox(), { key: 'Enter' });
        expect(onPlay).not.toHaveBeenCalled();
    });

    it('should play once for a held-down Enter and ignore other keys', () => {
        const { listbox, selected, onPlay } = renderList(view([row(1), row(2)], 0));
        fireEvent.keyDown(listbox(), { key: 'Enter' });
        fireEvent.keyDown(listbox(), { key: 'Enter', repeat: true });
        fireEvent.keyDown(listbox(), { key: 'a' });
        expect(onPlay).toHaveBeenCalledTimes(1);
        expect(selected()).toHaveAccessibleName('第 1 首：歌 1');
    });

    it('should bring the focus back in from outside the stage with Tab and Shift+Tab', () => {
        const outside = document.createElement('button');
        document.body.append(outside);
        const { listbox } = renderList(view([row(1)]));
        const veil = screen.getByRole('button', { name: '關閉歌單' });
        outside.focus();
        fireEvent.keyDown(outside, { key: 'Tab' });
        expect(document.activeElement).toBe(veil);
        outside.focus();
        fireEvent.keyDown(outside, { key: 'Tab', shiftKey: true });
        expect(document.activeElement).toBe(listbox());
        outside.remove();
    });
});

/*
 * D127（設計稿第 21 版 listLayer()、list-open；第 23 版補四冇框）：弧線歌單打開同歌書一樣：暗層淡入、
 * 歌名由中心位置沿弧線展開（每行以碟心做原點，由 --spread = k × stepDeg 轉返原位）。取消由歌單欄飄落（LIST_FLOAT）。
 * `entering` 由 TopGroup 決定（打開嗰陣；減少動態效果時 false）
 */
describe('ArcTrackList opening like the booklet', () => {
    const MANY = Array.from({ length: 12 }, (_, index) => row(index + 1));
    const { disc, arc } = PHONE_LAYOUT;
    const lineOf = (name: string) =>
        screen.getByRole('option', { name }).closest<SVGGElement>('.arc-line');

    it('should fan every row out of the centre along the arc', () => {
        const { container } = renderList(view(MANY), estimateTextWidth, true);
        expect(container.querySelector('[data-part="arc-list"]')).toHaveClass('arc-list--in');
        const focus = lineOf('第 1 首：歌 1');
        expect(focus?.style.getPropertyValue('--spread')).toBe('0deg');
        expect(lineOf('第 2 首：歌 2')?.style.getPropertyValue('--spread')).toBe(
            `${arc.stepDeg}deg`,
        );
        expect(lineOf('第 12 首：歌 12')?.style.getPropertyValue('--spread')).toBe(
            `${-2 * arc.stepDeg}deg`,
        );
        expect(focus?.style.transformOrigin).toBe(`${disc.x}px ${disc.y}px`);
    });

    // 設計稿第 23 版補四：冇框，所以冇框線由壓碟伸出
    it('should open without a frame growing out of the hub', () => {
        const { container } = renderList(view(MANY), estimateTextWidth, true);
        expect(container.querySelector('.arc-frame-motion')).toBeNull();
        expect(container.querySelector('[data-part="arc-frame"]')).toBeNull();
    });

    it('should not replay the opening once the list has settled', () => {
        const { container } = renderList(view(MANY), estimateTextWidth, false);
        expect(container.querySelector('[data-part="arc-list"]')).not.toHaveClass('arc-list--in');
    });

    it('should never float rows down from the column', () => {
        const { container } = renderList(view(MANY), estimateTextWidth, true);
        expect(container.querySelector('.arc-row-float')).toBeNull();
        expect(container.querySelector('[data-part="arc-ghosts"]')).toBeNull();
    });
});
