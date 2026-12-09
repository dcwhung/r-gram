import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { spindleHitRadius } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { px, ratio } from '../svgNumber';
import { Spindle, type SpindleMode } from './Spindle';

const ACCENT = '#2f8f57';
const { disc, weight } = PHONE_LAYOUT;
/** 壓碟半徑：碟半徑 700 × 0.112 ≈ 78 */
const R = disc.r * weight.radius;
const ICON = R * weight.inlay;

const renderWeight = (mode: SpindleMode, progress = 0.25) => {
    const onPress = vi.fn();
    const { container } = render(
        <svg>
            <Spindle
                layout={PHONE_LAYOUT}
                mode={mode}
                progress={progress}
                accent={ACCENT}
                target={null}
                onPress={onPress}
            />
        </svg>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    return { onPress, part, button: screen.getByRole('button') };
};

/*
 * T-119（Functional Spec D124；設計稿第 21 版補一 recordWeight()、weightFace()）：黑膠嘅唱片機中間
 * 係鋼中軸 + 車床鋁唱片壓碟，▶ ❚❚ 同進度圈喺壓碟上；四個狀態同唱片夾一樣，感應範圍同 focus 不變
 */
describe('Spindle with the record weight', () => {
    /* CR-019 T-145（D172；設計稿第 25 版 recordWeightReal()）：拉絲鋁 → 滾花 → 倒角 → 黑色嵌片 */
    it('should draw a brushed-aluminium weight with a knurled ring, a bevel and a dark inlay', () => {
        const { part } = renderWeight('idle');
        const use = (name: string) => part(name)?.querySelector('use');
        expect(part('weight')).toHaveAttribute('transform', 'translate(940 1196)');
        expect(part('clamp')).toBeNull();
        expect(use('weight-side')).toHaveAttribute('href', '#rt-shadeAlu');
        expect(use('weight-side')?.getAttribute('transform')).toContain(`scale(${ratio(R)})`);
        expect(use('weight-knurl')).toHaveAttribute('href', '#rt-knurl');
        expect(use('weight-knurl')?.getAttribute('transform')).toContain(
            `scale(${ratio((25 * R) / 28.5)})`,
        );
        expect(part('weight')?.querySelector('[fill="url(#rs-bevel-weight)"]')).toHaveAttribute(
            'r',
            String(px((20 * R) / 28.5)),
        );
        expect(part('weight-inlay')).toHaveAttribute('r', String(px(ICON)));
        expect(part('weight-inlay')).toHaveAttribute('fill', 'url(#rs-inlay)');
        expect(part('weight')?.innerHTML).not.toContain('data:');
    });

    it('should drop the shadow of the weight to the bottom left', () => {
        const drop = renderWeight('idle').part('hub-shadow')?.querySelector('circle');
        expect(Number(drop?.getAttribute('cx'))).toBeLessThan(0);
        expect(Number(drop?.getAttribute('cy'))).toBeGreaterThan(0);
    });

    it('should show play without a backdrop when no song is chosen', () => {
        const { button, part } = renderWeight('idle');
        expect(button).toHaveAccessibleName('播放');
        expect(part('play')).not.toBeNull();
        expect(part('play-backdrop')).toBeNull();
        expect(part('progress')).toBeNull();
        expect(part('pause')).toBeNull();
    });

    // 設計稿第 23 版補四（owner 2026-12-03）：歌單開住時壓碟外面冇白圈，▶ 照舊（嵌片 × 0.9）
    it('should show play without a white ring in the track list', () => {
        const { part } = renderWeight('list');
        expect(part('list-ring')).toBeNull();
        expect(part('play')?.getAttribute('d')).toContain(`L${px(ICON * 0.9 * 0.62)} 0`);
        expect(part('progress')).toBeNull();
    });

    it('should show the album-colour progress ring on the weight with pause while playing', () => {
        const { button, part } = renderWeight('playing');
        expect(button).toHaveAccessibleName('暫停');
        expect(part('progress')).toHaveAttribute('stroke', ACCENT);
        expect(part('progress')).toHaveAttribute('r', String(px(R * weight.ring)));
        expect(part('progress')).toHaveAttribute('stroke-width', String(px(R * weight.ringWidth)));
        expect(part('progress-track')).toHaveAttribute('stroke', '#000');
        expect(part('pause')?.querySelector('rect')).toHaveAttribute(
            'width',
            String(px(ICON * 0.26)),
        );
        expect(part('play')).toBeNull();
    });

    it('should show the progress ring with play while paused', () => {
        const { part } = renderWeight('paused', 0.5);
        const [filled, whole] = (part('progress')?.getAttribute('stroke-dasharray') ?? '')
            .split(' ')
            .map(Number);
        expect((filled ?? 0) / (whole ?? 1)).toBeCloseTo(0.5, 2);
        expect(part('play')).not.toBeNull();
    });

    it('should keep the touch area and drop the shadow of the weight', async () => {
        const { button, onPress, part } = renderWeight('idle');
        expect(part('hit')).toHaveAttribute('r', String(px(spindleHitRadius(PHONE_LAYOUT))));
        expect(part('hub-shadow')?.querySelector('circle')).toHaveAttribute('r', String(px(R)));
        await userEvent.click(button);
        expect(onPress).toHaveBeenCalledTimes(1);
    });
});
