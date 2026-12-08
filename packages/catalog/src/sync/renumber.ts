/*
 * 單曲改歌號（Functional Spec D193；Technical Spec「CR-022」`renumber.ts`）：純函數，計兩步搬法。
 * D1 有 UNIQUE (album_id, no)：直接改會撞（例如兩首互換、插行之後全部後移），所以先搬去暫用歌號再搬去新歌號。
 * 暫用歌號由 TRACK_NO_MAX 往下揀，唔用 D1 已用緊同曲目表要用嘅歌號。對唔上而佔住曲目表歌號嘅歌（待確認移除）
 * 只搬去暫用歌號
 */
import { TRACK_NO_MAX, TRACK_NO_MIN } from '../schema/ids';
import type { RenumberPlan, TrackMove } from './types';

interface Numbered {
    id: string;
    no: number;
}

const tempNumbers = (taken: ReadonlySet<number>, count: number): number[] => {
    const free: number[] = [];
    for (let no = TRACK_NO_MAX; no >= TRACK_NO_MIN && free.length < count; no -= 1)
        if (!taken.has(no)) free.push(no);
    return free;
};

/**
 * `matched` = 曲目表歌號 → 對到嘅 D1 歌；`targets` = 曲目表全部歌號（連新歌）。
 * 暫用歌號唔夠（單曲碟接近 999 首）= 搬唔晒嘅唔搬，Worker 改歌號嘅 batch 會撞 UNIQUE、成個 batch 唔寫（API-034 回 500）；要成 500 首先會發生
 */
export const planRenumber = (
    stored: readonly Numbered[],
    matched: ReadonlyMap<number, Numbered>,
    targets: ReadonlySet<number>,
): RenumberPlan => {
    const moving = [...matched].filter(([no, track]) => track.no !== no);
    const matchedIds = new Set([...matched.values()].map(({ id }) => id));
    const parked = stored.filter(({ id, no }) => !matchedIds.has(id) && targets.has(no));
    const ids = [...moving.map(([, track]) => track.id), ...parked.map(({ id }) => id)];
    const taken = new Set([...stored.map(({ no }) => no), ...targets]);
    const spots = tempNumbers(taken, ids.length);
    const temp: TrackMove[] = spots.map((no, index) => ({ trackId: ids[index] ?? '', no }));
    const final = moving
        .map(([no, track]) => ({ trackId: track.id, no }))
        .sort((a, b) => a.no - b.no);
    return { temp, final };
};
