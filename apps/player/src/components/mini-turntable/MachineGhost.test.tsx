import { render } from '@testing-library/react';
import { MINI_ICON, type MiniView } from '../../app/miniView';
import { fitStage } from '../../stage/fitStage';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { StageContext } from '../../stage/StageContext';
import { DISC_STYLE } from '../disc/discStyle';
import { px, ratio } from '../svgNumber';
import { MachineGhost } from './MachineGhost';
import { SWAP_PHASE } from './useMachineSwap';

const MINI: MiniView = {
    shown: false,
    trackId: 'track-1',
    title: '下一位參賽者',
    trackNo: 1,
    albumTitle: '碟名',
    albumYear: 2004,
    paused: false,
    ended: false,
    failed: false,
    armPose: 'playing',
    spinning: false,
    accent: '#2f8f57',
    glow: '#24f96f',
    coverUrl: 'https://api.example/img/komorebi-cover.webp',
    thumbUrl: 'https://api.example/img/komorebi-thumb.webp',
    face: 'cover',
    discStyle: DISC_STYLE.PICTURE_DISC,
    identity: null,
    icon: MINI_ICON.PLAYING,
    iconColour: '#2f8f57',
    origin: {
        accent: '#2f8f57',
        coverUrl: null,
        thumbUrl: null,
        discStyle: DISC_STYLE.VINYL_LABEL,
        identity: null,
    },
};

type Phase = typeof SWAP_PHASE.SHRINKING | typeof SWAP_PHASE.GROWING;

const renderGhost = (phase: Phase, fit = fitStage(0, 0)) => {
    const { container } = render(
        <StageContext.Provider value={fit}>
            <svg>
                <MachineGhost layout={PHONE_LAYOUT} mini={MINI} phase={phase} />
            </svg>
        </StageContext.Provider>,
    );
    const ghost = container.querySelector<SVGGElement>('[data-part="machine-ghost"]');
    return { ghost, part: (name: string) => ghost?.querySelector(`[data-part="${name}"]`) };
};

/*
 * T-127（D142；設計稿第 22 版補一 machineGhost()、miniMachineTransform()）：唱片機替身（轉盤 + 載入嘅碟 + 壓碟，
 * 冇唱臂）由正中縮去細唱片機嘅位置（去），或者倒轉放大返正中（返）。替身喺貼底組：細唱片機喺貼頂組，
 * 高身手機兩組之間多咗 extraUnits，所以終點要向上移返咁多
 */
describe('MachineGhost', () => {
    it('should draw the platter, the loaded disc and the record weight without a tonearm', () => {
        const { part } = renderGhost(SWAP_PHASE.SHRINKING);
        expect(part('spindle-pin')).not.toBeNull();
        expect(part('disc-art')).toHaveAttribute('data-style', DISC_STYLE.PICTURE_DISC);
        expect(part('weight')).not.toBeNull();
        expect(part('arm')).toBeNull();
        expect(part('cover')).toHaveAttribute('data-spinning', 'false');
    });

    it('should only be a picture: no pointer, not read', () => {
        const { ghost } = renderGhost(SWAP_PHASE.GROWING);
        expect(ghost).toHaveAttribute('pointer-events', 'none');
        expect(ghost).toHaveAttribute('aria-hidden', 'true');
    });

    // k = 120 / 716；translate(898 − 940k, 322 − 1196k)（CR-026：MINI.x 898），同細唱片機嘅 mini-machine 一樣
    it('should end the shrink at the mini turntable on a 9:16 screen', () => {
        const { ghost } = renderGhost(SWAP_PHASE.SHRINKING);
        expect(ghost).toHaveAttribute('data-direction', SWAP_PHASE.SHRINKING);
        expect(ghost?.style.getPropertyValue('--ghost-mini')).toBe(
            'translate(740.5px, 121.6px) scale(0.1676)',
        );
        expect(ghost?.style.transform).toBe('translate(740.5px, 121.6px) scale(0.1676)');
    });

    it('should lift the mini position by the extra height of a tall screen', () => {
        const fit = fitStage(393, 852);
        const k = PHONE_LAYOUT.miniTurntable.r / PHONE_LAYOUT.platter.r;
        const y = px(PHONE_LAYOUT.miniTurntable.y - fit.extraUnits - PHONE_LAYOUT.disc.y * k);
        expect(fit.extraUnits).toBeGreaterThan(0);
        const { ghost } = renderGhost(SWAP_PHASE.SHRINKING, fit);
        expect(ghost?.style.getPropertyValue('--ghost-mini')).toBe(
            `translate(740.5px, ${y}px) scale(${ratio(k)})`,
        );
    });

    // 返去：由細唱片機放大返原位（終點 = 冇 transform）
    it('should end the growth at the big machine', () => {
        const { ghost } = renderGhost(SWAP_PHASE.GROWING);
        expect(ghost).toHaveAttribute('data-direction', SWAP_PHASE.GROWING);
        expect(ghost?.style.transform).toBe('none');
    });
});
