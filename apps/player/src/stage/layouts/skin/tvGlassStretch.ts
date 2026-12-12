/*
 * 拉闊／拉高咗嘅玻璃（預覽 px，原點 = 玻璃左上）：Duo 側板電視（設計稿 iphone-duo tvGlassRealHv）同 HomeView 正面
 * 控制板款電視（home-view tvGlassReal，T-093f）共用。畫面四邊微彎嘅遮罩跟片計；柔光同反光線跟玻璃闊高拉長
 *（手機玻璃 249 × 218.3）：頂兩條、底一條（貼玻璃底）、左邊一條
 */
import { ratio } from '../../../components/svgNumber';
import { type BarrelSpec, TV_SKIN } from './tv';

/** 片（玻璃座標） */
export interface TvPictureBox {
    x: number;
    y: number;
    w: number;
    h: number;
}

/** 畫面四邊微彎嘅遮罩（跟片計） */
const edgeMasks = (picture: TvPictureBox) => {
    const [x0, x1] = [picture.x - 1.7, picture.x + picture.w + 1.3];
    const [y0, y1] = [picture.y - 3.3, picture.y + picture.h + 3.5];
    const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
    const r = ratio;
    return [
        {
            d: `M${r(x0)} ${r(y0)}H${r(x1)}V${r(y0 + 7.4)}Q${r(cx)} ${r(y0)} ${r(x0)} ${r(y0 + 7.4)}z`,
            fill: '#0c0c0d',
        },
        {
            d: `M${r(x0)} ${r(y1)}H${r(x1)}V${r(y1 - 7.6)}Q${r(cx)} ${r(y1 - 0.2)} ${r(x0)} ${r(y1 - 7.6)}z`,
            fill: '#0a0a0b',
        },
        {
            d: `M${r(x0)} ${r(y0)}H${r(x0 + 4.2)}Q${r(x0 + 0.4)} ${r(cy)} ${r(x0 + 4.2)} ${r(y1 - 0.2)}H${r(x0)}z`,
            fill: '#0b0b0c',
        },
        {
            d: `M${r(x1)} ${r(y0)}H${r(x1 - 4.2)}Q${r(x1 - 0.4)} ${r(cy)} ${r(x1 - 4.2)} ${r(y1 - 0.2)}H${r(x1)}z`,
            fill: '#0b0b0c',
        },
    ];
};

interface StretchedGlassSpec {
    /** 玻璃左上（機身座標） */
    at: { x: number; y: number };
    shape: BarrelSpec;
    picture: TvPictureBox;
}

/** 拉長咗嘅玻璃：同手機一樣嘅玻璃材質，形狀、片、遮罩、反光跟新嘅闊高 */
export const stretchedGlass = ({ at, shape, picture }: StretchedGlassSpec) => {
    const phone = TV_SKIN.glass.shape;
    const wide = `scale(${ratio(shape.w / phone.w)} 1)`;
    const tall = `scale(1 ${ratio(shape.h / phone.h)})`;
    const bottomGleam = `translate(0 ${ratio(shape.h - phone.h)}) ${wide}`;
    const gleamTransforms = [wide, wide, bottomGleam, tall];
    return {
        ...TV_SKIN.glass,
        at,
        shape,
        picture,
        edgeMasks: edgeMasks(picture),
        spec: { ...TV_SKIN.glass.spec, transform: wide },
        gleams: TV_SKIN.glass.gleams.map((gleam, i) => ({
            ...gleam,
            transform: gleamTransforms[i],
        })),
    };
};
