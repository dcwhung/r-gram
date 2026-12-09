export interface Box {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface Frame {
    width: number;
    height: number;
}

export interface Fit {
    scale: number;
    x: number;
    y: number;
}

const NO_FIT: Fit = { scale: 1, x: 0, y: 0 };

/**
 * 將設計畫面 contain 縮放入量度到嘅範圍（安全區內）並置中（CR-025）。
 * 量度唔到（闊或高係 0）就用設計尺寸；放大唔超過 1（細畫面先縮）
 */
export const rotateFit = (box: Box, frame: Frame): Fit => {
    if (box.width <= 0 || box.height <= 0) return NO_FIT;
    const scale = Math.min(1, box.width / frame.width, box.height / frame.height);
    return {
        scale,
        x: box.x + (box.width - frame.width * scale) / 2,
        y: box.y + (box.height - frame.height * scale) / 2,
    };
};
