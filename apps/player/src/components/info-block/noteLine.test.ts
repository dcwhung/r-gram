import { fitNote, noteOf } from './noteLine';

/** 每個字闊 10（測試用量度） */
const width = (text: string) => Array.from(text).length * 10;

/* T-159（Functional Spec D201；設計稿第 26 版補一 fitNote()） */
describe('noteOf', () => {
    it('should give the note of a single', () => {
        expect(noteOf({ note: '電影主題曲' })).toBe('電影主題曲');
    });

    it('should trim the note', () => {
        expect(noteOf({ note: '  電影主題曲 ' })).toBe('電影主題曲');
    });

    // 冇簡介：舊 catalog 冇欄、null、得空白
    it.each([{}, { note: null }, { note: '   ' }, { note: '' }])(
        'should give nothing when there is no note (%o)',
        (track) => {
            expect(noteOf(track)).toBeNull();
        },
    );
});

describe('fitNote', () => {
    it('should keep a note that fits exactly', () => {
        expect(fitNote('一二三四五', 50, width)).toBe('一二三四五');
    });

    it('should cut a note one character too long and add an ellipsis that fits', () => {
        expect(fitNote('一二三四五六', 50, width)).toBe('一二三四…');
    });

    it('should count characters outside the basic plane as one', () => {
        expect(fitNote('𠮷𠮷𠮷𠮷', 30, width)).toBe('𠮷𠮷…');
    });

    it('should give only the ellipsis when not even one character fits', () => {
        expect(fitNote('一二三', 15, width)).toBe('…');
    });
});
