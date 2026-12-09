import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { testMv } from '../mv/testing/testMv';
import { createTestPlayback } from '../playback/testing/testPlayback';
import { App } from './App';
import type { StartupDeps } from './startup/startupDeps';

/** 唱片夾嘅 play：讀屏名講埋會播邊首（B-088 ③），呢度只理係 play（唔撞「播放 MV」、「播放模式」） */
const PLAY = /^播放(《|$)/;

/** 兩行佔位歌詞（唔係真歌詞），隔半秒：喺同一秒入面，snapshot 嘅秒數唔會變 */
const LYRICS = {
    synced: true,
    lines: [
        { t: 1000, text: '佔位第一行' },
        { t: 1500, text: '佔位第二行' },
    ],
};

const catalogWithLyrics = () => {
    const catalog = sampleDocument();
    const first = catalog.albums[0]?.tracks[0];
    if (first) first.lyrics = '0123456789abcdef.json';
    return catalog;
};

const startup = (): StartupDeps => ({
    loadCatalog: () =>
        Promise.resolve({ status: 'ready', source: 'network', document: catalogWithLyrics() }),
    loadFonts: () => Promise.resolve(),
    loadImage: () => Promise.resolve(true),
});

/** 暫停之後等幾耐（幾格畫面）睇佢有冇郁 */
const PAUSED_WAIT_MS = 300;
const button = (name: string | RegExp) => screen.getByRole('button', { name });
/** 而家嗰句讀屏讀到嘅字（連續捲動每句有粗幼兩份，其中一份 aria-hidden） */
const current = () => {
    const line = document.querySelector('[aria-current="true"]');
    if (!line) return null;
    const texts = [...line.querySelectorAll('text')].filter(
        (text) => !text.closest('[aria-hidden="true"]'),
    );
    return texts.map((text) => text.textContent).join('');
};

/*
 * T-082（review W-074）：歌詞跟歌行嘅接線：引擎位置 → controller.positionSec → useHome clock → App →
 * HomeScene 嘅 PlaybackClock → Booklet（`playing`）。位置喺同一秒入面郁（冇 timeupdate），
 * 所以只有歌書自己每格（T-135 連續捲動，requestAnimationFrame）睇位置先跟得到；暫停 = 停喺嗰句（決定 5）
 */
describe('App booklet lyrics following the song', () => {
    beforeEach(() => {
        vi.stubGlobal(
            'matchMedia',
            vi.fn(() => ({ matches: true })),
        );
        vi.stubGlobal(
            'fetch',
            vi.fn(() => Promise.resolve(new Response(JSON.stringify(LYRICS)))),
        );
    });

    it('should move to the next line while playing and stay on it once paused', async () => {
        const { element, controller } = createTestPlayback();
        render(<App playback={controller} mv={testMv()} startup={startup()} />);
        await screen.findByRole('button', { name: '開啟歌單' });
        await userEvent.click(button('開啟歌單'));
        await userEvent.click(button(PLAY));
        element.currentTime = 1.2;
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await waitFor(() => expect(current()).toBe('佔位第一行'));
        element.currentTime = 1.6;
        await waitFor(() => expect(current()).toBe('佔位第二行'));
        await userEvent.click(button('暫停'));
        await act(() => new Promise((resolve) => setTimeout(resolve, PAUSED_WAIT_MS)));
        expect(current()).toBe('佔位第二行');
    });

    // W-086：暫停時冇每格睇；鎖屏跳位（timeupdate 令 store 嘅位置變）先行一格
    it('should follow a seek while paused', async () => {
        const { element, controller } = createTestPlayback();
        render(<App playback={controller} mv={testMv()} startup={startup()} />);
        await screen.findByRole('button', { name: '開啟歌單' });
        await userEvent.click(button('開啟歌單'));
        await userEvent.click(button(PLAY));
        element.currentTime = 1.6;
        await userEvent.click(button('歌書：歌詞及創作人員'));
        await waitFor(() => expect(current()).toBe('佔位第二行'));
        await userEvent.click(button('暫停'));
        element.currentTime = 1.2;
        act(() => element.advance(0));
        await waitFor(() => expect(current()).toBe('佔位第一行'));
    });
});
