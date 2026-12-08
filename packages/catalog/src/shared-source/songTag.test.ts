import { isLiveSong, songTagOf, sourceKey } from './songTag';

describe('songTagOf', () => {
    it.each([
        ['阿波羅 (Live)', 'live', '阿波羅'],
        ['阿波羅（LIVE）', 'live', '阿波羅'],
        ['阿波羅 ( live ) ', 'live', '阿波羅'],
        ['阿波羅 (Ｌｉｖｅ)', 'live', '阿波羅'],
        ['發現號 (Bonus Track)', 'bonus', '發現號'],
        ['發現號（bonus track）', 'bonus', '發現號'],
        ['發現號 (BonusTrack)', 'bonus', '發現號'],
    ])('should read %j as %s with base %j', (title, tag, base) => {
        expect(songTagOf(title)).toEqual({ tag, base });
    });

    it.each(['Alive', '太平門', 'Live (Studio)', '(Live) 開場', 'Live'])(
        'should find no tag in %j',
        (title) => {
            expect(songTagOf(title).tag).toBeNull();
        },
    );

    // S-678：淨係標記、冇歌名 = 唔當標記（唔會令唔相關嘅歌 key 都係空字串）
    it.each(['(Live)', '（Bonus Track）', ' (live) '])(
        'should not read %j as a tag on its own',
        (title) => {
            expect(songTagOf(title)).toEqual({ tag: null, base: title.normalize('NFKC').trim() });
        },
    );

    it('should only read the last tag', () => {
        expect(songTagOf('歌 (Live) (Bonus Track)')).toEqual({ tag: 'bonus', base: '歌 (Live)' });
    });
});

describe('isLiveSong', () => {
    it('should treat every song on a live album as live', () => {
        expect(isLiveSong('live', 'Tears')).toBe(true);
    });

    it('should treat a (Live) song on any album as live', () => {
        expect(isLiveSong('best', '阿波羅 (Live)')).toBe(true);
    });

    it('should treat a (Bonus Track) song as a studio song, even on a live album', () => {
        expect(isLiveSong('live', '發現號 (Bonus Track)')).toBe(false);
    });

    it('should treat other songs as studio songs', () => {
        expect(isLiveSong('album', 'Alive')).toBe(false);
    });
});

describe('sourceKey', () => {
    it('should match the same song with and without a tag', () => {
        expect(sourceKey('阿波羅 (Live)')).toBe(sourceKey('阿波羅'));
        expect(sourceKey('發現號 (Bonus Track)')).toBe(sourceKey('發現號'));
    });

    it('should ignore width, case and spaces like titleKey', () => {
        expect(sourceKey('Simple Love Song')).toBe(sourceKey('ＳｉｍｐｌｅＬｏｖｅＳｏｎｇ'));
    });

    it('should tell different songs apart', () => {
        expect(sourceKey('Alive')).not.toBe(sourceKey('A'));
    });
});
