/*
 * test 用嘅最細圖檔（WebP / PNG / JPEG）：parser 只讀檔頭同結構，唔使真圖像資料。
 * 全部喺呢度砌出嚟，冇下載嘅圖、冇真封面。`seed` 令唔同 test 嘅 bytes 唔同 hash。
 * PNG / JPEG 同 parser 一齊放喺 packages/catalog（S-697），呢度轉出；WebP parser 只喺 Worker
 */
export {
    jpegFrom,
    jpegOf,
    jpegWithoutFrame,
    pngOf,
    pngWithoutIhdr,
    segment,
    sofSegment,
    SOF_BASELINE,
    SOF_PROGRESSIVE,
    textBytes,
} from '../../../packages/catalog/src/image-size/testing/imageBytes';

const ascii = (text: string): number[] => [...text].map((ch) => ch.charCodeAt(0));
const le16 = (value: number): number[] => [value & 0xff, (value >> 8) & 0xff];
const le24 = (value: number): number[] => [...le16(value), (value >> 16) & 0xff];
const le32 = (value: number): number[] => [...le16(value), ...le16(value >>> 16)];

/* ---------- WebP ---------- */

/** 一個 chunk：fourcc + size + payload（單數長度補 1 byte） */
export const chunk = (fourcc: string, payload: number[]): number[] => {
    const padded = payload.length % 2 === 1 ? [...payload, 0] : payload;
    return [...ascii(fourcc), ...le32(payload.length), ...padded];
};

/** RIFF 容器包住幾個 chunk */
export const riffOf = (chunks: number[][]): Uint8Array => {
    const body = chunks.flat();
    return new Uint8Array([...ascii('RIFF'), ...le32(4 + body.length), ...ascii('WEBP'), ...body]);
};

/** frame tag bit 0 = 0 係 keyframe */
const KEY_FRAME_TAG = 0x30;

export const vp8Payload = (width: number, height: number, tag = KEY_FRAME_TAG): number[] => [
    tag,
    0x01,
    0x00,
    0x9d,
    0x01,
    0x2a,
    ...le16(width),
    ...le16(height),
    0,
    0,
];

export const vp8lPayload = (width: number, height: number, seed = 0): number[] => [
    0x2f,
    ...le32((width - 1) | ((height - 1) << 14)),
    seed & 0xff,
];

export const vp8xPayload = (width: number, height: number): number[] => [
    0x10,
    0,
    0,
    0,
    ...le24(width - 1),
    ...le24(height - 1),
];

export const webpVp8 = (width: number, height: number): Uint8Array =>
    riffOf([chunk('VP8 ', vp8Payload(width, height))]);

export const webpVp8l = (width: number, height: number, seed = 0): Uint8Array =>
    riffOf([chunk('VP8L', vp8lPayload(width, height, seed))]);

export const webpVp8x = (width: number, height: number): Uint8Array =>
    riffOf([chunk('VP8X', vp8xPayload(width, height)), chunk('VP8L', vp8lPayload(width, height))]);
