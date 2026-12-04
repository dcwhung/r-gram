import { px } from '../svgNumber';
import {
    type FilterRegistry,
    type RealFilter,
    SHARED_FILTERS,
    useRealFilters,
} from './realFilters';

/** 模糊濾鏡嘅範圍：形狀四邊各加 50%（設計稿 realBlur） */
const BLUR_REGION = { at: '-50%', size: '200%' } as const;
/** 內陰影只喺形狀入面，四邊各加 10%（設計稿 realInset） */
const INSET_REGION = { at: '-10%', size: '120%' } as const;
/** CSS box-shadow 嘅 blur 係 stdDeviation 兩倍 */
const BLUR_PER_DEVIATION = 2;

const BlurFilter = ({ id, std }: Extract<RealFilter, { kind: 'blur' }>) => (
    <filter
        id={id}
        x={BLUR_REGION.at}
        y={BLUR_REGION.at}
        width={BLUR_REGION.size}
        height={BLUR_REGION.size}
    >
        <feGaussianBlur stdDeviation={std} />
    </filter>
);

/** 反轉 alpha（形狀外面）→ 模糊、移位 → 上色 → 只留形狀入面 */
const InsetFilter = (filter: Extract<RealFilter, { kind: 'inset' }>) => (
    <filter
        id={filter.id}
        x={INSET_REGION.at}
        y={INSET_REGION.at}
        width={INSET_REGION.size}
        height={INSET_REGION.size}
    >
        <feComponentTransfer in="SourceAlpha">
            <feFuncA type="table" tableValues="1 0" />
        </feComponentTransfer>
        <feGaussianBlur stdDeviation={px(filter.blur / BLUR_PER_DEVIATION)} />
        <feOffset dx={filter.dx} dy={filter.dy} result="shade" />
        <feFlood floodColor={filter.color} floodOpacity={filter.opacity} />
        <feComposite in2="shade" operator="in" />
        <feComposite in2="SourceAlpha" operator="in" />
    </filter>
);

/** 零件用過嘅模糊同內陰影濾鏡（喺共用 defs 入面） */
export const RealFilterDefs = ({ registry = SHARED_FILTERS }: { registry?: FilterRegistry }) => (
    <>
        {useRealFilters(registry).map((filter) =>
            filter.kind === 'blur' ? (
                <BlurFilter key={filter.id} {...filter} />
            ) : (
                <InsetFilter key={filter.id} {...filter} />
            ),
        )}
    </>
);
