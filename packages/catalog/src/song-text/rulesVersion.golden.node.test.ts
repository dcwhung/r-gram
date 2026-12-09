import { createHash } from 'node:crypto';
import { toLyricsJson } from '../lrc/parseLrc';
import { parseSongText, songOf } from './parseSongText';
import { SONG_TEXT_RULES_VERSION } from './rulesVersion';

/*
 * Golden 測試（review S-720）：歌曲文字「規則」（parseSongText()、songOf()、Worker 寫 R2 嘅歌詞 JSON =
 * `JSON.stringify(toLyricsJson(lyrics))`，見 apps/api/src/tracks/songText.ts 嘅 putLyrics）一改，
 * 同一個 `.txt` 會解析出唔同嘅 credit／歌詞／歌詞 JSON，就要升 SONG_TEXT_RULES_VERSION，
 * 否則同步唔會重讀舊歌。呢度將固定樣本嘅輸出 hash 同版本號綁埋：輸出變而版本冇升就 fail。
 * 提示（hints）唔入 hash：佢哋唔寫入 D1，改咗唔使重讀。
 */
const SAMPLES: readonly string[] = [
    // 全部標籤（中文全形冒號）、副題、有時間標記歌詞
    '一早地下鐵\n副題：Live\n曲：阿正\n詞：Tim Lui / 6號\n編：阿正\n監：RubberBand / 雷頌德\n\n[00:12.30]第一句\n[00:18.75]第二句',
    // 半形冒號、標籤前隔空行（規則 2）、純文字歌詞
    'Hello World\n\n曲: Ronny Lay\n詞:Lam Jik\n\nWe were young\nAnd the night was long',
    // 時間標記歌詞入面嘅空行 spacer（規則 3）、LRC metadata、offset、一行幾個時間標記
    '歌名\n曲：阿正\n\n[ti:歌名]\n[offset:500]\n[00:01.00]a\n\n\n[00:03.00]b\n[00:30.00][00:10.00]副歌',
    // 淨歌名
    'Apollo 18',
    // 有錯（壞 offset）：錯誤決定同步記唔記內容，亦屬規則
    '歌名\n\n[offset:abc]\n[00:01.00]a',
];

/**
 * 改規則之後：升 SONG_TEXT_RULES_VERSION（連 apps/api patch version），再將呢兩個值改成新嘅。
 * 淨係增減 SAMPLES（規則冇改）：只更新 hash，唔好升版本（升版本會令下次同步重讀全部歌曲文字）
 */
const GOLDEN = {
    version: 3,
    hash: 'd159705e877f4a6eb569d81f8c51c023f87873d3c646f787266372707c6d5a9c',
};

const outputOf = (text: string) => {
    const result = parseSongText(text);
    const song = songOf(result);
    const lyricsJson = song.lyrics ? JSON.stringify(toLyricsJson(song.lyrics)) : null;
    return { song, errors: result.errors, lyricsJson };
};

const goldenHash = (): string =>
    createHash('sha256')
        .update(JSON.stringify(SAMPLES.map(outputOf)))
        .digest('hex');

describe('song text rules golden output', () => {
    it('should only change together with SONG_TEXT_RULES_VERSION', () => {
        const actual = { version: SONG_TEXT_RULES_VERSION, hash: goldenHash() };
        expect(
            actual,
            '歌曲文字解析或歌詞 JSON 嘅輸出變咗：如果係規則改動，升 SONG_TEXT_RULES_VERSION ' +
                '（packages/catalog/src/song-text/rulesVersion.ts，連 apps/api 嘅 patch version），' +
                '再將呢個測試嘅 GOLDEN 改成新版本號同新 hash；如果唔係有意改，即係改壞咗',
        ).toEqual(GOLDEN);
    });
});
