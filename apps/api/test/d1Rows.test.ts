/* audit A-019：db.batch() 每句嘅行 */
import { env } from 'cloudflare:test';
import { rowsOf } from '../src/lib/d1';

describe('rowsOf', () => {
    it('should return the rows of each statement in a batch', async () => {
        const [numbers, words] = await env.DB.batch([
            env.DB.prepare('SELECT 1 AS n UNION ALL SELECT 2'),
            env.DB.prepare("SELECT 'a' AS word"),
        ]);
        expect(rowsOf<{ n: number }>(numbers)).toEqual([{ n: 1 }, { n: 2 }]);
        expect(rowsOf<{ word: string }>(words)).toEqual([{ word: 'a' }]);
    });

    it('should return no rows when the batch has no result for a statement', () => {
        expect(rowsOf(undefined)).toEqual([]);
    });
});
