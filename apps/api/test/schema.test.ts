/* migrations/0001_init.sql 對 Technical Spec「數據庫設計」（CR-003、CR-004、CR-007 之後）：6 張表、欄位、約束、索引 */
import { env } from 'cloudflare:test';

const NOW = '2026-11-25T00:00:00.000Z';

interface ColumnRow {
    name: string;
    type: string;
    notnull: number;
    dflt_value: string | null;
    pk: number;
}

/** 「名 型別 [NOT NULL] [DEFAULT x] [PK]」：一行一個欄，方便同 spec 對 */
const describeColumn = (column: ColumnRow): string =>
    [
        column.name,
        column.type,
        column.notnull ? 'NOT NULL' : '',
        column.dflt_value === null ? '' : `DEFAULT ${column.dflt_value}`,
        column.pk ? 'PK' : '',
    ]
        .filter((part) => part !== '')
        .join(' ');

const columnsOf = async (table: string): Promise<string[]> => {
    const rows = await env.DB.prepare(`PRAGMA table_info(${table})`).all<ColumnRow>();
    return rows.results.map(describeColumn);
};

const run = (sql: string, ...values: unknown[]) =>
    env.DB.prepare(sql)
        .bind(...values)
        .run();

const count = (table: string) =>
    env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table}`).first<number>('n');

const insertAlbum = (id: string, extra: Record<string, unknown> = {}) => {
    const row = {
        id,
        title: 'Apollo 18',
        category: 'album',
        category_no: 1,
        accent: '#c8442b',
        folder: `album-01-${id}`,
        created_at: NOW,
        updated_at: NOW,
        ...extra,
    };
    const names = Object.keys(row);
    return run(
        `INSERT INTO albums (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
        ...Object.values(row),
    );
};

const insertAssetRow = (name: string) =>
    run(
        'INSERT INTO assets (name, content_type, bytes, created_at) VALUES (?, ?, ?, ?)',
        name,
        'image/webp',
        1,
        NOW,
    );

const insertTrack = (id: string, albumId: string, no: number, extra = {}) => {
    const row = { id, album_id: albumId, no, title: '發現號', created_at: NOW, updated_at: NOW };
    const merged: Record<string, unknown> = { ...row, ...extra };
    const names = Object.keys(merged).map((name) => `"${name}"`);
    return run(
        `INSERT INTO tracks (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
        ...Object.values(merged),
    );
};

const insertLyrics = (trackId: string, synced: unknown = 1) =>
    run(
        `INSERT INTO lyrics (track_id, source, synced, json_name, line_count, updated_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        ...[trackId, '[00:01.00]a', synced, '0123456789abcdef.json', 1, NOW],
    );

/**
 * 成功生成時嘅專輯數、歌數：任意值（schema 只要求 status = 'ok' 時唔係 NULL），唔跟真內容，
 * 舊 fixture 嘅 17 / 262 似真數字但早已唔啱（backlog B-066 ⑤）
 */
const ANY_ALBUM_COUNT = 2;
const ANY_TRACK_COUNT = 5;

/** catalog_state 一行；`extra` 蓋過預設（一次成功嘅生成） */
const insertCatalogState = (extra: Record<string, unknown> = {}) => {
    const row = {
        id: 1,
        status: 'ok',
        hash: 'a'.repeat(64),
        generated_at: NOW,
        album_count: ANY_ALBUM_COUNT,
        track_count: ANY_TRACK_COUNT,
        updated_at: NOW,
        updated_by: 'admin@example.com',
        error: null,
        ...extra,
    };
    const names = Object.keys(row);
    return run(
        `INSERT INTO catalog_state (${names.join(', ')}) VALUES (${names.map(() => '?').join(', ')})`,
        ...Object.values(row),
    );
};

describe('D1 schema (0001_init)', () => {
    it('should create exactly the six tables of the Technical Spec', async () => {
        const rows = await env.DB.prepare(
            `SELECT name FROM sqlite_master WHERE type = 'table'
             AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name <> 'd1_migrations'
             ORDER BY name`,
        ).all<{ name: string }>();
        expect(rows.results.map((row) => row.name)).toEqual([
            'albums',
            'assets',
            'catalog_state',
            'lyrics',
            'sessions',
            'tracks',
        ]);
    });

    it('should define albums as specified', async () => {
        expect(await columnsOf('albums')).toEqual([
            'id TEXT NOT NULL PK',
            'title TEXT NOT NULL',
            'year INTEGER',
            'category TEXT NOT NULL',
            'category_no INTEGER NOT NULL',
            'accent TEXT NOT NULL',
            'cover TEXT',
            'cover_source_etag TEXT',
            'thumb TEXT',
            'cover2 TEXT',
            'thumb2 TEXT',
            'cover2_source_etag TEXT',
            'folder TEXT NOT NULL',
            'info_etag TEXT',
            'info_used INTEGER NOT NULL DEFAULT 0',
            "checks TEXT NOT NULL DEFAULT '[]'",
            'created_at TEXT NOT NULL',
            'updated_at TEXT NOT NULL',
        ]);
    });

    it('should define tracks as specified', async () => {
        expect(await columnsOf('tracks')).toEqual([
            'id TEXT NOT NULL PK',
            'album_id TEXT NOT NULL',
            'no INTEGER NOT NULL',
            'title TEXT NOT NULL',
            'audio_key TEXT',
            'mv_key TEXT',
            'composer TEXT',
            'lyricist TEXT',
            'arranger TEXT',
            'producer TEXT',
            'text_source_etag TEXT',
            'text_key TEXT',
            'created_at TEXT NOT NULL',
            'updated_at TEXT NOT NULL',
            // CR-022（0004）：單曲嘅年份、序號、簡介
            'year INTEGER',
            'seq INTEGER',
            'note TEXT',
        ]);
    });

    it('should define lyrics, assets, catalog_state and sessions as specified', async () => {
        expect(await columnsOf('lyrics')).toEqual([
            'track_id TEXT NOT NULL PK',
            'source TEXT NOT NULL',
            'synced INTEGER NOT NULL',
            'json_name TEXT NOT NULL',
            'line_count INTEGER NOT NULL',
            'updated_at TEXT NOT NULL',
        ]);
        expect(await columnsOf('assets')).toEqual([
            'name TEXT NOT NULL PK',
            'content_type TEXT NOT NULL',
            'bytes INTEGER NOT NULL',
            'created_at TEXT NOT NULL',
        ]);
        expect(await columnsOf('catalog_state')).toEqual([
            'id INTEGER NOT NULL PK',
            'status TEXT NOT NULL',
            'hash TEXT',
            'generated_at TEXT',
            'album_count INTEGER',
            'track_count INTEGER',
            'updated_at TEXT NOT NULL',
            'updated_by TEXT NOT NULL',
            'error TEXT',
        ]);
        expect(await columnsOf('sessions')).toEqual([
            'token_hash TEXT NOT NULL PK',
            'email TEXT NOT NULL',
            'expires_at INTEGER NOT NULL',
        ]);
    });

    it('should create the indexes of the Technical Spec', async () => {
        const rows = await env.DB.prepare(
            `SELECT name, tbl_name, sql FROM sqlite_master
             WHERE type = 'index' AND sql IS NOT NULL ORDER BY name`,
        ).all<{ name: string; tbl_name: string; sql: string }>();
        const indexes = rows.results.map((row) => row.sql.replace(/\s+/g, ' '));
        expect(indexes).toEqual([
            'CREATE INDEX sessions_expires_at ON sessions (expires_at)',
            'CREATE UNIQUE INDEX tracks_album_no ON tracks (album_id, "no")',
            'CREATE UNIQUE INDEX tracks_album_year_seq ON tracks (album_id, year, seq) WHERE year IS NOT NULL',
        ]);
    });
});

describe('D1 constraints (0001_init)', () => {
    // CR-007（Technical Spec「資料模型」）：資料夾名 = 專輯身份，一定有、唔可以兩張碟共用
    it('should require a folder and keep it unique', async () => {
        await expect(insertAlbum('apollo-18', { folder: null })).rejects.toThrow(/NOT NULL/);
        await insertAlbum('apollo-18');
        await expect(insertAlbum('beaming', { folder: 'album-01-apollo-18' })).rejects.toThrow(
            /UNIQUE/,
        );
        expect(await count('albums')).toBe(1);
    });

    it('should keep the checks as a JSON array, empty by default, and no info etag', async () => {
        await insertAlbum('apollo-18');
        expect(await env.DB.prepare('SELECT checks, info_etag FROM albums').first()).toEqual({
            checks: '[]',
            info_etag: null,
        });
        await expect(insertAlbum('beaming', { checks: 'not json' })).rejects.toThrow(/CHECK/);
        // S-159：JSON 但唔係 array 都唔收
        await expect(insertAlbum('beaming', { checks: '{"a":1}' })).rejects.toThrow(/CHECK/);
        await expect(insertAlbum('beaming', { checks: '"[]"' })).rejects.toThrow(/CHECK/);
        await insertAlbum('beaming', { checks: '[{"code":"NO_INFO"}]', info_etag: '"e1"' });
        expect(await count('albums')).toBe(2);
    });

    // W-046：「用過 info.txt」嘅標記，同 info_etag 分開；只係 0 / 1
    it('should mark info.txt as not used by default and accept only 0 or 1', async () => {
        await insertAlbum('apollo-18');
        expect(await env.DB.prepare('SELECT info_used FROM albums').first()).toEqual({
            info_used: 0,
        });
        await expect(insertAlbum('beaming', { info_used: 2 })).rejects.toThrow(/CHECK/);
        await insertAlbum('beaming', { info_used: 1 });
        expect(await count('albums')).toBe(2);
    });

    // CR-007（D69、D71）：冇唱片公司、字母盤標記、次序；歌冇副題、手動指定同參考欄
    it('should have none of the columns CR-007 removed', async () => {
        for (const column of ['label', 'wheel_key', 'sort_order']) {
            await expect(
                insertAlbum(`a-${column.length}`, { [column]: 'x' }),
                column,
            ).rejects.toThrow(/no column/);
        }
        await insertAlbum('apollo-18');
        // CR-022（0004）：`note` 再加返，但係單曲嘅簡介（唔係 CR-007 拎走嘅備註），所以唔喺呢度
        const removed = ['subtitle', 'audio_manual', 'mv_manual', 'lyrics_source_url'];
        for (const column of [...removed, 'youtube_id', 'video_kind']) {
            await expect(
                insertTrack('apollo-18-01', 'apollo-18', 1, { [column]: 'x' }),
                column,
            ).rejects.toThrow(/no column/);
        }
    });

    it('should accept album ids of lowercase words joined by single hyphens', async () => {
        for (const id of ['apollo-18', 'easy', '2008', 'a-b-c']) await insertAlbum(id);
        expect(await count('albums')).toBe(4);
    });

    it('should reject malformed album ids and the reserved id favourites', async () => {
        const bad = ['', 'Apollo', 'a_b', 'a b', '-a', 'a-', 'a--b', '樂', 'favourites'];
        for (const id of bad) await expect(insertAlbum(id), id).rejects.toThrow();
    });

    it('should reject track ids outside [a-z0-9-]', async () => {
        await insertAlbum('apollo-18');
        await insertTrack('apollo-18-01', 'apollo-18', 1);
        for (const id of ['', 'Apollo-01', 'a b', 'a_b']) {
            await expect(insertTrack(id, 'apollo-18', 2), id).rejects.toThrow();
        }
    });

    it('should keep track numbers unique within an album', async () => {
        await insertAlbum('apollo-18');
        await insertAlbum('easy');
        await insertTrack('apollo-18-01', 'apollo-18', 1);
        await insertTrack('easy-01', 'easy', 1);
        await expect(insertTrack('apollo-18-dup', 'apollo-18', 1)).rejects.toThrow();
    });

    it('should delete tracks and lyrics together with their album', async () => {
        await insertAlbum('apollo-18');
        await insertTrack('apollo-18-01', 'apollo-18', 1);
        await insertLyrics('apollo-18-01');
        await run('DELETE FROM albums WHERE id = ?', 'apollo-18');
        expect(await count('tracks')).toBe(0);
        expect(await count('lyrics')).toBe(0);
    });

    it('should refuse a track of an unknown album and lyrics of an unknown track', async () => {
        await expect(insertTrack('ghost-01', 'ghost', 1)).rejects.toThrow();
        await expect(insertLyrics('ghost-01')).rejects.toThrow();
    });

    it('should only accept covers and thumbs that exist in assets', async () => {
        const name = '9f2c1a7b3d4e5f60.webp';
        await expect(insertAlbum('apollo-18', { cover: name })).rejects.toThrow();
        await expect(insertAlbum('apollo-18', { thumb: name })).rejects.toThrow();
        await run(
            'INSERT INTO assets (name, content_type, bytes, created_at) VALUES (?, ?, ?, ?)',
            name,
            'image/webp',
            1,
            NOW,
        );
        await insertAlbum('apollo-18', { cover: name, thumb: name });
        expect(await count('albums')).toBe(1);
    });

    // CR-005（D55）：第二張封面同縮圖一樣要喺 assets；冇第一張唔可以有第二張（成對由 API 驗）
    it('should only accept a second cover and thumb that exist in assets', async () => {
        const name = '9f2c1a7b3d4e5f60.webp';
        await expect(insertAlbum('apollo-18', { cover2: name })).rejects.toThrow();
        await expect(insertAlbum('apollo-18', { thumb2: name })).rejects.toThrow();
        await insertAssetRow(name);
        await insertAlbum('apollo-18', { cover: name, thumb: name, cover2: name, thumb2: name });
        expect(await count('albums')).toBe(1);
    });

    it('should refuse a second cover on an album without a first cover', async () => {
        const name = '9f2c1a7b3d4e5f60.webp';
        await insertAssetRow(name);
        await expect(insertAlbum('apollo-18', { cover2: name })).rejects.toThrow(/CHECK/);
        await insertAlbum('apollo-18', { cover: name, cover2: name });
        await expect(run("UPDATE albums SET cover = NULL WHERE id = 'apollo-18'")).rejects.toThrow(
            /CHECK/,
        );
        await run("UPDATE albums SET cover = NULL, cover2 = NULL WHERE id = 'apollo-18'");
        expect(await count('albums')).toBe(1);
    });

    // CR-004（FR-124）：發行類別係六個短名之一；序號由 1 起。CR-007（D67）：同類別同序號照收，只出檢查結果
    it('should require a release category of the six short names', async () => {
        for (const category of ['album', 'ep', 'best', 'live', 'ost', 'single']) {
            await insertAlbum(`a-${category}`, {
                category,
                folder: `${category}-01-a-${category}`,
            });
        }
        for (const category of ['', 'Album', 'compilation', null]) {
            await expect(insertAlbum('bad', { category }), String(category)).rejects.toThrow();
        }
        expect(await count('albums')).toBe(6);
    });

    it('should require an ordinal of at least 1 and allow the same ordinal twice', async () => {
        for (const no of [0, -1, null]) {
            await expect(insertAlbum('bad', { category_no: no }), String(no)).rejects.toThrow();
        }
        await insertAlbum('apollo-18', { category_no: 1 });
        await insertAlbum('beaming', { category_no: 1 });
        expect(await count('albums')).toBe(2);
    });

    it('should keep the source ETags of the cover and the song text, empty by default', async () => {
        await insertAlbum('apollo-18', {
            cover_source_etag: '"9b2c"',
            cover2_source_etag: '"9b2d"',
        });
        const album = await env.DB.prepare(
            'SELECT cover_source_etag, cover2_source_etag FROM albums',
        ).first();
        expect(album).toEqual({ cover_source_etag: '"9b2c"', cover2_source_etag: '"9b2d"' });
        await insertTrack('apollo-18-01', 'apollo-18', 1, { text_source_etag: '"77aa"' });
        await insertTrack('apollo-18-02', 'apollo-18', 2);
        const tracks = await env.DB.prepare(
            'SELECT text_source_etag AS etag FROM tracks ORDER BY id',
        ).all<{ etag: string | null }>();
        expect(tracks.results.map((row) => row.etag)).toEqual(['"77aa"', null]);
    });

    // CR-003：冇上下架，兩張表都冇 enabled 欄
    it('should have no enabled flag on albums or tracks', async () => {
        await expect(insertAlbum('apollo-18', { enabled: 1 })).rejects.toThrow(/enabled/);
        await insertAlbum('apollo-18');
        await expect(insertTrack('apollo-18-01', 'apollo-18', 1, { enabled: 1 })).rejects.toThrow(
            /enabled/,
        );
    });

    // CR-006（Functional Spec D60）：歌號 1 至 999，可以跳號；同一張碟唔可以重覆
    it('should only accept track numbers from 1 to 999, gaps allowed', async () => {
        await insertAlbum('apollo-18');
        for (const no of [0, -1, 1000]) {
            await expect(insertTrack('bad', 'apollo-18', no), String(no)).rejects.toThrow(/CHECK/);
        }
        await insertTrack('apollo-18-01', 'apollo-18', 1);
        await insertTrack('apollo-18-07', 'apollo-18', 7);
        await insertTrack('apollo-18-999', 'apollo-18', 999);
        await expect(insertTrack('apollo-18-x', 'apollo-18', 7)).rejects.toThrow(/UNIQUE/);
        expect(await count('tracks')).toBe(3);
    });

    it('should store whether lyrics are synced as 0 or 1, and require it', async () => {
        await insertAlbum('apollo-18');
        for (const no of [1, 2, 3, 4]) await insertTrack(`apollo-18-0${no}`, 'apollo-18', no);
        await insertLyrics('apollo-18-01', 1);
        await insertLyrics('apollo-18-02', 0);
        await expect(insertLyrics('apollo-18-03', 2)).rejects.toThrow();
        await expect(insertLyrics('apollo-18-04', null)).rejects.toThrow();
        expect(await count('lyrics')).toBe(2);
    });

    it('should keep a single catalog_state row with id 1', async () => {
        await expect(insertCatalogState({ id: 2 })).rejects.toThrow();
        await insertCatalogState();
        await expect(insertCatalogState()).rejects.toThrow();
        expect(await count('catalog_state')).toBe(1);
    });

    it('should only accept the catalog statuses ok and failed', async () => {
        for (const status of ['pending', 'done', '']) {
            await expect(insertCatalogState({ status }), status).rejects.toThrow();
        }
        await insertCatalogState({ status: 'failed' });
        expect(await count('catalog_state')).toBe(1);
    });

    // 生成失敗而且之前未成功過：冇 hash、冇生成時間、冇數目，但有原因
    it('should allow a failed state before any catalog was generated', async () => {
        const never = { hash: null, generated_at: null, album_count: null, track_count: null };
        await insertCatalogState({ ...never, status: 'failed', error: 'R2 write failed' });
        expect(await count('catalog_state')).toBe(1);
    });

    it('should require the hash, time and counts of an ok catalog', async () => {
        for (const column of ['hash', 'generated_at', 'album_count', 'track_count']) {
            await expect(insertCatalogState({ [column]: null }), column).rejects.toThrow();
        }
    });
});

describe('D1 constraints (0004_single_track_fields)', () => {
    // CR-022（Functional Spec D193、D195）：年份同 albums 一樣嘅範圍、序號 1–99；同一張碟嘅「年份 + 序號」唔可以重覆
    it('should check the year and sequence and keep them unique per album', async () => {
        await insertAlbum('singles');
        for (const extra of [
            { year: 1899, seq: 1 },
            { year: 2009, seq: 0 },
            { year: 2009, seq: 100 },
        ])
            await expect(
                insertTrack('bad', 'singles', 9, extra),
                JSON.stringify(extra),
            ).rejects.toThrow(/CHECK/);
        await insertTrack('singles-01', 'singles', 1, { year: 2009, seq: 1, note: '簡介' });
        await insertTrack('singles-02', 'singles', 2);
        await insertTrack('singles-03', 'singles', 3);
        await expect(
            insertTrack('singles-04', 'singles', 4, { year: 2009, seq: 1 }),
        ).rejects.toThrow(/UNIQUE/);
        expect(await count('tracks')).toBe(3);
    });
});
