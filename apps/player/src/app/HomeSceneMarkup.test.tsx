import { render } from '@testing-library/react';
import { vi } from 'vitest';
import { sampleDocument } from '../catalog/testing/catalogFixtures';
import { IDLE_PLAYBACK, type PlaybackState } from '../playback/playbackState';
import { estimateTextWidth } from '../utils/textMeasure';
import { HomeScene } from './HomeScene';
import { homeView } from './homeView';
import { INITIAL_STAGE, type StageState } from './stageReducer';

// 快照唔跟 package.json 版本：升版本唔應該令快照失敗（CUI-0003）
vi.mock('../config/appVersion', () => ({ APP_VERSION: '0.0.0-snapshot' }));

/*
 * B-152：SVG id 靠 React useId 計數，樹入面任何位加一個 useId 就會令全部快照失效。記低每個 useSvgId 出嘅 id，
 * 快照入面換成「前綴 + 同前綴第幾個」嘅穩定 token（同一個前綴嘅次序先會影響佢）
 */
const svgIds = vi.hoisted(() => new Map<string, string>());
vi.mock('../components/svgId', async (importOriginal) => {
    const original = await importOriginal<typeof import('../components/svgId')>();
    return {
        useSvgId: (prefix: string) => {
            const id = original.useSvgId(prefix);
            if (!svgIds.has(id)) {
                const nth = [...svgIds.keys()].filter((known) => known.startsWith(`${prefix}-`));
                svgIds.set(id, `${prefix}-id${nth.length}`);
            }
            return id;
        },
    };
});

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** useId 計數換成穩定 token；id 後面唔可以再接英數（`disc-clip-r1` 唔會食咗 `disc-clip-r13`） */
const withStableIds = (markup: string) =>
    [...svgIds].reduce(
        (text, [id, token]) =>
            text.replace(new RegExp(`${escapeRegExp(id)}(?![a-zA-Z0-9])`, 'g'), token),
        markup,
    );

const handlers = {
    onSpindle: () => {},
    onBooklet: () => {},
    onMv: () => {},
    onMode: () => {},
    onCloseList: () => {},
    onTurnStart: () => {},
    onTurn: () => {},
    onTurnEnd: () => {},
    onTurnCancel: () => {},
    onFavourites: () => {},
    onReturnToLoaded: () => {},
    onFavourite: () => {},
    onOpenList: () => {},
    onFocusListTrack: () => {},
    onPlayListTrack: () => {},
};

const PLAYING: PlaybackState = {
    ...IDLE_PLAYBACK,
    status: 'playing',
    albumId: 'apollo-18',
    trackId: 'apollo-18-01',
};
const PAUSED: PlaybackState = { ...PLAYING, status: 'paused' };

const markupOf = (stage: Partial<StageState>, playback: PlaybackState = IDLE_PLAYBACK) => {
    svgIds.clear();
    const view = homeView(
        sampleDocument(),
        { ...INITIAL_STAGE, scene: 'home', viewAlbumId: 'apollo-18', ...stage },
        playback,
    );
    const { container } = render(
        <HomeScene view={view} handlers={handlers} measure={estimateTextWidth} />,
    );
    return withStableIds(container.innerHTML);
};

/*
 * T-091c（CR-030）：手機零改變。拆 Turntable（碟同字母盤分開）、唱臂讀版面嘅 `side`、加打開・橫兩屏之前，
 * 喺 develop 錄低手機主頁每個狀態 render 出嚟嘅完整 markup（連 StageSvg）；之後一個字都唔可以變。
 * 真係要改手機畫面：先改設計稿並取得確認，再用 `vitest -u` 更新
 */
describe('HomeScene phone markup', () => {
    it.each<[string, Partial<StageState>, PlaybackState?]>([
        ['with no song chosen', {}],
        ['while playing', { selectedTrackId: 'apollo-18-01' }, PLAYING],
        ['while paused', { selectedTrackId: 'apollo-18-01' }, PAUSED],
        ['with the dial open', { scene: 'discChange' }, PLAYING],
        ['holding another disc', { viewAlbumId: 'room' }, PLAYING],
        ['with the arc list open', { scene: 'list', selectedTrackId: 'apollo-18-01' }, PLAYING],
        ['with the booklet open', { overlay: 'booklet', selectedTrackId: 'apollo-18-01' }, PLAYING],
    ])('should render the phone home scene %s unchanged', (_name, stage, playback) => {
        expect(markupOf(stage, playback)).toMatchSnapshot();
    });
});
