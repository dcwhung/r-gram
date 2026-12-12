import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import packageJson from '../../../package.json';
import type { PreloadStatus } from '../../app/startup/useBoot';
import { SPLIT_PRELOAD } from '../../stage/layouts/duoSplit';
import { Stage } from '../../stage/Stage';
import { PreloadScreen } from './PreloadScreen';

const status = (overrides: Partial<PreloadStatus> = {}): PreloadStatus => ({
    phase: 'loading',
    progress: 0,
    exit: 'shown',
    retry: vi.fn(),
    onBarMoving: vi.fn(),
    ...overrides,
});

const renderPreload = (value: PreloadStatus) => {
    const { container } = render(
        <Stage>
            <PreloadScreen status={value} />
        </Stage>,
    );
    const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
    return { container, part };
};

/* Functional Spec US-001、FR-001、FR-034；設計稿第 18 版「Preload」 */
describe('PreloadScreen', () => {
    // T-137（用戶 2026-12-03）：唔顯示百分比數字，進度只靠進度線；讀屏照讀 progressbar 嘅數值
    it('should show the waving flag behind the real progress as a bar without a number', () => {
        const { container, part } = renderPreload(status({ progress: 1 / 3 }));
        expect(container.querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
        const bar = screen.getByRole('progressbar', { name: '載入中' });
        expect(bar).toHaveAttribute('aria-valuenow', '33');
        expect(part('percent')).toBeNull();
        expect(container.querySelector('.preload-percent')).toBeNull();
        expect(screen.queryByText('033')).toBeNull();
        expect(part('bar-fill')).toHaveStyle({ strokeDashoffset: String(1 - 1 / 3) });
    });

    it('should show the app name, the unofficial notice and the version under the progress', () => {
        renderPreload(status());
        expect(screen.getByText('R Gram')).toBeInTheDocument();
        // 中間係全形空格；Testing Library 會將空白正規化
        expect(
            screen.getByText(new RegExp(`^歌迷自製\\s非官方\\s·\\sv${packageJson.version}$`)),
        ).toBeInTheDocument();
    });

    // US-001：完全冇資料 → 顯示錯誤同重試掣
    it('should replace the progress with an error and a retry button when there is no catalog', async () => {
        const value = status({ phase: 'failed', progress: 1 / 3 });
        renderPreload(value);
        expect(screen.queryByRole('progressbar')).toBeNull();
        expect(screen.getByRole('alert')).toHaveTextContent('未能載入唱片資料');
        await userEvent.click(screen.getByRole('button', { name: '重試' }));
        expect(value.retry).toHaveBeenCalledTimes(1);
        expect(screen.getByText('R Gram')).toBeInTheDocument();
    });

    it('should let the keyboard press retry', async () => {
        const value = status({ phase: 'failed' });
        renderPreload(value);
        screen.getByRole('button', { name: '重試' }).focus();
        await userEvent.keyboard('{Enter}');
        expect(value.retry).toHaveBeenCalledTimes(1);
    });

    // B-075 ④（S-146）：重試掣㩒完就消失：焦點唔可以跌去 body。載入中 → 進度線；再失敗 → 重試掣
    it('should keep the focus on the screen after a retry, and back on retry if it fails again', async () => {
        const failed = status({ phase: 'failed' });
        const { rerender } = render(
            <Stage>
                <PreloadScreen status={failed} />
            </Stage>,
        );
        const show = (value: PreloadStatus) =>
            rerender(
                <Stage>
                    <PreloadScreen status={value} />
                </Stage>,
            );
        screen.getByRole('button', { name: '重試' }).focus();
        await userEvent.keyboard('{Enter}');
        show(status({ phase: 'loading', progress: 1 / 3 }));
        expect(screen.getByRole('progressbar')).toHaveFocus();
        show(failed);
        expect(screen.getByRole('button', { name: '重試' })).toHaveFocus();
    });

    it('should not take the focus when the first load fails on its own', () => {
        renderPreload(status({ phase: 'failed' }));
        expect(document.body).toHaveFocus();
    });

    // T-137：進度線仲行緊（CSS 過場）就話畀 useBoot 知，Preload 等佢行完先淡出
    it('should tell whether the bar fill is still moving', () => {
        const value = status({ progress: 1 });
        renderPreload(value);
        // jsdom 冇 Web Animations：當冇過場，即刻係「停咗」
        expect(value.onBarMoving).toHaveBeenLastCalledWith(false);
    });

    // 「成塊旗淡出」由 CSS 做（preload.css；減少動態效果冇過場）：呢度只標記狀態，淡出期間唔收㩒
    it('should mark the screen as leaving while it fades out', () => {
        const { part } = renderPreload(status({ phase: 'ready', progress: 1, exit: 'leaving' }));
        expect(part('preload')).toHaveAttribute('data-exit', 'leaving');
    });

    // FR-039：高身手機底部嘅嘢貼底
    it('should keep the progress and the text at the bottom on tall phones', () => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 360 });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });
        const { part } = renderPreload(status());
        const extra = 800 / (360 / 1080) - 1920;
        expect(part('preload-bottom')).toHaveAttribute('transform', `translate(0 ${extra})`);
    });

    // T-091f（CR-030）：Duo 打開・橫成個舞台一個 Preload（SPLIT_PRELOAD）：唔貼底、重試掣感應範圍 64（B-159）
    it('should lay out the split stage preload from its own table', () => {
        Object.defineProperty(window, 'innerWidth', { configurable: true, value: 876 });
        Object.defineProperty(window, 'innerHeight', { configurable: true, value: 612 });
        const { container } = render(
            <Stage mode="split">
                <PreloadScreen status={status({ phase: 'failed' })} preload={SPLIT_PRELOAD} />
            </Stage>,
        );
        const part = (name: string) => container.querySelector(`[data-part="${name}"]`);
        expect(container.querySelector('.preload-svg')).toHaveAttribute('viewBox', '0 0 1080 755');
        expect(part('preload-bottom')).toHaveAttribute('transform', 'translate(0 0)');
        const { retry, message } = SPLIT_PRELOAD.failure;
        expect(part('hit')).toHaveAttribute('y', String(retry.y - retry.hit / 2));
        expect(part('hit')).toHaveAttribute('height', String(retry.hit));
        expect(screen.getByRole('alert')).toHaveAttribute('y', String(message.y));
        expect(screen.getByText('R Gram')).toHaveAttribute('y', String(SPLIT_PRELOAD.name.y));
    });
});
