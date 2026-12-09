import { browserStorage, type KeyValueStorage, readJson, writeJson } from './storage';

const KEY = 'rgram.test.v1';
const FALLBACK = 'fallback';

const memoryStorage = (initial: Record<string, string> = {}) => {
    const items = new Map(Object.entries(initial));
    const storage: KeyValueStorage = {
        getItem: (key) => items.get(key) ?? null,
        setItem: (key, value) => void items.set(key, value),
    };
    return { storage, items };
};

const throwing: KeyValueStorage = {
    getItem: () => {
        throw new DOMException('denied', 'SecurityError');
    },
    setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
    },
};

const asText = (value: unknown): string => (typeof value === 'string' ? value : FALLBACK);

describe('browserStorage', () => {
    afterEach(() => vi.restoreAllMocks());

    it('should return localStorage when it is available', () => {
        expect(browserStorage()).toBe(globalThis.localStorage);
    });

    it('should return null when reading localStorage throws (blocked site data)', () => {
        vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
            throw new DOMException('denied', 'SecurityError');
        });
        expect(browserStorage()).toBeNull();
    });
});

/* A-011：本機 JSON 讀寫（讀唔到 = 預設；寫唔到就算） */
describe('readJson', () => {
    it('should parse the stored JSON through the module parser', () => {
        const { storage } = memoryStorage({ [KEY]: JSON.stringify('saved') });
        expect(readJson(storage, KEY, asText, FALLBACK)).toBe('saved');
    });

    it('should let the parser reject a stored value of the wrong shape', () => {
        const { storage } = memoryStorage({ [KEY]: JSON.stringify(42) });
        expect(readJson(storage, KEY, asText, FALLBACK)).toBe(FALLBACK);
    });

    it.each([
        ['no storage', null],
        ['no record', memoryStorage().storage],
        ['an empty record', memoryStorage({ [KEY]: '' }).storage],
        ['broken JSON', memoryStorage({ [KEY]: '{' }).storage],
        ['a storage that throws', throwing],
    ])('should fall back with %s', (_name, storage) => {
        expect(readJson(storage, KEY, asText, FALLBACK)).toBe(FALLBACK);
    });
});

describe('writeJson', () => {
    it('should store the value as JSON', () => {
        const { storage, items } = memoryStorage();
        writeJson(storage, KEY, { saved: true });
        expect(items.get(KEY)).toBe('{"saved":true}');
    });

    it('should not throw when there is no storage or writing fails', () => {
        expect(() => writeJson(null, KEY, 1)).not.toThrow();
        expect(() => writeJson(throwing, KEY, 1)).not.toThrow();
    });
});
