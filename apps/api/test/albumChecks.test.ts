/*
 * audit A-019：albums.checks（JSON 欄）讀出嚟要逐項驗。D1 CHECK 只保證係 JSON array；
 * 形狀唔啱嘅項（人手改過 D1、舊版本）唔可以去到 withCheckMessages（未知 code = 冇句子，會 500）
 */
import { checksOf } from '../src/albums/rows';

const GOOD = { level: 'warning', code: 'NO_INFO', params: {} };

describe('checksOf', () => {
    it('should keep stored checks that have the Check shape', () => {
        expect(checksOf({ checks: JSON.stringify([GOOD]) })).toEqual([GOOD]);
    });

    it('should drop stored items that are not checks', () => {
        const stored = [GOOD, { code: 'NOT_A_CODE', level: 'error', params: {} }, 'NO_INFO', null];
        expect(checksOf({ checks: JSON.stringify(stored) })).toEqual([GOOD]);
    });

    it('should read nothing when the column is not a JSON array', () => {
        expect(checksOf({ checks: '{"a":1}' })).toEqual([]);
        expect(checksOf({ checks: 'not json' })).toEqual([]);
    });
});
