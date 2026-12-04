import { ARM_PAINT_NAMES, armDefId } from './armDefIds';
import { ARM_PAINT_SPECS, type ArmPaintSpec } from './armPaints';
import { Shapes } from './Shapes';

const Stops = ({ stops }: { stops: Extract<ArmPaintSpec, { stops: unknown }>['stops'] }) =>
    stops.map(([offset, color]) => <stop key={offset} offset={offset} stopColor={color} />);

const Paint = ({ id, spec }: { id: string; spec: ArmPaintSpec }) => {
    if (spec.kind === 'pattern') {
        const { width, height, shapes } = spec;
        return (
            <pattern id={id} width={width} height={height} patternUnits="userSpaceOnUse">
                <Shapes list={shapes} />
            </pattern>
        );
    }
    if (spec.kind === 'radial') {
        const { cx, cy, r, stops } = spec;
        return (
            <radialGradient id={id} cx={cx} cy={cy} r={r}>
                <Stops stops={stops} />
            </radialGradient>
        );
    }
    const { x1, y1, x2, y2, stops } = spec;
    return (
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={x1} y1={y1} x2={x2} y2={y2}>
            <Stops stops={stops} />
        </linearGradient>
    );
};

/** 擬真唱臂用嘅漸層同 pattern（共用 defs 入面，成頁一次） */
export const ArmDefs = () =>
    ARM_PAINT_NAMES.map((name) => (
        <Paint key={name} id={armDefId(name)} spec={ARM_PAINT_SPECS[name]} />
    ));
