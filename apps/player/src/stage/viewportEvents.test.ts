import { listenViewport } from './viewportEvents';

/* viewport 改變（A-015）：useStageFit 同 usePhoneLandscape 共用 */
describe('listenViewport', () => {
    it.each(['resize', 'orientationchange'])('should call back on %s', (name) => {
        const onChange = vi.fn();
        const stop = listenViewport(onChange);
        window.dispatchEvent(new Event(name));
        expect(onChange).toHaveBeenCalledTimes(1);
        stop();
    });

    it('should stop calling back once removed', () => {
        const onChange = vi.fn();
        listenViewport(onChange)();
        window.dispatchEvent(new Event('resize'));
        window.dispatchEvent(new Event('orientationchange'));
        expect(onChange).not.toHaveBeenCalled();
    });
});
