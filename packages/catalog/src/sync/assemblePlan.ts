/*
 * 同步計劃嘅共用部分（planFolderSync.ts、planSingleFolder.ts）：每首歌（planTrack.ts）→ 對唔上嘅 D1 歌 = 待確認移除 →
 * 封面（coverPlan.ts）→ 檢查結果。list 唔齊（truncated）：唔知個檔係咪真係冇咗，唔列任何移除
 */
import type { FileGroups } from '../scan/scanFiles';
import type { Check } from './checks';
import { planCovers } from './coverPlan';
import { infoConflictChecks, orphanChecks } from './folderChecks';
import { planTrack, type ResolvedTrack } from './planTrack';
import { sortChecks } from './textChecks';
import type { TrackList } from './trackList';
import type { FolderPlan, PendingRemoval, RenumberPlan, SyncInput, SyncTrackState } from './types';

/** 曲目表、分好組嘅檔，同埋曲目表歌號 → 對到嘅 D1 歌 */
export interface PlanParts {
    groups: FileGroups;
    list: TrackList;
    stored: ReadonlyMap<number, SyncTrackState>;
    renumber: RenumberPlan;
    /** 其他檢查結果（單曲：唔喺 `info.txt` 嘅檔） */
    checks: Check[];
}

export const NO_RENUMBER: RenumberPlan = { temp: [], final: [] };

/** 改歌號之後每首搬過嘅歌嘅歌號（最後一步為準） */
const movedNumbers = ({ temp, final }: RenumberPlan): ReadonlyMap<string, number> =>
    new Map([...temp, ...final].map(({ trackId, no }) => [trackId, no]));

/**
 * 對唔上曲目表嘅 D1 歌 = 待確認移除。歌號 = 改歌號之後嘅（單曲佔住曲目表歌號嘅歌搬咗去暫用歌號，
 * backlog B-123：唔報舊歌號，唔會同新歌撞，同下次同步報嘅一樣）
 */
const removedTracks = (
    input: SyncInput,
    kept: ReadonlySet<string>,
    renumber: RenumberPlan,
): PendingRemoval[] => {
    const moved = movedNumbers(renumber);
    return input.tracks
        .filter(({ id }) => !kept.has(id))
        .map(({ id, no, title }) => ({
            kind: 'track',
            albumId: input.albumId,
            trackId: id,
            no: moved.get(id) ?? no,
            title,
        }));
};

const resolveTracks = (input: SyncInput, parts: PlanParts): ResolvedTrack[] =>
    parts.list.entries.map((entry) =>
        planTrack(parts.list, entry, {
            albumId: input.albumId,
            no: entry.no,
            groups: parts.groups,
            stored: parts.stored.get(entry.no),
        }),
    );

export const assemblePlan = (input: SyncInput, parts: PlanParts): FolderPlan => {
    const { groups, list } = parts;
    const resolved = resolveTracks(input, parts);
    const listed = new Set(list.entries.map(({ no }) => no));
    const covers = planCovers(groups, input.album, input.albumId);
    const kept = new Set([...parts.stored.values()].map(({ id }) => id));
    const gone = removedTracks(input, kept, parts.renumber);
    const removals = [...resolved.flatMap(({ removals }) => removals), ...gone, ...covers.removals];
    const checks = [
        ...list.checks,
        ...infoConflictChecks(groups),
        ...resolved.flatMap(({ checks }) => checks),
        ...orphanChecks(groups, listed),
        ...parts.checks,
        ...covers.checks,
    ];
    return {
        album: list.album,
        tracks: resolved.map(({ track }) => track),
        pendingRemovals: input.truncated ? [] : removals,
        coverJobs: covers.jobs,
        checks: sortChecks(checks),
        infoSettled: list.infoUsable && !input.truncated && gone.length === 0,
        infoUsed: list.mode === 'info',
        renumber: parts.renumber,
        blocked: null,
    };
};
