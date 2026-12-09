import { render } from '@testing-library/react';
import type { DialEntry } from '../../app/dialView';
import { orbitTransform } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { DISC_STYLE } from '../disc/discStyle';
import { HeldGhost } from './HeldGhost';

const JUNTOS: DialEntry = {
    albumId: 'juntos',
    key: 'J',
    title: 'Juntos',
    accent: '#6e6e6e',
    coverUrl: 'https://api.example/img/juntos-cover.webp',
    thumbUrl: null,
    face: 'cover',
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
};

const { orbit } = PHONE_LAYOUT;

const renderHeld = () => {
    const { container } = render(
        <svg>
            <HeldGhost layout={PHONE_LAYOUT} entry={JUNTOS} />
        </svg>,
    );
    return container.querySelector<SVGGElement>('[data-part="held-ghost"]');
};

/*
 * T-127（D142；設計稿第 22 版補一 heldGhost()）：㩒細唱片機返去時，手上隻碟由轉盤位置滑去碟疊
 *（左上，字母盤打開時前兩隻碟嘅位）兼淡走；由 CSS 動畫做，終點寫埋喺 inline style
 */
describe('HeldGhost', () => {
    // 第 22 版補三：沿弧線滑走（同碟疊一樣嘅 orbitTransform，keyframes 逐個 function 插值）
    it('should start on the platter at full size, on the orbit', () => {
        expect(renderHeld()?.style.getPropertyValue('--held-from')).toBe(
            orbitTransform(PHONE_LAYOUT, orbit.startDeg, 1),
        );
    });

    it('should end faded out at the stack place two discs back, along the arc', () => {
        const to = orbitTransform(PHONE_LAYOUT, orbit.startDeg - 2 * orbit.stepDeg, orbit.scale);
        const ghost = renderHeld();
        expect(ghost?.style.getPropertyValue('--held-to')).toBe(to);
        expect(ghost?.style.transform).toBe(to);
        expect(ghost?.style.opacity).toBe('0');
    });

    it('should draw the held disc only as a picture', () => {
        const ghost = renderHeld();
        expect(ghost).toHaveAttribute('data-album', 'juntos');
        expect(ghost).toHaveAttribute('aria-hidden', 'true');
        expect(ghost).toHaveAttribute('pointer-events', 'none');
        expect(ghost?.querySelector('[data-part="cover"]')).toHaveAttribute(
            'data-spinning',
            'false',
        );
    });
});
