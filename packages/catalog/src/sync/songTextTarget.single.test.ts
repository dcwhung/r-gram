import type { ScanFile } from '../scan/scanFiles';
import { songTextTarget } from './songTextTarget';

/** CR-022（D190）：單曲嘅歌曲文字檔以「年份 + 序號」認，新檔名開頭都係「年份 序號」 */
const FOLDER = 'single-01-singles';
const key = (name: string) => `${FOLDER}/${name}`;
const file = (name: string): ScanFile => ({ key: key(name), etag: `"${name}"`, bytes: 10 });

const target = (files: ScanFile[], textKey: string | null = null) =>
    songTextTarget({
        folder: FOLDER,
        no: 3,
        title: '心照一生',
        files,
        stored: { audioKey: key('2014 01 心照一生.m4a'), textKey },
        single: { year: 2014, seq: 1 },
    });

describe('songTextTarget (single)', () => {
    it('should find the song text by year and sequence', () => {
        const result = target([
            file('2014 01 心照一生.m4a'),
            file('2014 01心照一生.txt'),
            file('03 別的歌.txt'),
        ]);
        expect(result).toMatchObject({
            audio: true,
            conflict: false,
            key: key('2014 01心照一生.txt'),
        });
    });

    it('should name a new file with the year and sequence', () => {
        const result = target([file('2014 01 心照一生.m4a')]);
        expect(result).toMatchObject({ audio: true, file: null, key: key('2014 01 心照一生.txt') });
    });

    it('should see no audio when only another year has one', () => {
        expect(target([file('2014 02 誓要入刀山.m4a')]).audio).toBe(false);
    });
});
