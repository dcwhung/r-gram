import { PHONE_MAX_SHORT_SIDE_PX } from '../../stage/deviceClass';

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
 * 放得入：闊、高邊樣緊用邊樣。手機高度（≤ PHONE_MAX_SHORT_SIDE_PX）唔放大（設計框就係手機大細）；
 * 再高嘅（電腦、平板）放大填滿（B-145，用戶 2026-12-14「放大填滿」）
 */
const containScale = (size: Frame, frame: Frame): number => {
    const largest = size.height > PHONE_MAX_SHORT_SIDE_PX ? Infinity : 1;
    return Math.min(largest, size.width / frame.width, size.height / frame.height);
};

/**
 * 右邊資訊同提示（CR-025）：設計框 contain 縮放入安全區並置中，避開 Dynamic Island 同主畫面橫條。
 * 量度唔到（闊或高係 0）就用設計尺寸
 */
export const rotateFit = (box: Box, frame: Frame): Fit => {
    if (box.width <= 0 || box.height <= 0) return NO_FIT;
    const scale = containScale(box, frame);
    return {
        scale,
        x: box.x + (box.width - frame.width * scale) / 2,
        y: box.y + (box.height - frame.height * scale) / 2,
    };
};

/** 左邊唱片機：純裝飾，可以伸入安全區，只按成個畫面縮（用戶 2026-12-09 真機） */
export const screenScale = (screen: Frame, frame: Frame): number =>
    screen.width <= 0 || screen.height <= 0 ? 1 : containScale(screen, frame);
