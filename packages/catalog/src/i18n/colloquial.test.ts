import { COLLOQUIAL, messageEntries } from './colloquial';

describe('COLLOQUIAL', () => {
    it.each(['而家播放', '我哋的收藏', '畀你聽', '攞歌詞', '唔得', '點解'])(
        'should catch the colloquial sample %j',
        (text) => {
            expect(COLLOQUIAL.test(text)).toBe(true);
        },
    );

    it.each(['現在播放', '我的收藏', '沒有權限', '此帳戶沒有管理權限。'])(
        'should accept the written Chinese sample %j',
        (text) => {
            expect(COLLOQUIAL.test(text)).toBe(false);
        },
    );
});

describe('messageEntries', () => {
    it('should list every message with its path when the dictionary is nested', () => {
        const messages = { a: '一', b: { c: '二', d: { e: '三' } } };
        expect(messageEntries(messages, 'zh')).toEqual([
            ['zh.a', '一'],
            ['zh.b.c', '二'],
            ['zh.b.d.e', '三'],
        ]);
    });

    it('should ignore values that are not messages', () => {
        expect(messageEntries({ a: 1, b: null }, 'zh')).toEqual([]);
    });
});
