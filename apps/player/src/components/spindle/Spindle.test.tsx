import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { HUB_KIND } from './hubKind';
import { Spindle, type SpindleMode, type SpindleTarget } from './Spindle';

const renderSpindle = (
    mode: SpindleMode,
    progress = 0.25,
    disabled = false,
    target: SpindleTarget | null = null,
) => {
    const onPress = vi.fn();
    const { container } = render(
        <svg>
            <Spindle
                layout={PHONE_LAYOUT}
                mode={mode}
                progress={progress}
                accent="#2f8f57"
                hubKind={HUB_KIND.CLAMP}
                disabled={disabled}
                target={target}
                onPress={onPress}
            />
        </svg>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    return { onPress, part, button: screen.getByRole('button') };
};

/*
 * 唱片夾四個狀態（Functional Spec CR-002「唱片夾同碟」）。T-119 之後只係 CD 開關（第 20 版）；
 * 正式 app 嘅唱片壓碟見 RecordWeight.test.tsx
 */
describe('Spindle with the CD clamp', () => {
    // B-026：focus 圈另畫一個喺唱片夾上面（唔再同唱片夾邊同半徑被遮一半），線粗唔跟舞台縮放
    it('should draw the focus ring above the clamp with a non-scaling stroke', () => {
        const { button, part } = renderSpindle('playing');
        const ring = part('focus-ring');
        expect(button.lastElementChild).toBe(ring);
        expect(ring).toHaveAttribute('vector-effect', 'non-scaling-stroke');
        expect(ring).toHaveAttribute('fill', 'none');
        expect(ring).toHaveAttribute('pointer-events', 'none');
        expect(ring?.getAttribute('r')).toBe(part('hit')?.getAttribute('r'));
    });

    // 設計稿第 19 版 spindle()（B-086 ③）：未揀歌都有 play 圖案（底下壓暗），冇進度圈
    it('should show play on a dark backdrop when no song is chosen', () => {
        const { button, part } = renderSpindle('idle');
        expect(button).toHaveAccessibleName('播放');
        expect(part('play')).not.toBeNull();
        expect(part('play-backdrop')).not.toBeNull();
        expect(part('pause')).toBeNull();
        expect(part('progress')).toBeNull();
    });

    // 設計稿第 23 版補四（owner 2026-12-03）：歌單開住時唱片夾外面冇白圈，▶ 照舊
    it('should show play without a white ring in the track list', () => {
        const { button, part } = renderSpindle('list');
        expect(button).toHaveAccessibleName('播放');
        expect(part('list-ring')).toBeNull();
        expect(part('play')).not.toBeNull();
        expect(part('progress')).toBeNull();
    });

    it('should show the progress ring in the album colour with pause while playing', () => {
        const { button, part } = renderSpindle('playing');
        expect(button).toHaveAccessibleName('暫停');
        expect(part('pause')).not.toBeNull();
        expect(part('play')).toBeNull();
        expect(part('progress')).toHaveAttribute('stroke', '#2f8f57');
    });

    it('should show the progress ring with play while paused', () => {
        const { button, part } = renderSpindle('paused');
        expect(button).toHaveAccessibleName('播放');
        expect(part('play')).not.toBeNull();
        expect(part('progress')).not.toBeNull();
    });

    it('should draw the progress as a share of the ring', () => {
        const { part } = renderSpindle('playing', 0.25);
        const [filled, whole] = (part('progress')?.getAttribute('stroke-dasharray') ?? '')
            .split(' ')
            .map(Number);
        expect((filled ?? 0) / (whole ?? 1)).toBeCloseTo(0.25, 2);
    });

    it.each([-1, 2, Number.NaN])(
        'should keep an out-of-range progress of %d inside the ring',
        (progress) => {
            const { part } = renderSpindle('playing', progress);
            const [filled, whole] = (part('progress')?.getAttribute('stroke-dasharray') ?? '')
                .split(' ')
                .map(Number);
            expect(filled).toBeGreaterThanOrEqual(0);
            expect(filled).toBeLessThanOrEqual(whole ?? 0);
        },
    );

    it('should sit at the centre of the disc and call onPress', async () => {
        const { button, onPress, part } = renderSpindle('idle');
        expect(part('clamp')?.getAttribute('transform')).toBe('translate(940 1196)');
        await userEvent.click(button);
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    // B-088 ③（S-214）：㩒落會播邊首就講埋碟名、歌號同歌名；播緊（㩒 = 暫停）照講「暫停」
    it('should name the album and track that a press would play', () => {
        const target = { album: 'APOLLO-18', no: 3, title: 'Moonwalk' };
        const { button } = renderSpindle('idle', 0, false, target);
        expect(button).toHaveAccessibleName('播放《APOLLO-18》第 3 首：Moonwalk');
    });

    it('should still say pause while playing even with a target', () => {
        const target = { album: 'APOLLO-18', no: 3, title: 'Moonwalk' };
        const { button } = renderSpindle('playing', 0, false, target);
        expect(button).toHaveAccessibleName('暫停');
    });

    // S-073：停用時讀屏講「已停用」，㩒落去冇反應，但仍然 focus 得到
    it('should be marked disabled and ignore presses when disabled', async () => {
        const { button, onPress } = renderSpindle('paused', 0.25, true);
        expect(button).toHaveAttribute('aria-disabled', 'true');
        expect(button).toHaveAttribute('tabindex', '0');
        await userEvent.click(button);
        button.focus();
        await userEvent.keyboard('{Enter}');
        expect(onPress).not.toHaveBeenCalled();
    });
});
