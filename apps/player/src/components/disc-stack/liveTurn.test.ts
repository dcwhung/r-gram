import { createLiveTurn } from './liveTurn';

/* 第 22 版補三：擰緊旋鈕時碟疊嘅小數位置（旋鈕寫、碟疊讀；冇擰 = null） */
describe('createLiveTurn', () => {
    it('should start with no live position', () => {
        expect(createLiveTurn().read()).toBeNull();
    });

    it('should tell its listeners about a new position and stop when they leave', () => {
        const live = createLiveTurn();
        const listener = vi.fn();
        const leave = live.subscribe(listener);
        live.write(3.25);
        expect(live.read()).toBe(3.25);
        expect(listener).toHaveBeenCalledTimes(1);
        leave();
        live.write(null);
        expect(live.read()).toBeNull();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('should not tell anyone when the position does not change', () => {
        const live = createLiveTurn();
        const listener = vi.fn();
        live.subscribe(listener);
        live.write(null);
        expect(listener).not.toHaveBeenCalled();
    });
});
