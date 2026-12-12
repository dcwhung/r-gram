import { render } from '@testing-library/react';
import type { StageMode } from '../../stage/deviceClass';
import { PHONE_LAYOUT } from '../../stage/layouts';
import { DUO_PANE } from '../../stage/layouts/duoPane';
import { SPLIT_PRELOAD } from '../../stage/layouts/duoSplit';
import { Stage } from '../../stage/Stage';
import type { PreloadLayout } from '../../stage/layouts';
import { FlagCanvas } from './FlagCanvas';
import type { FlagScene } from './flagScene';
import { useFlagAnimation } from './useFlagAnimation';

vi.mock('./useFlagAnimation', () => ({ useFlagAnimation: vi.fn(() => 'still') }));

const setViewport = (width: number, height: number) => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: height });
};

/** 旗幟收到嘅畫面（設計單位）同 logo 位 */
const sceneOf = (mode: StageMode, preload: PreloadLayout): FlagScene => {
    render(
        <Stage mode={mode}>
            <FlagCanvas preload={preload} />
        </Stage>,
    );
    const calls = vi.mocked(useFlagAnimation).mock.calls;
    const scene = calls[calls.length - 1]?.[1];
    if (!scene) throw new Error('no flag scene');
    return scene;
};

/*
 * W-171（T-166b 交落）：旗幟嘅畫面高度（透視中心）跟舞台嘅設計高度（heightUnits − extraUnits），
 * 唔再一律當 1920：闔上・直 1552、打開・橫 755；手機照舊 1920 + 多出嚟嘅高度
 */
describe('FlagCanvas stage height', () => {
    afterEach(() => vi.mocked(useFlagAnimation).mockClear());

    it('should keep the phone screen at 1920 plus the extra height', () => {
        setViewport(360, 800);
        const extra = 800 / (360 / 1080) - 1920;
        expect(sceneOf('portrait', PHONE_LAYOUT.preload).screen.height).toBeCloseTo(1920 + extra);
    });

    it.each([
        ['closed', 426, 612, DUO_PANE.preload, 1552],
        ['split', 876, 612, SPLIT_PRELOAD, 755],
    ] as const)(
        'should give the %s stage its own height',
        (mode, width, height, preload, units) => {
            setViewport(width, height);
            expect(sceneOf(mode, preload).screen.height).toBeCloseTo(units);
        },
    );

    it('should drop the logo by half the extra height on a taller closed Duo', () => {
        setViewport(466, 678);
        const extra = 678 / (466 / 1080) - 1552;
        const scene = sceneOf('closed', DUO_PANE.preload);
        expect(scene.screen.height).toBeCloseTo(1552 + extra);
        const { logo, flag } = DUO_PANE.preload;
        expect(scene.logo.y).toBeCloseTo(logo.y + extra / 2 - flag.y);
    });
});
