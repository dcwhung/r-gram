/* 單一來源（Functional Spec CR-021 D183–D188）嘅輸入輸出；純資料 */
import type { ReleaseCategory } from '../schema/releaseCategory';

export interface SourceAlbum {
    id: string;
    category: ReleaseCategory;
    categoryNo: number;
}

/** 一首歌自己有乜（D1：audio_key、lyrics 一行、曲詞編監任何一欄） */
export interface SourceTrack {
    id: string;
    albumId: string;
    no: number;
    title: string;
    hasAudio: boolean;
    hasLyrics: boolean;
    hasCredits: boolean;
    /** D1：mv_key（CR-023） */
    hasMv: boolean;
}

/** 每項 = 提供嗰樣嘢嘅歌 id（自己有 = 自己）；冇 = null。冇音檔（搵唔到來源）= 三項都 null */
export interface TrackSources {
    audio: string | null;
    lyrics: string | null;
    credits: string | null;
    /** MV（CR-023）：自己有 = 自己；借咗音檔嘅非現場歌跟音檔來源嘅；其他 = null */
    mv: string | null;
    /**
     * 歌詞唔用時間標記（純文字顯示）：自己係現場歌（D186），或者歌詞嚟自一首現場歌、又唔係音檔來源（D189）。
     * 歌詞本身冇時間標記就冇分別
     */
    plainLyrics: boolean;
}

export interface SourceRef {
    trackId: string;
    albumId: string;
    no: number;
    title: string;
}

export interface LinkedSource {
    track: SourceRef;
    from: SourceRef;
}

/** D188：同步總結；按專輯次序、歌號排 */
export interface SourceReport {
    /** 引用咗其他碟音檔嘅歌 */
    linked: LinkedSource[];
    /** 冇自己音檔、又搵唔到來源（灰色行） */
    unresolved: SourceRef[];
    /** 有兩個或以上音檔來源：用咗 `from`，`candidates` = 候選數 */
    multiple: (LinkedSource & { candidates: number })[];
}

export interface SourceResolution {
    /** 專輯唔喺 `albums` 嘅歌唔會出現 */
    sources: Map<string, TrackSources>;
    report: SourceReport;
}
