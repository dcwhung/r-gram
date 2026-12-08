/*
 * CR-022（Functional Spec D193；Technical Spec「CR-022 對技術設計的影響」）：單曲改歌號。
 * planFolderSync() 計好兩步（暫用歌號 → 新歌號，避開 UNIQUE (album_id, no)）；呢度一個 D1 batch（transaction）行晒，
 * 一句失敗 = 全部唔改。唔改 updated_at：之後逐首寫歌嗰陣嘅樂觀鎖照用讀狀態時嘅值
 */
import type { RenumberPlan, TrackMove } from '@r-gram/catalog';

const MOVE_SQL = 'UPDATE tracks SET "no" = ?1 WHERE id = ?2 AND album_id = ?3';

const moveOf = (db: D1Database, albumId: string) => (move: TrackMove) =>
    db.prepare(MOVE_SQL).bind(move.no, move.trackId, albumId);

/** 有嘢搬先寫；回有冇寫 */
export const applyRenumber = async (
    db: D1Database,
    albumId: string,
    plan: RenumberPlan,
): Promise<boolean> => {
    const moves = [...plan.temp, ...plan.final];
    if (moves.length === 0) return false;
    await db.batch(moves.map(moveOf(db, albumId)));
    return true;
};
