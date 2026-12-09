/* API-063 GET /api/catalog/sources（CR-021 D188）：單一來源總結 */

/** 一首歌（碟名由 Worker 補） */
export interface SourceItem {
    albumId: string;
    albumTitle: string;
    no: number;
    title: string;
}

export interface SourceLink {
    track: SourceItem;
    from: SourceItem;
}

export interface SourcesReport {
    linked: SourceLink[];
    unresolved: SourceItem[];
    multiple: (SourceLink & { candidates: number })[];
}
