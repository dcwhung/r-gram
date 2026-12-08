/*
 * 一個專輯資料夾嘅同步計劃（純函數；Technical Spec「CR-007 → 同步嘅設計」，取代 CR-004–CR-006 嘅 planScan()）：
 * 分類檔案（classifyFile、groupFiles）→ 曲目表（trackList.ts）→ 每首歌嘅檔同要讀嘅 `.txt`（planTrack.ts）→
 * D1 有而曲目表冇嘅歌 = 待確認移除 → 封面（coverPlan.ts）→ 檢查結果。
 * 唔讀檔、唔寫嘢；新增同更新由 Worker 自動做，移除只係列出（確認先做，API-035）。
 * list 唔齊（truncated）：唔知個檔係咪真係冇咗，唔列任何移除。
 * CR-022：類別 `single` 走 planSingleFolder.ts（「年份 序號」、按 `info.txt` 次序編歌號、以年份 + 序號認歌）
 */
import { groupFiles } from '../scan/scanFiles';
import { assemblePlan, NO_RENUMBER } from './assemblePlan';
import { planSingleFolder } from './planSingleFolder';
import { trackListOf } from './trackList';
import type { FolderPlan, SyncInput } from './types';

/** 其他類別：歌號跟檔名（D60），按歌號認歌 */
const planNumbered = (input: SyncInput): FolderPlan => {
    const groups = groupFiles(input.files);
    const list = trackListOf(input, groups);
    const listed = new Set(list.entries.map(({ no }) => no));
    const stored = new Map(
        input.tracks.filter(({ no }) => listed.has(no)).map((track) => [track.no, track]),
    );
    return assemblePlan(input, { groups, list, stored, renumber: NO_RENUMBER, checks: [] });
};

export const planFolderSync = (input: SyncInput): FolderPlan =>
    input.category === 'single' ? planSingleFolder(input) : planNumbered(input);
