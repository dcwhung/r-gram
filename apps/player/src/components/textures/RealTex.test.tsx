import { render } from '@testing-library/react';
import { RealTex } from './RealTex';
import { textureHref } from './textureIds';

/* 設計稿 realTex()：零件用 <use> 引用共用 defs 嘅紋理（單位圓），唔係每件各自內嵌 data URL */
describe('RealTex', () => {
    it('should place the shared texture on a circle by translate and scale', () => {
        const { container } = render(
            <svg>
                <RealTex name="alu" cx={120.04} cy={-33.27} r={16.3} />
            </svg>,
        );
        const use = container.querySelector('use');
        expect(use).toHaveAttribute('href', '#rt-alu');
        expect(use).toHaveAttribute('transform', 'translate(120 -33.3) scale(16.3)');
        expect(container.innerHTML).not.toContain('data:');
        expect(container.querySelector('image')).toBeNull();
    });

    it('should point at the texture id in the shared defs', () => {
        expect(textureHref('vinyl')).toBe('#rt-vinyl');
        expect(textureHref('knurl')).toBe('#rt-knurl');
    });
});
