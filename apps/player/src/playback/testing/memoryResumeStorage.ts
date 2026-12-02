/*
 * 測試用嘅記憶體 storage（`getItem`、`setItem`、`removeItem`）：記低寫咗幾多次；
 * `failing = true` = 每個操作都 throw（模擬私密瀏覽、空間滿）。
 */
export interface MemoryResumeStorage {
    readonly items: Map<string, string>;
    writes: number;
    failing: boolean;
    getItem(key: string): string | null;
    setItem(key: string, value: string): void;
    removeItem(key: string): void;
}

const blocked = () => {
    throw new DOMException('blocked', 'SecurityError');
};

export const memoryResumeStorage = (initial: Record<string, string> = {}): MemoryResumeStorage => {
    const storage: MemoryResumeStorage = {
        items: new Map(Object.entries(initial)),
        writes: 0,
        failing: false,
        getItem: (key) => (storage.failing ? blocked() : (storage.items.get(key) ?? null)),
        setItem: (key, value) => {
            if (storage.failing) blocked();
            storage.writes += 1;
            storage.items.set(key, value);
        },
        removeItem: (key) => {
            if (storage.failing) blocked();
            storage.items.delete(key);
        },
    };
    return storage;
};
