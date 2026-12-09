import { render } from '@testing-library/react';
import { cssVars } from './cssVars';

/* CSS 自訂屬性做 React style（A-022） */
describe('cssVars', () => {
    it('should keep the custom properties as they are', () => {
        expect(cssVars({ '--i': 1, '--shift': '12px' })).toEqual({ '--i': 1, '--shift': '12px' });
    });

    it('should reach the element as custom properties', () => {
        const { container } = render(
            <div style={{ ...cssVars({ '--i': 2, '--gap': '4px' }), opacity: 0.5 }} />,
        );
        const style = (container.firstChild as HTMLElement).style;
        expect(style.getPropertyValue('--i')).toBe('2');
        expect(style.getPropertyValue('--gap')).toBe('4px');
        expect(style.opacity).toBe('0.5');
    });

    it('should reject keys without the custom property prefix at compile time', () => {
        // @ts-expect-error：唔係 `--` 開頭
        expect(cssVars({ i: 1 })).toEqual({ i: 1 });
    });
});
