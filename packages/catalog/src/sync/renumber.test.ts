import { TRACK_NO_MAX } from '../schema/ids';
import { planRenumber } from './renumber';

const t = (id: string, no: number) => ({ id, no });

describe('planRenumber', () => {
    it('should do nothing when every matched track keeps its number', () => {
        const stored = [t('a', 1), t('b', 2)];
        const matched = new Map([
            [1, stored[0]!],
            [2, stored[1]!],
        ]);
        expect(planRenumber(stored, matched, new Set([1, 2]))).toEqual({ temp: [], final: [] });
    });

    it('should park moving tracks on free high numbers before the final numbers', () => {
        const stored = [t('a', 1), t('b', 2), t('c', 3)];
        // 喺第 2 行插咗一首新歌：b → 3、c → 4
        const matched = new Map([
            [1, stored[0]!],
            [3, stored[1]!],
            [4, stored[2]!],
        ]);
        expect(planRenumber(stored, matched, new Set([1, 2, 3, 4]))).toEqual({
            temp: [
                { trackId: 'b', no: TRACK_NO_MAX },
                { trackId: 'c', no: TRACK_NO_MAX - 1 },
            ],
            final: [
                { trackId: 'b', no: 3 },
                { trackId: 'c', no: 4 },
            ],
        });
    });

    it('should swap two tracks', () => {
        const stored = [t('a', 1), t('b', 2)];
        const matched = new Map([
            [2, stored[0]!],
            [1, stored[1]!],
        ]);
        const plan = planRenumber(stored, matched, new Set([1, 2]));
        expect(plan.final).toEqual([
            { trackId: 'b', no: 1 },
            { trackId: 'a', no: 2 },
        ]);
        expect(plan.temp.map(({ trackId }) => trackId).sort()).toEqual(['a', 'b']);
    });

    it('should move an unmatched track out of a number a listed track needs', () => {
        const stored = [t('old', 1), t('b', 2)];
        const matched = new Map([[2, stored[1]!]]);
        expect(planRenumber(stored, matched, new Set([1, 2]))).toEqual({
            temp: [{ trackId: 'old', no: TRACK_NO_MAX }],
            final: [],
        });
    });

    it('should skip numbers already used for the parking spots', () => {
        const stored = [t('a', 1), t('far', TRACK_NO_MAX)];
        const matched = new Map([
            [2, stored[0]!],
            [TRACK_NO_MAX, stored[1]!],
        ]);
        expect(planRenumber(stored, matched, new Set([2, TRACK_NO_MAX]))).toEqual({
            temp: [{ trackId: 'a', no: TRACK_NO_MAX - 1 }],
            final: [{ trackId: 'a', no: 2 }],
        });
    });
});
