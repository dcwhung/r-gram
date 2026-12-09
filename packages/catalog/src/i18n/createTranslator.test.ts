import { createTranslator } from './createTranslator';

const messages = {
    app: { version: 'v{version}', title: '唱片機' },
    mode: { label: '播放模式：{mode}', order: '順序播放', shuffle: '隨機播放' },
    range: '{min} 至 {max}',
} as const;

const t = createTranslator(messages);

describe('createTranslator', () => {
    it('should return the message when the key has no parameters', () => {
        expect(t('app.title')).toBe('唱片機');
    });

    it('should fill in every parameter when they are given', () => {
        expect(t('range', { min: 1, max: '9' })).toBe('1 至 9');
    });

    it('should accept a message as the parameter of another message', () => {
        expect(t('mode.label', { mode: t('mode.shuffle') })).toBe('播放模式：隨機播放');
    });

    it('should accept a key chosen at run time when the messages have no parameters', () => {
        const modes = ['order', 'shuffle'] as const;
        expect(modes.map((mode) => t(`mode.${mode}`))).toEqual(['順序播放', '隨機播放']);
    });

    it('should leave the placeholder when a parameter is missing at run time', () => {
        const untyped = t as (key: string, params?: Record<string, unknown>) => string;
        expect(untyped('app.version', {})).toBe('v{version}');
        expect(untyped('app.version')).toBe('v{version}');
    });

    it('should reject wrong keys and parameters at compile time', () => {
        // @ts-expect-error 冇呢個 key
        expect(() => t('app.titel')).toThrow(TypeError);
        // @ts-expect-error 呢句要 version
        t('app.version');
        // @ts-expect-error 參數名打錯
        t('app.version', { versoin: '1' });
        // @ts-expect-error 漏咗 max
        t('range', { min: 1 });
        // @ts-expect-error 呢句冇參數
        t('app.title', { junk: 1 });
        // @ts-expect-error key 要去到最尾一層
        expect(() => t('app')).toThrow(TypeError);
    });
});
