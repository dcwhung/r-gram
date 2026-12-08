/*
 * 單曲（CR-022）嘅曲目表同認歌（Functional Spec D192–D194）：
 * - `info.txt` 讀到而且用得 = 佢嘅曲目（歌號 = 次序）；冇變 = D1 嘅歌；冇或者用唔到 = 'blocked'（唔同步，D194）
 * - 認歌：D1 歌有年份同序號 → 按「年份 + 序號」；冇（CR-022 之前嘅歌）→ 按歌名（D70 比較法）配一次，兩邊都唯一先配
 */
import { singleKeyOf } from '../scan/singleCode';
import { titleKey } from './titleKey';
import type { TrackEntry, TrackList } from './trackList';
import type { SyncInput, SyncTrackState } from './types';
import { carriedChecks } from './textChecks';

const withKey = (list: TrackList['checks'], key: string) =>
    list.map((check) => ({ ...check, key }));

const albumOf = (input: SyncInput) => ({
    title: input.album?.title ?? input.albumId,
    year: input.album?.year ?? null,
});

const storedEntries = (input: SyncInput): TrackEntry[] =>
    [...input.tracks]
        .sort((a, b) => a.no - b.no)
        .map(({ no, title, year, seq, note }) => ({ no, title, year, seq, note }));

/** 單曲曲目表；冇用得嘅 `info.txt` = 'blocked'（連佢嘅檢查結果） */
export const singleTrackListOf = (
    input: SyncInput,
): TrackList | { blocked: true; checks: TrackList['checks'] } => {
    const { info } = input;
    if (info.kind === 'none') return { blocked: true, checks: [] };
    if (info.kind === 'unchanged') {
        const checks = carriedChecks(input.album?.checks ?? [], new Set([info.key]));
        const entries = storedEntries(input);
        return {
            mode: 'info',
            single: true,
            entries,
            album: albumOf(input),
            checks,
            infoUsable: true,
        };
    }
    const checks = withKey(info.info.checks, info.key);
    if (!info.info.usable) return { blocked: true, checks };
    const { title, year, tracks } = info.info;
    const entries = tracks.map(({ line: _line, ...entry }) => entry);
    const album = { title: title ?? input.albumId, year };
    return { mode: 'info', single: true, entries, album, checks, infoUsable: true };
};

const codeKeyOf = ({ year, seq }: Pick<TrackEntry, 'year' | 'seq'>): string | null =>
    year != null && seq != null ? singleKeyOf({ year, seq }) : null;

/** 只出現一次嘅 key → 嗰一項 */
const uniqueBy = <T>(items: readonly T[], keyOf: (item: T) => string): Map<string, T> => {
    const counts = new Map<string, number>();
    items.forEach((item) => counts.set(keyOf(item), (counts.get(keyOf(item)) ?? 0) + 1));
    return new Map(
        items.filter((item) => counts.get(keyOf(item)) === 1).map((item) => [keyOf(item), item]),
    );
};

const matchByTitle = (
    entries: readonly TrackEntry[],
    tracks: readonly SyncTrackState[],
    matched: Map<number, SyncTrackState>,
): void => {
    const legacy = uniqueBy(
        tracks.filter((track) => codeKeyOf(track) === null),
        ({ title }) => titleKey(title),
    );
    const open = entries.filter(({ no }) => !matched.has(no));
    uniqueBy(open, ({ title }) => titleKey(title)).forEach((entry, key) => {
        const track = legacy.get(key);
        if (track) matched.set(entry.no, track);
    });
};

/** 曲目表歌號 → 對到嘅 D1 歌 */
export const matchSingleTracks = (
    entries: readonly TrackEntry[],
    tracks: readonly SyncTrackState[],
): Map<number, SyncTrackState> => {
    const byCode = new Map(
        tracks.flatMap((track) => {
            const key = codeKeyOf(track);
            return key === null ? [] : [[key, track] as const];
        }),
    );
    const matched = new Map<number, SyncTrackState>();
    entries.forEach((entry) => {
        const key = codeKeyOf(entry);
        const track = key === null ? undefined : byCode.get(key);
        if (track) matched.set(entry.no, track);
    });
    matchByTitle(entries, tracks, matched);
    return matched;
};
