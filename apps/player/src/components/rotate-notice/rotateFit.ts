import { ROTATE_NOTICE_LAYOUT as L } from '../../stage/layouts/rotateNotice';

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

export interface FitInput {
    /** 成個畫面 */
    screen: Frame;
    /** 避開安全區之後嘅範圍（畫面座標） */
    safe: Box;
}

/**
 * 設計框入面要避開安全區嘅部分：右邊資訊（專輯圖起）同底部提示。左邊唱片機係裝飾，可以伸入安全區
 *（用戶 2026-12-09 真機：成個框塞入安全區會縮到 0.87）
 */
export const CONTENT = {
    left: L.info.left,
    right: L.frame.width - L.info.right,
    top: 0,
    bottom: L.frame.height - L.info.hintBottom,
} as const;

const NO_FIT: Fit = { scale: 1, x: 0, y: 0 };

/** 置中；超出安全區就推返入去（`low`、`high` 係設計框起點嘅可用範圍） */
const place = (centred: number, low: number, high: number): number =>
    Math.min(Math.max(centred, low), Math.max(low, high));

const scaleFor = ({ screen, safe }: FitInput, frame: Frame): number =>
    Math.min(
        1,
        screen.width / frame.width,
        screen.height / frame.height,
        safe.width / (CONTENT.right - CONTENT.left),
        safe.height / (CONTENT.bottom - CONTENT.top),
    );

/**
 * 設計框縮放同位置（CR-025）：設計框要放得入畫面，資訊同提示要喺安全區入面；唔使縮就唔縮，
 * 喺畫面置中，資訊撞安全區先推返入去。量度唔到（畫面冇尺寸）就用設計尺寸
 */
export const rotateFit = (input: FitInput, frame: Frame): Fit => {
    const { screen, safe } = input;
    if (screen.width <= 0 || screen.height <= 0) return NO_FIT;
    const scale = scaleFor(input, frame);
    const x = place(
        (screen.width - frame.width * scale) / 2,
        safe.x - CONTENT.left * scale,
        safe.x + safe.width - CONTENT.right * scale,
    );
    const y = place(
        (screen.height - frame.height * scale) / 2,
        safe.y - CONTENT.top * scale,
        safe.y + safe.height - CONTENT.bottom * scale,
    );
    return { scale, x, y };
};
