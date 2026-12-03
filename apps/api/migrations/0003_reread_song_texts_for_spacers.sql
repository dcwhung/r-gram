-- 0003：下一次同步重新讀晒全部歌曲文字檔（T-136，擁有人決定 2026-12-03：有時間標記嘅歌詞入面，
-- 連續嘅空行同只有時間嘅行合併做一行，空行喺弧線佔一行 = 歌詞 JSON 多咗 spacer `{ t, text: '', gap: true }`）。
-- 同 0002 一樣：同步只會讀 R2 ETag 同 tracks.text_source_etag 唔同嘅 `.txt`，冇改過嘅檔唔會用新規則再解析；
-- 清走 text_source_etag 之後，下一次同步逐首重新讀、重新解析，重寫歌詞 JSON（內容 hash 改咗 = 新檔名、catalog 重新生成）。
-- 只改呢一欄：updated_at 唔郁；同步只讀媒體 bucket，唔會寫返 `.txt`
UPDATE tracks SET text_source_etag = NULL WHERE text_source_etag IS NOT NULL;
