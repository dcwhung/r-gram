import { render } from '@testing-library/react';
import {
    blurFilterId,
    createFilterRegistry,
    type FilterRegistry,
    insetFilterId,
    type InsetSpec,
    useBlurFilter,
    useInsetFilter,
} from './realFilters';
import { RealFilterDefs } from './RealFilterDefs';

const ICON_INSET: InsetSpec = { dx: 0, dy: 0.6, blur: 0.6, color: '#000000', opacity: 0.5 };

/* 設計稿 realBlur()、realInset()：同一組數只放一個濾鏡入共用 defs，用到先加（懶建） */
describe('filter ids', () => {
    it('should name a blur by its deviation, one decimal', () => {
        expect(blurFilterId(4)).toBe('rsb-4');
        expect(blurFilterId(2.54)).toBe('rsb-2_5');
    });

    it('should name an inset shadow by its numbers and colour', () => {
        expect(insetFilterId(ICON_INSET)).toBe('rsi-0-0_6-0_6-0_5-000000');
        expect(insetFilterId({ ...ICON_INSET, dx: -1.2 })).toBe('rsi-m1_2-0_6-0_6-0_5-000000');
    });
});

describe('createFilterRegistry', () => {
    it('should keep one filter per id and the same list when nothing new is added', () => {
        const registry = createFilterRegistry();
        registry.addBlur(2.5);
        const first = registry.list();
        registry.addBlur(2.5);
        expect(registry.list()).toBe(first);
        registry.addInset(ICON_INSET);
        expect(registry.list()).toHaveLength(2);
    });
});

const Part = ({ registry }: { registry: FilterRegistry }) => (
    <>
        <circle r={4} filter={useBlurFilter(2.5, registry)} />
        <path d="M0 0" filter={useInsetFilter(ICON_INSET, registry)} />
    </>
);

const renderParts = (count: number) => {
    const registry = createFilterRegistry();
    const { container } = render(
        <svg>
            <defs>
                <RealFilterDefs registry={registry} />
            </defs>
            {Array.from({ length: count }, (_, i) => (
                <Part key={i} registry={registry} />
            ))}
        </svg>,
    );
    return container.querySelector('svg') as SVGSVGElement;
};

describe('RealFilterDefs', () => {
    it('should add a blur filter to the shared defs the first time a part uses it', () => {
        const svg = renderParts(2);
        expect(svg.querySelector('circle')).toHaveAttribute('filter', 'url(#rsb-2_5)');
        const blurs = svg.querySelectorAll('filter#rsb-2_5');
        expect(blurs).toHaveLength(1);
        expect(blurs[0]).toHaveAttribute('x', '-50%');
        expect(blurs[0]).toHaveAttribute('width', '200%');
        expect(blurs[0]?.querySelector('feGaussianBlur')).toHaveAttribute('stdDeviation', '2.5');
    });

    it('should build an inset shadow that only draws inside the shape', () => {
        const svg = renderParts(1);
        const id = insetFilterId(ICON_INSET);
        expect(svg.querySelector('path')).toHaveAttribute('filter', `url(#${id})`);
        const filter = svg.querySelector(`filter#${id}`);
        expect(filter?.querySelector('feFuncA')).toHaveAttribute('tableValues', '1 0');
        expect(filter?.querySelector('feGaussianBlur')).toHaveAttribute('stdDeviation', '0.3');
        expect(filter?.querySelector('feOffset')).toHaveAttribute('dy', '0.6');
        expect(filter?.querySelector('feFlood')).toHaveAttribute('flood-color', '#000000');
        expect(filter?.querySelector('feFlood')).toHaveAttribute('flood-opacity', '0.5');
        const composites = filter?.querySelectorAll('feComposite') ?? [];
        expect([...composites].map((node) => node.getAttribute('in2'))).toEqual([
            'shade',
            'SourceAlpha',
        ]);
    });
});
