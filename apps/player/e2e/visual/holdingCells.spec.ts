/*
 * 截圖基準：第 18–19 版嘅長歌名同「拎住另一隻碟」格（淨係高身手機，shoot.ts）。
 *   長歌名：歌名較長（縮字）、好長（斷兩行）、好長 + 唱臂泊位（MV 收返之後）；拎住另一隻碟時播緊嘅歌名好長／超長。
 *   歌名用設計稿 VIEWS 嗰幾格嘅示範歌名，經 catalogOverride 換第一隻碟第一首（碟、次序唔郁）。
 *   播緊時：揀碟（字母盤開住、指住播緊嗰隻）、轉到另一隻碟、手上拎住另一隻碟、拎住時播緊嗰隻碟播完咗（「已播完」）。
 */
import type { Page } from '@playwright/test';
import { t } from '../../src/i18n/t';
import { albumAt, bootApp, controls, FEATURED_TRACK } from '../fixtures/app';
import { audioPathFor } from '../fixtures/catalog';
import { serveCatalog, withTrackTitle } from '../fixtures/catalogOverride';
import { openDial, turnDialTo } from '../fixtures/dial';
import { FAKE_ORIGIN } from '../fixtures/env';
import { press, pressOnHit } from '../fixtures/gestures';
import { seekAudioNearEnd } from '../fixtures/mediaProbe';
import { fulfilLongAudio } from '../fixtures/network';
import { expect, test } from '../fixtures/test';
import { audioUrl, expectAudioPlaying, holdDisc, playFirstTrack } from '../flows/steps';
import type { E2eDevice } from '../projects';
import { shootSettled, skipUnlessExtraCellsDevice } from './shoot';

/** 設計稿 VIEWS「歌名較長（縮字）」「歌名好長（斷兩行）」「拎住另一隻碟：播緊嘅歌名超長」嘅示範歌名（資料，唔翻譯） */
const TITLE_SHRINK = '歌名較長嘅示範要縮細啲字先放得落';
const TITLE_LONG = '歌名好長好長嘅示範一行點都放唔落 (Live 2021)';
const TITLE_VERY_LONG = '一首非常非常長的歌名放不下這一欄的時候';

/** 拎住邊隻碟（第二隻） */
const OTHER_DISC = 1;
/** 播完嘅格：跳去歌尾前幾秒 */
const BEFORE_END_SEC = 0.3;

const tv = (page: Page) => page.getByRole('group', { name: t('mv.tv') });

const miniTurntable = (page: Page, key: 'backPlaying' | 'backEnded', title: string) =>
    page.getByRole('button', { name: t(`miniTurntable.${key}`, { title }) });

/** 第一隻碟第一首換歌名、開 app、播佢 */
const playTitled = async (page: Page, device: E2eDevice, title: string) => {
    await serveCatalog(page, withTrackTitle(0, FEATURED_TRACK.no, title));
    await bootApp(page);
    await playFirstTrack(page, device, { ...FEATURED_TRACK, title });
};

/** 開 MV 再㩒 ■：唱臂返泊位、暫停（設計稿「MV 收返之後」） */
const parkViaMv = async (page: Page, device: E2eDevice) => {
    await press(device, controls(page).mvButton);
    await expect(tv(page)).toBeVisible();
    await press(device, tv(page).getByRole('button', { name: t('mv.stop') }));
    await expect(tv(page)).toHaveCount(0);
};

test.describe('screenshot baselines: titles and holding', () => {
    test.beforeEach(({ device }) => skipUnlessExtraCellsDevice(device));

    test('a longer title shrinks', async ({ page, device }) => {
        await playTitled(page, device, TITLE_SHRINK);
        await shootSettled(page, 'title-shrink');
    });

    test('a long title wraps; while holding; with the arm parked', async ({ page, device }) => {
        await playTitled(page, device, TITLE_LONG);
        await shootSettled(page, 'title-two-lines');
        await holdDisc(page, device, OTHER_DISC);
        await shootSettled(page, 'holding-title-long');
        await press(device, miniTurntable(page, 'backPlaying', TITLE_LONG));
        await expect(controls(page).sleevePlaying).toBeVisible();
        await parkViaMv(page, device);
        await shootSettled(page, 'title-two-lines-parked');
    });

    test('a very long title while holding', async ({ page, device }) => {
        await playTitled(page, device, TITLE_VERY_LONG);
        await holdDisc(page, device, OTHER_DISC);
        await shootSettled(page, 'holding-title-very-long');
    });

    test('choosing a disc while playing, then holding it', async ({ page, device }) => {
        await bootApp(page);
        await playFirstTrack(page, device);
        const { dial } = controls(page);
        // 輕㩒開、唔擰：指住播緊嗰隻碟（擰去第二隻再擰返嚟，碟疊停低嘅位置每次唔同）
        await openDial(page);
        await expect(dial).toHaveAttribute('aria-valuenow', '0');
        await shootSettled(page, 'playing-dial');
        await turnDialTo(page, dial, OTHER_DISC);
        await expect(dial).toHaveAttribute('aria-valuenow', String(OTHER_DISC));
        await shootSettled(page, 'playing-dial-other');
        await holdDisc(page, device, OTHER_DISC);
        await shootSettled(page, 'holding');
    });

    test('holding while the loaded disc ends', async ({ page, device }) => {
        const album = albumAt(0);
        const last = album.tracks.at(-1) as (typeof album.tracks)[number];
        // 最後一首用長音檔：擰碟、拎住之前唔會播完；拎住之後先跳去歌尾
        await page.route(`${FAKE_ORIGIN}${audioPathFor(album.id, last.no)}`, fulfilLongAudio);
        await bootApp(page);
        const ui = controls(page);
        await pressOnHit(page, device, ui.discFace);
        await expect(ui.arcList()).toBeFocused();
        // 頭尾相接：第一首上面係最後一首
        await page.keyboard.press('ArrowUp');
        await press(device, ui.sleeveIdle(0, last));
        await expectAudioPlaying(page, audioUrl(0, last.no));
        await holdDisc(page, device, OTHER_DISC);
        await seekAudioNearEnd(page, BEFORE_END_SEC);
        await expect(miniTurntable(page, 'backEnded', last.title)).toBeVisible();
        await shootSettled(page, 'holding-ended');
    });
});
