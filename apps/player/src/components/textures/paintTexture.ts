import { rasterizeSvg } from '../disc/vinylLayerCache';
import { grainTileMarkup } from './grainTile';
import { premulStops } from './premulStops';
import {
    conicStartRad,
    type ConicLayer,
    type DiscTexture,
    type RadialLayer,
    type TextureLayer,
    type TextureSpec,
} from './recipes';
import type { Stops } from './stops';
import { clamp01 } from '../../utils/math';

/** 畫紋理用到嘅 2D context 部分（測試用假嘅記低動作） */
export type TextureContext = Pick<
    CanvasRenderingContext2D,
    | 'createConicGradient'
    | 'createRadialGradient'
    | 'fillRect'
    | 'save'
    | 'restore'
    | 'beginPath'
    | 'arc'
    | 'clip'
    | 'fill'
    | 'fillStyle'
    | 'globalCompositeOperation'
>;

const PNG = 'image/png';
const FULL_CIRCLE_RAD = Math.PI * 2;
/** 裁圓用嘅實色（唔可以沿用最後一層漸變，否則邊位跟漸變變半透明） */
const SOLID = '#000';

/** 預乘色標加落漸變（位置夾喺 0–1） */
const addStops = (gradient: CanvasGradient, stops: Stops) =>
    premulStops(stops).forEach(([color, at]) => gradient.addColorStop(clamp01(at), color));

const circlePath = (ctx: TextureContext, centre: number, r: number) => {
    ctx.beginPath();
    ctx.arc(centre, centre, r, 0, FULL_CIRCLE_RAD);
};

const conicGradient = (ctx: TextureContext, centre: number, layer: ConicLayer) => {
    const gradient = ctx.createConicGradient(conicStartRad(layer.from), centre, centre);
    addStops(gradient, layer.stops);
    return gradient;
};

/** CSS radial-gradient(circle, … px)：色標按最後一個 px 正規化；k = canvas px／預覽 px */
const radialGradient = (ctx: TextureContext, centre: number, k: number, layer: RadialLayer) => {
    const last = layer.stops.at(-1)?.[1] ?? 1;
    const gradient = ctx.createRadialGradient(centre, centre, 0, centre, centre, last * k);
    addStops(
        gradient,
        layer.stops.map(([color, px]) => [color, px / last]),
    );
    return gradient;
};

const paintLayer = (ctx: TextureContext, centre: number, k: number, layer: TextureLayer) => {
    ctx.save();
    if (layer.clip !== undefined) {
        circlePath(ctx, centre, layer.clip * k);
        ctx.clip();
    }
    ctx.fillStyle =
        layer.kind === 'conic'
            ? conicGradient(ctx, centre, layer)
            : radialGradient(ctx, centre, k, layer);
    ctx.fillRect(0, 0, centre * 2, centre * 2);
    ctx.restore();
};

/** 設計稿 texCanvas：由底畫到面，最後裁做圓形 */
export const paintLayers = (ctx: TextureContext, spec: DiscTexture, size: number): void => {
    const centre = size / 2;
    const k = centre / spec.radius;
    spec.layers.forEach((layer) => paintLayer(ctx, centre, k, layer));
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = SOLID;
    circlePath(ctx, centre, centre);
    ctx.fill();
};

/** canvas → PNG object URL（唔用 data URL：長字串唔入 DOM，同 T-131 rasterizeSvg 一樣） */
const canvasUrl = async (canvas: HTMLCanvasElement): Promise<string> => {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, PNG));
    if (!blob) throw new Error('No PNG from the canvas');
    return URL.createObjectURL(blob);
};

const paintDisc = async (spec: DiscTexture, size: number): Promise<string> => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No 2D canvas');
    paintLayers(context, spec, size);
    return canvasUrl(canvas);
};

/**
 * 畫一款紋理（size px 見方），交返圖嘅網址。圓形紋理用 canvas 漸變；幼紋 tile 將 feTurbulence 光柵化一次。
 * 失敗（例如冇 canvas）就 reject，用嘅地方照用平色
 */
export const paintTexture = (spec: TextureSpec, size: number): Promise<string> =>
    spec.kind === 'grain' ? rasterizeSvg(grainTileMarkup(size), size) : paintDisc(spec, size);
