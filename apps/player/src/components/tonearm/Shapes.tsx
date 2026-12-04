import type { ShapeSpec } from './shapes';

/** 照資料畫一串 SVG 元素（次序 = 由底畫到面） */
export const Shapes = ({ list }: { list: readonly ShapeSpec[] }) =>
    list.map(({ tag: Tag, ...attrs }, index) => <Tag key={index} {...attrs} />);
