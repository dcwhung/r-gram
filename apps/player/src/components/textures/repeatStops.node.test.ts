// @vitest-environment node
import { repeatStops } from './repeatStops';

/* 設計稿 realistic.js repeatStops：CSS repeating-*-gradient → 一般漸變（位置 0–1） */
describe('repeatStops', () => {
    it('should repeat the points every period up to the total, as fractions of the total', () => {
        expect(
            repeatStops(
                2,
                [
                    ['a', 0],
                    ['b', 1],
                ],
                5,
            ),
        ).toEqual([
            ['a', 0],
            ['b', 0.2],
            ['a', 0.4],
            ['b', 0.6],
            ['a', 0.8],
            ['b', 1],
        ]);
    });

    it('should drop the points past the total', () => {
        expect(
            repeatStops(
                2,
                [
                    ['a', 0],
                    ['b', 1.5],
                ],
                3,
            ),
        ).toEqual([
            ['a', 0],
            ['b', 0.5],
            ['a', 2 / 3],
        ]);
    });

    it('should keep every position within 0 to 1 for a period that does not divide the total', () => {
        const stops = repeatStops(
            1.7,
            [
                ['x', 0],
                ['y', 1.1],
                ['z', 1.7],
            ],
            360,
        );
        expect(stops.every(([, at]) => at >= 0 && at <= 1)).toBe(true);
        expect(stops.length).toBeGreaterThan(600);
    });
});
