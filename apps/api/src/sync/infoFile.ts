/*
 * 同步：讀資料夾嘅 `info.txt`（Functional Spec D68；Technical Spec「同步嘅設計」、「安全設計 → 讀媒體 bucket」）。
 * 幾個（唔分大細楷）= 用 list 排第一嗰個（其餘出 INFO_CONFLICT，planFolderSync）。
 * ETag 同 albums.info_etag 一樣 = 唔讀（unchanged）；大過 INFO_TEXT_MAX_BYTES 唔讀（INFO_TOO_LARGE）；
 * 唔係 UTF-8 = INFO_BAD_ENCODING；讀唔到 = INFO_UNREADABLE。用唔到嘅檔點處理見 packages/catalog sync/trackList.ts（S-164）。
 * CR-022：單曲資料夾用 `single` 格式解析（infoFormatOf）
 */
import {
    checkOf,
    classifyFile,
    INFO_TEXT_MAX_BYTES,
    infoTooLarge,
    parseAlbumInfo,
    type AlbumInfo,
    type Check,
    type InfoFormat,
    type ReleaseCategory,
    type ScanFile,
    type SyncInfo,
} from '@r-gram/catalog';
import { guardItem } from '../media/applyGuard';
import { decodeUtf8 } from '../media/songTextFile';

const unusable = (check: Check): AlbumInfo => ({
    usable: false,
    title: null,
    year: null,
    tracks: [],
    checks: [check],
});

export const infoFileOf = (files: readonly ScanFile[]): ScanFile | undefined =>
    files.find(({ key }) => classifyFile(key).kind === 'info');

type InfoRead = { etag: string; info: AlbumInfo } | null;

const getInfoText = async (
    bucket: R2Bucket,
    file: ScanFile,
    format: InfoFormat,
): Promise<InfoRead> => {
    const object = await bucket.get(file.key);
    if (!object) return null;
    if (object.size > INFO_TEXT_MAX_BYTES) {
        await object.body.cancel();
        return { etag: object.httpEtag, info: infoTooLarge() };
    }
    const text = decodeUtf8(await object.arrayBuffer());
    const info =
        text === undefined ? unusable(checkOf('INFO_BAD_ENCODING')) : parseAlbumInfo(text, format);
    return { etag: object.httpEtag, info };
};

/**
 * 讀 `info.txt`（大細、編碼有上限）；個檔啱啱冇咗 → null。R2 出錯 = 用唔到（INFO_UNREADABLE，S-164）：
 * 同步唔會因為一個讀唔到嘅檔改專輯，ETag 亦唔記，下次再讀
 */
export const readInfoText = async (
    bucket: R2Bucket,
    file: ScanFile,
    format: InfoFormat = 'numbered',
): Promise<InfoRead> => {
    if (file.bytes > INFO_TEXT_MAX_BYTES) return { etag: file.etag, info: infoTooLarge() };
    const unreadable = { etag: file.etag, info: unusable(checkOf('INFO_UNREADABLE')) };
    return guardItem(() => getInfoText(bucket, file, format), unreadable);
};

/** CR-022：單曲資料夾嘅 `info.txt` 用「年份 序號 歌名｜簡介」 */
export const infoFormatOf = (category: ReleaseCategory): InfoFormat =>
    category === 'single' ? 'single' : 'numbered';

export const readSyncInfo = async (
    bucket: R2Bucket,
    files: readonly ScanFile[],
    storedEtag: string | null,
    format: InfoFormat = 'numbered',
): Promise<SyncInfo> => {
    const file = infoFileOf(files);
    if (!file) return { kind: 'none' };
    if (file.etag === storedEtag) return { kind: 'unchanged', key: file.key, etag: file.etag };
    const read = await readInfoText(bucket, file, format);
    return read ? { kind: 'read', key: file.key, ...read } : { kind: 'none' };
};
