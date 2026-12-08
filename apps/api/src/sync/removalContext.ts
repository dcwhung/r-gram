/*
 * API-035 逐項再對一次媒體 bucket（Technical Spec API-035）：同一個請求入面 bucket 第一層同每個資料夾只 list 一次，
 * 每張碟嘅曲目表（`info.txt` 用得 = 佢嘅歌號；否則音檔歌號，同 planFolderSync 一樣）只讀一次
 */
import { classifyFile, type NumberOf, type ReleaseCategory, type ScanFile } from '@r-gram/catalog';
import type { Env } from '../env';
import { listFolder, type FolderListing } from '../media/listing';
import { listAlbumFolders, type BucketFolders } from './folders';
import { infoFileOf, infoFormatOf, readInfoText } from './infoFile';

/** 曲目表一行：歌號；single 連年份、序號（review W-094：確認移除按佢認歌） */
export interface ListedTrack {
    no: number;
    year?: number | null;
    seq?: number | null;
}

export interface RemovalContext {
    root: () => Promise<BucketFolders>;
    folder: (name: string) => Promise<FolderListing>;
    /** 呢個資料夾而家嘅曲目表；null = 唔知（S-164）。`hadInfo` = 專輯之前用過 `info.txt` */
    listedTracks: (
        name: string,
        hadInfo: boolean,
        category: ReleaseCategory,
    ) => Promise<ListedTrack[] | null>;
}

/** 呢個資料夾有冇某類（音檔、MV、`.txt` 用歌號；封面用類別）嘅檔 */
export const hasFile = (
    files: readonly ScanFile[],
    kind: string,
    no?: number,
    numberOf?: NumberOf,
): boolean =>
    files.some(({ key }) => {
        const found = classifyFile(key, numberOf);
        return found.kind === kind && (no === undefined || ('no' in found && found.no === no));
    });

/**
 * 音檔、MV、`.txt` 嘅連結仲會由同步留住：D1 連住嗰個仲喺度，或者嗰個歌號啱啱好得一個（同步會連去佢）。
 * 幾個而冇 D1 嗰個 = 衝突，同步當冇（S-165），可以清
 */
export const keepsTrackFile = (
    files: readonly ScanFile[],
    track: { kind: string; no: number; key: string; numberOf?: NumberOf },
): boolean => {
    const { kind, no, key, numberOf } = track;
    const same = files.filter((file) => hasFile([file], kind, no, numberOf));
    return same.length === 1 || same.some((file) => file.key === key);
};

const audioNumbers = (files: readonly ScanFile[]): Set<number> =>
    new Set(
        files.flatMap(({ key }) => {
            const found = classifyFile(key);
            return found.kind === 'audio' ? [found.no] : [];
        }),
    );

/**
 * 曲目表；null = 唔知（`info.txt` 有但用唔到，而呢張碟之前用過 `info.txt`：同步沿用 D1 嘅曲目，S-164）。
 * API-041 寫歌曲文字之前都用（S-183：歌號唔喺曲目表 = 待確認移除，唔寫）
 */
export const listedTracksOf = async (
    bucket: R2Bucket,
    files: readonly ScanFile[],
    hadInfo: boolean,
    category: ReleaseCategory = 'album',
): Promise<ListedTrack[] | null> => {
    const file = infoFileOf(files);
    const read = file ? await readInfoText(bucket, file, infoFormatOf(category)) : null;
    // CR-022（D194）：單曲冇用得嘅 `info.txt` 唔同步，D1 照舊 = 唔知
    if (category === 'single' && !read?.info.usable) return null;
    if (read && !read.info.usable && hadInfo) return null;
    if (!read?.info.usable) return [...audioNumbers(files)].map((no) => ({ no }));
    return read.info.tracks.map(({ no, year, seq }) => ({ no, year, seq }));
};

/** 曲目表嘅歌號（API-041 用） */
export const listedNumbersOf = async (
    ...args: Parameters<typeof listedTracksOf>
): Promise<Set<number> | null> => {
    const listed = await listedTracksOf(...args);
    return listed && new Set(listed.map(({ no }) => no));
};

const cached = <T>(load: (name: string) => Promise<T>) => {
    const cache = new Map<string, Promise<T>>();
    return (name: string): Promise<T> => {
        const hit = cache.get(name) ?? load(name);
        cache.set(name, hit);
        return hit;
    };
};

export const removalContext = (env: Pick<Env, 'MEDIA'>): RemovalContext => {
    let root: Promise<BucketFolders> | undefined;
    const folder = cached((name) => listFolder(env.MEDIA, name));
    const lists = new Map<string, Promise<ListedTrack[] | null>>();
    const listedTracks = (name: string, hadInfo: boolean, category: ReleaseCategory) => {
        const hit =
            lists.get(name) ??
            folder(name).then((l) => listedTracksOf(env.MEDIA, l.files, hadInfo, category));
        lists.set(name, hit);
        return hit;
    };
    return { root: () => (root ??= listAlbumFolders(env.MEDIA)), folder, listedTracks };
};
