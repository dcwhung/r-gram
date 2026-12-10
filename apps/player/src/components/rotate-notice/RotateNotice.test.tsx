import { render, screen } from '@testing-library/react';
import { act } from 'react';
import { DISC_STYLE } from '../disc/discStyle';
import { RotateNotice } from './RotateNotice';
import type { RotateView } from './rotateView';

const VIEW: RotateView = {
    key: 'apollo-18-07',
    state: 'playing',
    statusKey: 'miniTurntable.playing',
    albumTitle: 'Apollo 18',
    year: 2004,
    title: '太空漫遊',
    trackNo: 7,
    elapsedText: '0:43 / 4:31',
    progress: 0.25,
    armPose: 'playing',
    spinning: true,
    accent: '#2f8f57',
    glow: '#7fd6a2',
    coverUrl: null,
    thumbUrl: null,
    discStyle: DISC_STYLE.VINYL_LABEL,
    identity: null,
    face: 'cover',
    cover: {
        accent: '#2f8f57',
        coverUrl: null,
        thumbUrl: null,
        discStyle: DISC_STYLE.VINYL_LABEL,
        identity: null,
    },
};

const renderView = (view: RotateView | null) => render(<RotateNotice view={view} />);

describe('RotateNotice hint', () => {
    it('should explain the limit and ask to turn the device back upright, in written Chinese', () => {
        renderView(null);
        expect(screen.getByRole('alert')).toHaveTextContent('本應用程式不支援橫向操作');
        expect(screen.getByRole('alert')).toHaveTextContent('請將裝置轉回直向，繼續使用');
    });

    it('should keep the info out of the alert so each second is not announced', () => {
        renderView(VIEW);
        expect(screen.getByRole('alert')).not.toHaveTextContent('太空漫遊');
    });

    it('should hide the decorative drawings from assistive technology', () => {
        const { container } = renderView(VIEW);
        container.querySelectorAll('svg').forEach((svg) => {
            expect(svg).toHaveAttribute('aria-hidden', 'true');
            expect(svg).toHaveAttribute('focusable', 'false');
        });
    });
});

describe('RotateNotice idle', () => {
    it('should show the app icon and name and no song info when nothing is loaded', () => {
        const { container } = renderView(null);
        expect(screen.getByText('R Gram')).toBeInTheDocument();
        expect(container.querySelector('img[src$="icon-192.png"]')).not.toBeNull();
        expect(container.querySelector('[data-part="rotate-progress"]')).toBeNull();
    });

    it('should keep the empty platter with its three screws', () => {
        const { container } = renderView(null);
        expect(container.querySelectorAll('[data-part="screw"]')).toHaveLength(3);
        expect(container.querySelector('[data-part="rotate-arm"]')).not.toBeNull();
    });
});

describe('RotateNotice with a loaded song', () => {
    const flush = () => act(() => vi.runAllTimersAsync());
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    it('should show album, year, song title and the status line', async () => {
        renderView(VIEW);
        await flush();
        expect(screen.getByText('Apollo 18')).toBeInTheDocument();
        expect(screen.getByText(/2004/)).toBeInTheDocument();
        expect(screen.getByText('太空漫遊')).toBeInTheDocument();
        expect(screen.getByText('播放中：第 07 首 · 0:43 / 4:31')).toBeInTheDocument();
    });

    it('should show the paused label and keep the progress bar', async () => {
        const { container } = renderView({
            ...VIEW,
            state: 'paused',
            statusKey: 'miniTurntable.paused',
            armPose: 'lifted',
        });
        await flush();
        expect(screen.getByText('已暫停：第 07 首 · 0:43 / 4:31')).toBeInTheDocument();
        expect(container.querySelector('[data-part="rotate-progress"]')).not.toBeNull();
    });

    it('should show the failed label without a time', async () => {
        renderView({ ...VIEW, state: 'failed', statusKey: 'track.failed', elapsedText: null });
        await flush();
        expect(screen.getByText('未能播放：第 07 首')).toBeInTheDocument();
    });

    it('should fill the progress line by the played fraction', async () => {
        const { container } = renderView(VIEW);
        await flush();
        const fill = container.querySelector<HTMLElement>('[data-part="rotate-progress-fill"]');
        expect(fill?.style.width).toBe('25%');
    });

    // CR-026 D214：用唱臂元件嘅 side="left"（同細唱片機一樣），唔再自己包 scale(-1 1)
    it('should draw the arm mirrored so the J hook faces the other way', async () => {
        const { container } = renderView(VIEW);
        await flush();
        const arm = container.querySelector('[data-part="rotate-arm"]');
        const side = arm?.querySelector('[data-part="arm-side"]');
        expect(side).toHaveAttribute('data-side', 'left');
        expect(side).toHaveAttribute('transform', 'translate(1608 512) rotate(40) scale(-1 1)');
    });

    // CR-026 D213：反向唱臂嘅落影同主畫面一樣向左下（之前鏡像咗去右下）；第一格唱臂升起轉入，影移遠
    it('should keep the arm shadow to the lower left on screen', async () => {
        const { container } = renderView(VIEW);
        await flush();
        const shadow = container.querySelector<SVGElement>('[data-part="arm-shadow"]');
        expect(shadow?.style.transform).toBe('translate(13.2px, 61.3px)');
    });

    // W-100：有歌載入嘅第一格唔好閃一下 R Gram logo
    it('should not flash the app logo while the first song is about to come in', () => {
        renderView(VIEW);
        expect(screen.queryByText('R Gram')).toBeNull();
    });

    // W-101：封面大細、資訊欄邊距、提示離底只有一個來源（版面表）
    it('should take the cover size and info margins from the layout table', () => {
        const { container } = renderView(VIEW);
        const root = container.firstElementChild as HTMLElement;
        expect(root.style.getPropertyValue('--rotate-cover')).toBe('150px');
        expect(root.style.getPropertyValue('--rotate-info-left')).toBe('372px');
        expect(root.style.getPropertyValue('--rotate-info-right')).toBe('44px');
        expect(root.style.getPropertyValue('--rotate-hint-bottom')).toBe('22px');
    });

    // S-732：「·」純分隔，讀屏唔讀
    it('should hide the year separator from assistive technology', async () => {
        const { container } = renderView(VIEW);
        await flush();
        expect(container.querySelector('.rotate-notice__album i')).toHaveAttribute(
            'aria-hidden',
            'true',
        );
    });
});
