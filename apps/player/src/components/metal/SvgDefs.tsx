import { memo } from 'react';
import { TextureDefs } from '../textures/TextureDefs';
import { DEF } from './defIds';
import { latheWedges } from './lathe';
import { RealGradients } from './RealGradients';
import { SHADOW_LARGE_BLUR, SHADOW_LARGE_MARGIN } from './shadowLarge';

/* 漸層：數值同設計稿 template.html <defs> 一樣 */
const Gradients = () => (
    <>
        <radialGradient id={DEF.dome} cx="34%" cy="28%" r="80%">
            <stop offset="0" stopColor="#fff" stopOpacity=".62" />
            <stop offset=".45" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </radialGradient>
        <linearGradient id={DEF.bevel} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset=".5" stopColor="#bdbdbd" />
            <stop offset="1" stopColor="#787878" />
        </linearGradient>
        <linearGradient id={DEF.cylinder} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7c7c7c" />
            <stop offset=".22" stopColor="#f7f7f7" />
            <stop offset=".55" stopColor="#b3b3b3" />
            <stop offset=".85" stopColor="#8a8a8a" />
            <stop offset="1" stopColor="#5e5e5e" />
        </linearGradient>
        <radialGradient id={DEF.clamp} cx="38%" cy="35%" r="68%">
            <stop offset="0" stopColor="#34353a" />
            <stop offset=".55" stopColor="#17171a" />
            <stop offset="1" stopColor="#070708" />
        </radialGradient>
        <radialGradient id={DEF.ball} cx="38%" cy="30%" r="75%">
            <stop offset="0" stopColor="#f2f3f5" />
            <stop offset="1" stopColor="#5d5f65" />
        </radialGradient>
        <linearGradient id={DEF.sheen} x1="0" y1="0" x2="1" y2="1">
            <stop offset=".3" stopColor="#fff" stopOpacity="0" />
            <stop offset=".47" stopColor="#fff" stopOpacity=".2" />
            <stop offset=".6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        {/* Favourites 碟嘅黑膠（設計稿 gVinyl；T-070） */}
        <radialGradient id={DEF.vinyl} cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#2b2b2b" />
            <stop offset=".55" stopColor="#101010" />
            <stop offset="1" stopColor="#1c1c1c" />
        </radialGradient>
        {/* 凹位邊（設計稿第 25 版 rsSunk）：圓標邊等；做 stroke 用 */}
        <linearGradient id={DEF.sunk} x1=".6" y1="0" x2=".4" y2="1">
            <stop offset="0" stopColor="#000" stopOpacity=".38" />
            <stop offset=".4" stopColor="#000" stopOpacity="0" />
            <stop offset=".7" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#fff" stopOpacity=".9" />
        </linearGradient>
        {/* 舞台底色（DEF.stage）要知舞台高度：StageGradient（StageSvg 入面） */}
    </>
);

/** 車床紋 96 格只砌一次（S-035）：舞台每次 re-render（例如播放進度）都唔使重計 */
const LATHE = latheWedges();

const BLUR_FILTERS = [
    { id: DEF.shadow, deviation: 9, margin: 40 },
    { id: DEF.shadowLarge, deviation: SHADOW_LARGE_BLUR, margin: SHADOW_LARGE_MARGIN },
    { id: DEF.glow, deviation: 7, margin: 60 },
] as const;

/** 共用嘅 SVG 定義：漸層、模糊濾鏡、車床紋。冇 props，包 memo：舞台 re-render 時唔使再 render */
export const SvgDefs = memo(() => (
    <defs>
        <Gradients />
        {BLUR_FILTERS.map(({ id, deviation, margin }) => (
            <filter
                key={id}
                id={id}
                x={`-${margin}%`}
                y={`-${margin}%`}
                width={`${100 + margin * 2}%`}
                height={`${100 + margin * 2}%`}
            >
                <feGaussianBlur stdDeviation={deviation} />
            </filter>
        ))}
        <g id={DEF.lathe}>
            {LATHE.map(({ d, fill }) => (
                <path key={d} d={d} fill={fill} />
            ))}
        </g>
        {/* 擬真材質（CR-019）：紋理圖 rt-…、幼紋、模糊／內陰影濾鏡；自己訂閱，畫好唔使成份 defs re-render */}
        <TextureDefs />
        <RealGradients />
    </defs>
));
SvgDefs.displayName = 'SvgDefs';
