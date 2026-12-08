/*
 * 單曲資料夾（類別 `single`）嘅同步計劃（Functional Spec D190–D195；Technical Spec「CR-022 對技術設計的影響」）：
 * 曲目表（singleList.ts；冇用得嘅 `info.txt` = blocked）→ 檔名「年份 + 序號」配對曲目行（歌號 = 次序）→
 * 認歌（年份 + 序號；舊歌按歌名一次）→ 改歌號（renumber.ts）→ 其餘同其他類別一樣（assemblePlan.ts）
 */
import { TRACK_NO_MIN } from '../schema/ids';
import { classifyFile } from '../scan/classifyFile';
import { groupFiles } from '../scan/scanFiles';
import { singleCodeOf, singleKeyOf, singleLabelOf } from '../scan/singleCode';
import { assemblePlan } from './assemblePlan';
import { checkOf, type Check } from './checks';
import { planRenumber } from './renumber';
import { matchSingleTracks, singleTrackListOf } from './singleList';
import { sortChecks } from './textChecks';
import type { TrackEntry } from './trackList';
import type { FolderPlan, SyncInput } from './types';

/** 唔同步（D194）：乜都唔改，只回 `info.txt` 嘅檢查結果 */
const blockedPlan = (input: SyncInput, checks: Check[]): FolderPlan => ({
    album: { title: input.album?.title ?? input.albumId, year: input.album?.year ?? null },
    tracks: [],
    pendingRemovals: [],
    coverJobs: [],
    checks: sortChecks(checks),
    infoSettled: false,
    infoUsed: input.album?.infoUsed ?? false,
    renumber: { temp: [], final: [] },
    blocked: 'INFO_REQUIRED',
});

/** 「年份 + 序號」→ 曲目表歌號 */
const numbersOf = (entries: readonly TrackEntry[]): Map<string, number> =>
    new Map(
        entries.flatMap(({ no, year, seq }) =>
            year != null && seq != null ? [[singleKeyOf({ year, seq }), no] as const] : [],
        ),
    );

/** 音檔、MV、`.txt`（`.jpg` 等唔認嘅檔唔理） */
const isSongFile = (key: string): boolean =>
    !key.endsWith('/') && 'no' in classifyFile(key, () => TRACK_NO_MIN);

/** 音檔、MV、`.txt` 有「年份 + 序號」而曲目表冇 = SINGLE_NOT_LISTED（唔匯入） */
const unlistedChecks = (input: SyncInput, numbers: ReadonlyMap<string, number>): Check[] =>
    input.files.flatMap(({ key }) => {
        const code = isSongFile(key) ? singleCodeOf(key) : undefined;
        if (!code || numbers.has(singleKeyOf(code))) return [];
        return [checkOf('SINGLE_NOT_LISTED', { key }, { code: singleLabelOf(code) })];
    });

export const planSingleFolder = (input: SyncInput): FolderPlan => {
    const list = singleTrackListOf(input);
    if ('blocked' in list) return blockedPlan(input, list.checks);
    const numbers = numbersOf(list.entries);
    const groups = groupFiles(input.files, (name) => {
        const code = singleCodeOf(name);
        return code ? numbers.get(singleKeyOf(code)) : undefined;
    });
    const stored = matchSingleTracks(list.entries, input.tracks);
    const targets = new Set(list.entries.map(({ no }) => no));
    const renumber = planRenumber(input.tracks, stored, targets);
    const checks = unlistedChecks(input, numbers);
    return assemblePlan(input, { groups, list, stored, renumber, checks });
};
