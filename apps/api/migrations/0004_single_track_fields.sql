-- 0004：CR-022（Functional Spec D193、D195；Technical Spec「CR-022 對技術設計的影響」）：單曲（類別 single）嘅歌
-- 記低 `info.txt` 曲目行嘅年份、序號（以「年份 + 序號」認歌，歌號跟 `info.txt` 次序改都唔換 id）同「｜」之後嘅簡介。
-- 其他類別嘅歌三欄都係 NULL；舊資料唔使改（加欄 = NULL）。年份範圍同 albums.year 一樣，序號 1–99
ALTER TABLE tracks ADD COLUMN year INTEGER CHECK (year IS NULL OR year BETWEEN 1900 AND 2100);
ALTER TABLE tracks ADD COLUMN seq INTEGER CHECK (seq IS NULL OR seq BETWEEN 1 AND 99);
ALTER TABLE tracks ADD COLUMN note TEXT;

-- 同一張碟嘅「年份 + 序號」唔可以重覆（冇年份嘅歌唔計）
CREATE UNIQUE INDEX tracks_album_year_seq ON tracks (album_id, year, seq) WHERE year IS NOT NULL;
