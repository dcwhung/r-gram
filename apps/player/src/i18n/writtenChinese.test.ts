import { COLLOQUIAL, messageEntries } from '@r-gram/catalog';
import { zhHant } from './zh-Hant';

/*
 * 介面文字一律書面語（Functional Spec FR-037）：掃晒語言檔每一句，見到廣東話口語字就 fail。
 * 只掃語言檔：歌名、歌詞係資料，可以有口語字。字表喺 @r-gram/catalog（三個 app 共用，audit A-006）
 */
const strings = () => messageEntries(zhHant, 'zhHant');

describe('player copy', () => {
    it('should use written Chinese only (no Cantonese colloquial characters)', () => {
        expect(strings().filter(([, text]) => COLLOQUIAL.test(text))).toEqual([]);
    });

    it('should not contain empty messages', () => {
        expect(strings().filter(([, text]) => text.trim() === '')).toEqual([]);
    });
});
