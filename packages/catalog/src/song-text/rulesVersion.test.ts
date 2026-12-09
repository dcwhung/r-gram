import { SONG_TEXT_RULES_VERSION, songTextSourceTag } from './rulesVersion';

describe('songTextSourceTag', () => {
    const ETAG = '"9b2cf535f27731c974343645a3985328"';

    it('should differ from the plain ETag so values stored before the rules version count as stale', () => {
        expect(songTextSourceTag(ETAG)).not.toBe(ETAG);
        expect(songTextSourceTag(ETAG)).toContain(ETAG);
    });

    it('should use the current rules version by default', () => {
        expect(songTextSourceTag(ETAG)).toBe(songTextSourceTag(ETAG, SONG_TEXT_RULES_VERSION));
    });

    it('should change when the rules version changes', () => {
        const older = songTextSourceTag(ETAG, SONG_TEXT_RULES_VERSION - 1);
        expect(older).not.toBe(songTextSourceTag(ETAG));
    });

    it('should change when the ETag changes', () => {
        expect(songTextSourceTag('"a"')).not.toBe(songTextSourceTag('"b"'));
    });
});
