/*
 * 假媒體檔（純 Node，唔使檔案）：單色 PNG 封面、靜音 WAV。夠細、可重現，E2E 唔使入 repo 嘅二進制檔。
 */
import { deflateSync } from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BIT_DEPTH = 8;
const COLOUR_TYPE_RGB = 2;
/** 每行開頭嘅 filter byte（0 = 冇 filter） */
const FILTER_NONE = 0;
const HEX_RADIX = 16;
const BYTE_MASK = 0xff;
const BITS_PER_BYTE = 8;
/** PNG chunk 嘅 length 同 CRC 各佔 4 byte（UInt32 big-endian） */
const UINT32_BYTES = 4;

/** IHDR data 嘅 byte offset（PNG spec §11.2.2）：width、height、bit depth、colour type，其後 3 byte 全部 0 */
const IHDR = {
    bytes: 13,
    width: 0,
    height: 4,
    bitDepth: 8,
    colourType: 9,
} as const;

/** CRC-32（PNG chunk 用；IEEE 多項式） */
const CRC_POLY = 0xedb88320;
const CRC_BITS = 8;
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < CRC_BITS; k += 1) c = c & 1 ? CRC_POLY ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
});
const crc32 = (bytes: Buffer): number => {
    let crc = 0xffffffff;
    for (const byte of bytes) crc = (CRC_TABLE[(crc ^ byte) & BYTE_MASK] ?? 0) ^ (crc >>> CRC_BITS);
    return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type: string, data: Buffer): Buffer => {
    const length = Buffer.alloc(UINT32_BYTES);
    length.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
    const crc = Buffer.alloc(UINT32_BYTES);
    crc.writeUInt32BE(crc32(body));
    return Buffer.concat([length, body, crc]);
};

/** `#rrggbb` → 三個 byte */
const rgbOf = (hex: string): Buffer => Buffer.from(hex.replace('#', ''), 'hex');

/** 正方形單色 PNG（`side` × `side`，`colour` = `#rrggbb`） */
export const solidPng = (side: number, colour: string): Buffer => {
    const header = Buffer.alloc(IHDR.bytes);
    header.writeUInt32BE(side, IHDR.width);
    header.writeUInt32BE(side, IHDR.height);
    header.writeUInt8(BIT_DEPTH, IHDR.bitDepth);
    header.writeUInt8(COLOUR_TYPE_RGB, IHDR.colourType);
    const rgb = rgbOf(colour);
    const row = Buffer.concat([Buffer.from([FILTER_NONE]), ...Array(side).fill(rgb)]);
    const pixels = deflateSync(Buffer.concat(Array<Buffer>(side).fill(row)));
    return Buffer.concat([
        PNG_SIGNATURE,
        chunk('IHDR', header),
        chunk('IDAT', pixels),
        chunk('IEND', Buffer.alloc(0)),
    ]);
};

const SAMPLE_RATE = 8000;
const BITS_PER_SAMPLE = 16;
const BYTES_PER_SAMPLE = BITS_PER_SAMPLE / BITS_PER_BYTE;
const CHANNELS = 1;
const WAV_HEADER_BYTES = 44;
/** RIFF 大細 = 成個檔減開頭 "RIFF" 同大細本身（8 byte） */
const RIFF_PREAMBLE_BYTES = 8;
/** 標準 44 byte PCM WAV header 嘅欄位 byte offset */
const WAV = {
    riff: 0,
    riffSize: 4,
    waveFmt: 8,
    fmtSize: 16,
    format: 20,
    channels: 22,
    sampleRate: 24,
    byteRate: 28,
    blockAlign: 32,
    bitsPerSample: 34,
    data: 36,
    dataSize: 40,
} as const;
const FMT_CHUNK_BYTES = 16;
const FORMAT_PCM = 1;

/** 靜音 PCM WAV（單聲道 16-bit），長 `seconds` 秒 */
export const silentWav = (seconds: number): Buffer => {
    const dataBytes = Math.round(seconds * SAMPLE_RATE) * BYTES_PER_SAMPLE * CHANNELS;
    const wav = Buffer.alloc(WAV_HEADER_BYTES + dataBytes);
    wav.write('RIFF', WAV.riff, 'ascii');
    wav.writeUInt32LE(WAV_HEADER_BYTES - RIFF_PREAMBLE_BYTES + dataBytes, WAV.riffSize);
    wav.write('WAVEfmt ', WAV.waveFmt, 'ascii');
    wav.writeUInt32LE(FMT_CHUNK_BYTES, WAV.fmtSize);
    wav.writeUInt16LE(FORMAT_PCM, WAV.format);
    wav.writeUInt16LE(CHANNELS, WAV.channels);
    wav.writeUInt32LE(SAMPLE_RATE, WAV.sampleRate);
    wav.writeUInt32LE(SAMPLE_RATE * BYTES_PER_SAMPLE * CHANNELS, WAV.byteRate);
    wav.writeUInt16LE(BYTES_PER_SAMPLE * CHANNELS, WAV.blockAlign);
    wav.writeUInt16LE(BITS_PER_SAMPLE, WAV.bitsPerSample);
    wav.write('data', WAV.data, 'ascii');
    wav.writeUInt32LE(dataBytes, WAV.dataSize);
    return wav;
};

/** 色相一圈（度）；catalog.ts 用嚟平均分每隻碟嘅色 */
export const HUE_TURN = 360;
const SATURATION = 0.55;
const LIGHTNESS = 0.45;
const HUE_SECTOR = 60;

/** HSL（固定飽和度、亮度）→ `#rrggbb`：每隻碟一隻分得開嘅色 */
export const hueColour = (hue: number): string => {
    const chroma = (1 - Math.abs(2 * LIGHTNESS - 1)) * SATURATION;
    const sector = (hue % HUE_TURN) / HUE_SECTOR;
    const x = chroma * (1 - Math.abs((sector % 2) - 1));
    const order = [
        [chroma, x, 0],
        [x, chroma, 0],
        [0, chroma, x],
        [0, x, chroma],
        [x, 0, chroma],
        [chroma, 0, x],
    ][Math.floor(sector)] ?? [0, 0, 0];
    const m = LIGHTNESS - chroma / 2;
    const hex = order.map((v) =>
        Math.round((v + m) * BYTE_MASK)
            .toString(HEX_RADIX)
            .padStart(2, '0'),
    );
    return `#${hex.join('')}`;
};
