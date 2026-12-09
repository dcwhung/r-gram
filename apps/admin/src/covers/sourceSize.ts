/*
 * 封面來源 decode 之前先由檔頭讀闊高（backlog B-092 ④，review S-229）：decode 一張 8000 px 以上嘅圖會食好多記憶體
 *（手機 Safari 會直接 crash），所以檔頭講明太大就唔 decode。來源只會係 cover.jpg｜png（PNG、JPEG 檔頭 parser
 * 喺 packages/catalog，同 Worker 上載檢查共用）；認唔到或者檔頭唔合規 = 唔知，交返 decode 判斷（同之前一樣）
 */
import {
    InvalidImageError,
    parseJpeg,
    parsePng,
    PNG_SIGNATURE,
    type ImageSize,
} from '@r-gram/catalog';

const JPEG_START = [0xff, 0xd8] as const;

const startsWith = (bytes: Uint8Array, prefix: readonly number[]): boolean =>
    prefix.every((byte, index) => bytes[index] === byte);

const parserOf = (bytes: Uint8Array) => {
    if (startsWith(bytes, PNG_SIGNATURE)) return parsePng;
    if (startsWith(bytes, JPEG_START)) return parseJpeg;
    return undefined;
};

/** 檔頭嘅闊高；唔係 PNG／JPEG 或者讀唔到 = undefined */
export const headerSize = async (source: Blob): Promise<ImageSize | undefined> => {
    const bytes = new Uint8Array(await source.arrayBuffer());
    const parse = parserOf(bytes);
    try {
        return parse?.(bytes);
    } catch (error) {
        if (error instanceof InvalidImageError) return undefined;
        throw error;
    }
};
