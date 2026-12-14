import { render } from '@testing-library/react';
import { DEF, ref } from '../metal/defIds';
import { RotateSvg } from './RotateSvg';

/** 電腦（B-145 放大之後）：畫面闊過設計舞台 1080 */
const DESKTOP = { width: 1280, height: 1024, scale: 1280 / 844 };

describe('RotateSvg', () => {
    it('should spread the paper grain across the whole screen width (W-179)', () => {
        const { container } = render(
            <RotateSvg {...DESKTOP} view={null} pose="parked" slot="centre" />,
        );
        const grain = container.querySelector(`rect[fill="${ref(DEF.grain)}"]`);
        expect(grain).toHaveAttribute('width', String(DESKTOP.width));
    });
});
