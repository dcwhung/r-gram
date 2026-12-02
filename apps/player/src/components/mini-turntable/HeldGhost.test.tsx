import { render } from '@testing-library/react';
import type { DialEntry } from '../../app/dialView';
import { orbitPose } from '../../stage/geometry';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { DISC_STYLE } from '../disc/discStyle';
import { px, ratio } from '../svgNumber';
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
};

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
    it('should start on the platter at full size', () => {
        const { disc } = PHONE_LAYOUT;
        expect(renderHeld()?.style.getPropertyValue('--held-from')).toBe(
            `translate(${disc.x}px, ${disc.y}px) scale(1)`,
        );
    });

    it('should end faded out at the stack place two discs back', () => {
        const pose = orbitPose(PHONE_LAYOUT, -2, true);
        const to = `translate(${px(pose.x)}px, ${px(pose.y)}px) scale(${ratio(pose.r / PHONE_LAYOUT.disc.r)})`;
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
