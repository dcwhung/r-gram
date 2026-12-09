/*
 * 單一來源（Functional Spec CR-021 D183、D185、D188；Technical Spec「CR-021 對技術設計的影響」）：
 * 冇自己音檔嘅歌引用其他碟同歌名、同類、有自己音檔嘅第一首歌（候選次序見 candidates.ts）；
 * 歌詞同曲詞編監自己冇就搵後備；MV 自己有用自己，借咗音檔嘅非現場歌跟音檔來源（CR-024）；現場歌、或者借咗唔係音檔來源嘅現場歌歌詞 = 純文字（D186、D189）。
 * 生成 catalog 時由成個 D1 計，所以同步次序冇影響
 */
import { audioCandidates, groupByKey, songsOf, textSource, type Song } from './candidates';
import type {
    SourceAlbum,
    SourceRef,
    SourceReport,
    SourceResolution,
    SourceTrack,
    TrackSources,
} from './types';

export type { SourceAlbum, SourceTrack } from './types';

const NO_SOURCES: TrackSources = {
    audio: null,
    lyrics: null,
    credits: null,
    mv: null,
    plainLyrics: false,
};

const refOf = ({ track }: Song): SourceRef => ({
    trackId: track.id,
    albumId: track.albumId,
    no: track.no,
    title: track.title,
});

/**
 * D186：現場歌；D189：歌詞嚟自一首現場歌、又唔係音檔來源（時間對唔上）。
 * `lyrics !== audio` 照 D189 原文寫：音檔來源一定同類（錄音室歌嘅音檔來源唔會係現場歌），所以而家冇影響（review S-682）
 */
const isPlain = (song: Song, audio: Song, lyrics: Song | null): boolean =>
    song.live || (lyrics !== null && lyrics !== audio && lyrics.live);

/** CR-024：自己有 MV 就用自己嘅；借咗音檔嘅非現場歌跟音檔來源（來源冇 MV = 冇）；現場歌唔跟 */
const mvSourceOf = (song: Song, audio: Song): string | null => {
    if (song.track.hasMv) return song.track.id;
    const follows = audio !== song && !song.live && audio.track.hasMv;
    return follows ? audio.track.id : null;
};

const sourcesOf = (song: Song, audio: Song, group: readonly Song[]): TrackSources => {
    const lyrics = textSource(song, audio, group, 'hasLyrics');
    return {
        audio: audio.track.id,
        lyrics: lyrics?.track.id ?? null,
        credits: textSource(song, audio, group, 'hasCredits')?.track.id ?? null,
        mv: mvSourceOf(song, audio),
        plainLyrics: isPlain(song, audio, lyrics),
    };
};

/** 自己冇音檔：記入 report，回來源（冇 = null） */
const borrowAudio = (song: Song, group: readonly Song[], report: SourceReport) => {
    const candidates = audioCandidates(song, group);
    const [from] = candidates;
    if (!from) {
        report.unresolved.push(refOf(song));
        return null;
    }
    const link = { track: refOf(song), from: refOf(from) };
    report.linked.push(link);
    if (candidates.length > 1) report.multiple.push({ ...link, candidates: candidates.length });
    return from;
};

export const resolveSources = (
    albums: readonly SourceAlbum[],
    tracks: readonly SourceTrack[],
): SourceResolution => {
    const songs = songsOf(albums, tracks);
    const groups = groupByKey(songs);
    const report: SourceReport = { linked: [], unresolved: [], multiple: [] };
    const sources = new Map<string, TrackSources>();
    for (const song of songs) {
        const group = groups.get(song.key) ?? [];
        const audio = song.track.hasAudio ? song : borrowAudio(song, group, report);
        sources.set(song.track.id, audio ? sourcesOf(song, audio, group) : { ...NO_SOURCES });
    }
    return { sources, report };
};
