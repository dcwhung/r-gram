import { render } from '@testing-library/react';
import { Icon, ICON_NAMES } from './Icon';

describe('Icon', () => {
    it('should offer the icons the confirmed design uses', () => {
        expect([...ICON_NAMES].sort()).toEqual([
            'all',
            'heart',
            'info',
            'mv',
            'one',
            'order',
            'shuffle',
            'skipBack',
            'skipNext',
        ]);
    });

    it.each(ICON_NAMES)(
        'should draw the %s icon centred and scaled from its 48-unit grid',
        (name) => {
            const { container } = render(
                <svg>
                    <Icon name={name} cx={112} cy={1380} size={52} color="#262626" />
                </svg>,
            );
            const group = container.querySelector('[data-part="icon"]');
            expect(group).toHaveAttribute('fill', '#262626');
            expect(group?.getAttribute('transform')).toBe(
                'translate(112 1380) translate(-26 -26) scale(1.0833)',
            );
            expect(group?.querySelectorAll('path, circle').length).toBeGreaterThan(0);
        },
    );

    // B-025（S-039）：「有 path」對調兩個 icon 都過：每個名嘅圖用 snapshot 鎖住（設計稿 ICONS），而且兩兩唔同
    const drawing = (name: (typeof ICON_NAMES)[number]) =>
        render(
            <svg>
                <Icon name={name} cx={0} cy={0} size={48} color="#000" />
            </svg>,
        ).container.querySelector('[data-part="icon"]')?.innerHTML;

    it.each(ICON_NAMES)('should draw the %s picture of the design', (name) => {
        expect(drawing(name)).toMatchSnapshot();
    });

    it('should draw a different picture for every icon name', () => {
        expect(new Set(ICON_NAMES.map(drawing)).size).toBe(ICON_NAMES.length);
    });

    // T-140（設計稿第 24 版 ICONS.skipNext／skipBack，用戶 2026-12-04：「icon 要用實心」）：實心雙三角
    it.each([
        ['skipNext', 'M7 12l16 12-16 12zM25 12l16 12-16 12z'],
        ['skipBack', 'M41 12L25 24l16 12zM23 12L7 24l16 12z'],
    ] as const)('should draw %s as two solid triangles', (name, d) => {
        const { container } = render(
            <svg>
                <Icon name={name} cx={0} cy={0} size={48} color="#123456" />
            </svg>,
        );
        const path = container.querySelector('[data-part="icon"] path');
        expect(path).toHaveAttribute('d', d);
        expect(path).not.toHaveAttribute('stroke');
    });
});
