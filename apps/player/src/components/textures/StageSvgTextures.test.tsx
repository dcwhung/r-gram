import { render } from '@testing-library/react';
import { fitStage } from '../../stage/fitStage';
import { StageContext } from '../../stage/StageContext';
import { StageSvg } from '../../stage/StageSvg';
import { DEF } from '../metal/defIds';
import { TEXTURE_NAMES } from './recipes';
import { textureDefId } from './textureIds';

const FIT = fitStage(393, 852, { top: 59, bottom: 34 });

const renderStage = () =>
    render(
        <StageContext.Provider value={FIT}>
            <StageSvg top={<g />} bottom={<g />} />
        </StageContext.Provider>,
    ).container.querySelector('svg') as SVGSVGElement;

/* T-141：舞台嘅共用 defs 有齊紋理、幼紋；底色上面蓋一層幼紋（延伸到螢幕邊，同底色一樣） */
describe('StageSvg textures', () => {
    it('should hold every texture and the grain pattern in the shared defs', () => {
        const svg = renderStage();
        TEXTURE_NAMES.forEach((name) =>
            expect(svg.querySelector(`defs #${textureDefId(name)}`)).not.toBeNull(),
        );
        expect(svg.querySelector(`defs pattern#${DEF.grain}`)).not.toBeNull();
    });

    it('should lay the grain right over the stage background, over the same span', () => {
        const svg = renderStage();
        const [background, grain] = svg.querySelectorAll(':scope > rect');
        expect(background).toHaveAttribute('fill', `url(#${DEF.stage})`);
        expect(grain).toHaveAttribute('fill', `url(#${DEF.grain})`);
        expect(grain?.getAttribute('y')).toBe(background?.getAttribute('y'));
        expect(grain?.getAttribute('height')).toBe(background?.getAttribute('height'));
    });
});
