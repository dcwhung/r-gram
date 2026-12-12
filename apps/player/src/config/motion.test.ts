import { FEEDBACK_MAX_MS, MOTION } from './motion';

/** 歌書成個打開（設計稿 book-in 最長嗰部分完咗）。冇元件用，所以唔係 token（B-138），只用嚟鎖住各部分 */
const BOOKLET_OPEN_MS = 400;

describe('motion tokens', () => {
    it('should keep every feedback duration within the 300 ms rule', () => {
        const tooLong = Object.entries(MOTION.feedback).filter(([, ms]) => ms > FEEDBACK_MAX_MS);
        expect(FEEDBACK_MAX_MS).toBe(300);
        expect(tooLong).toEqual([]);
    });

    it('should use the scene durations confirmed in the mockup (Functional Spec CR-002)', () => {
        expect(MOTION.scene).toMatchObject({
            discChangeMs: 500,
            tonearmMs: 650,
            needleDropMs: 160,
            bookletCloseMs: 240,
            tvRiseMs: 800,
            crtOnMs: 220,
            crtOffMs: 150,
            tvDropMs: 450,
        });
    });

    // T-034：Preload 旗幟嘅時間線（設計稿 r-gram v16 anim.js 嘅 T：loadStart 0.25 → loadEnd 1.85 → flagFade 2.05–2.8）
    it('should use the preload timings of the v16 flag mockup', () => {
        expect(MOTION.scene).toMatchObject({
            flagFadeMs: 750,
            preloadHoldMs: 200,
            flagGustMs: 1000,
            preloadBarDelayMs: 200,
            preloadBarInMs: 300,
        });
        // v16 進度線由 0 行到 100 用 1.6 秒；真實進度有三項，每一步行三分之一
        const V16_FILL_MS = 1600;
        const ITEMS = 3;
        expect(MOTION.scene.preloadStepMs).toBe(Math.round(V16_FILL_MS / ITEMS / 10) * 10);
    });

    // T-036：設計稿第 18 版 SWAP_FADE_MS（唱臂、細掣、左上歌名淡出淡入）同 CSS 嘅字母盤淡入
    it('should use the chrome fade and dial fades of mockup version 18', () => {
        expect(MOTION.scene).toMatchObject({
            chromeFadeMs: 320,
            dialPlateFadeMs: 220,
            dialKeyFadeMs: 180,
        });
    });

    // T-126：設計稿第 22 版補一 MOTION.scaleRespreadMs（冇收藏 ↔ 有收藏時刻度重新分佈）
    it('should re-spread the knob scale over the time of mockup version 22 supplement 1', () => {
        expect(MOTION.scene.scaleRespreadMs).toBe(400);
    });

    it('should fit the staggered dial letters inside the disc-change duration', () => {
        const { dialKeyMs, dialKeyOpenStepMs, discChangeMs } = MOTION.scene;
        const DIAL_POSITIONS = 18;
        expect((DIAL_POSITIONS - 1) * dialKeyOpenStepMs + dialKeyMs).toBeLessThanOrEqual(
            discChangeMs,
        );
    });

    // 設計稿第 19 版 PANEL_FLOAT：歌單欄逐行飄落 460ms、每行遲 60ms、成欄最多攤開 560ms；停定 140ms 先出
    it('should use the track column entrance of mockup version 19', () => {
        expect(MOTION.scene).toMatchObject({
            columnRowInMs: 460,
            columnRowStaggerMs: 60,
            columnRowSpreadMs: 560,
        });
        expect(MOTION.input.columnSettleMs).toBe(140);
    });

    // B-154（用戶 2026-12-11；Duo 設計稿 MOTION.gridFloatMs、gridColumnStaggerMs）：分欄歌單欄轉位時每欄飄 460ms，
    // 一欄飄完先到下一欄（0／460／920）
    it('should float the grid columns one after another like the Duo mockup', () => {
        expect(MOTION.scene).toMatchObject({ gridFloatMs: 460, gridColumnStaggerMs: 460 });
        expect(MOTION.scene.gridColumnStaggerMs).toBeGreaterThanOrEqual(MOTION.scene.gridFloatMs);
    });

    // T-121（D127）：設計稿第 21 版 MOTION：㩒碟面歌單欄先收起 240ms；弧線歌單打開同歌書一樣（暗層 300ms，
    // 歌名遲 60ms 沿弧線展開 340ms）；第 23 版補四冇框，所以冇框線時長（listFrameMs 拎走）
    it('should collapse the column and open the arc list like the booklet (mockup version 21)', () => {
        const { scene } = MOTION;
        expect(scene).toMatchObject({
            columnCollapseMs: 240,
            listVeilMs: 300,
            listLineFanMs: 340,
            listLineFanDelayMs: 60,
        });
        expect(scene).not.toHaveProperty('listFrameMs');
        expect(scene.listVeilMs).toBe(scene.bookletVeilInMs);
        expect(scene.listLineFanMs).toBe(scene.bookletLineFanMs);
        expect(scene.listLineFanDelayMs).toBe(scene.bookletLineFanDelayMs);
        expect(scene.columnCollapseMs).toBeLessThanOrEqual(FEEDBACK_MAX_MS);
    });

    // T-163（CR-028 D216）：設計稿第 28 版：收弧線歌單係打開嘅倒轉，同歌書收返一樣（暗層 240、歌名收返 220），
    // 收完（listCloseMs）先轉場景狀態：每部分都喺佢之內完
    it('should close the arc list like the booklet (mockup version 28)', () => {
        const { scene } = MOTION;
        expect(scene).toMatchObject({ listVeilOutMs: 240, listLineFoldMs: 220, listCloseMs: 240 });
        expect(scene.listVeilOutMs).toBe(scene.bookletVeilOutMs);
        expect(scene.listLineFoldMs).toBe(scene.bookletLineFoldMs);
        expect(Math.max(scene.listVeilOutMs, scene.listLineFoldMs)).toBe(scene.listCloseMs);
    });

    // T-127（D142）：設計稿第 22 版補一 MOTION.miniReturnMs：大唱片機 ↔ 細唱片機過場（同 discChangeMs 一樣長）
    it('should move between the big and the mini turntable over the mockup duration', () => {
        expect(MOTION.scene.miniReturnMs).toBe(500);
        expect(MOTION.scene.miniReturnMs).toBe(MOTION.scene.discChangeMs);
    });

    // D127：取消「歌名由歌單欄飄落弧線」（第 19 版 LIST_FLOAT）
    it.each(['listRowFloatMs', 'listRowStaggerMs', 'listFrameDelayMs', 'listGhostOutMs'])(
        'should no longer carry the list float token %s',
        (name) => {
            expect(MOTION.scene).not.toHaveProperty(name);
        },
    );

    // S-152（B-083 ①）：㩒住旋鈕幾耐先開字母盤（輸入規則，減少動態效果都一樣）
    it('should open the dial after a short hold', () => {
        expect(MOTION.input.dialHoldMs).toBe(180);
    });

    // D99（用戶確認 3 秒）：播完最後一首隔幾耐變返未揀歌；Technical Spec 建議 endedReleaseMs
    it('should put the disc down 3 seconds after the last track', () => {
        expect(MOTION.input.endedReleaseMs).toBe(3000);
    });

    it('should only hold positive whole milliseconds', () => {
        const all = [
            ...Object.values(MOTION.feedback),
            ...Object.values(MOTION.scene),
            ...Object.values(MOTION.input),
        ];
        expect(all.every((ms) => Number.isInteger(ms) && ms > 0)).toBe(true);
    });

    // T-060：設計稿「MV 電視」嘅 CSS（tvRise、antennaOut／In、crtOn、crt-white、crtOff、tvDrop、tv-veil）同 TV_CLOSE_MS
    it('should use the TV timings of the mockup (rise, antenna, switch-on, switch-off, drop, veil)', () => {
        expect(MOTION.scene).toMatchObject({
            tvRiseMs: 800,
            tvAntennaOutMs: 350,
            tvAntennaOutDelayMs: 500,
            tvAntennaInMs: 150,
            crtOnDelayMs: 700,
            crtOnMs: 220,
            crtFlashOutMs: 200,
            crtFlashOutDelayMs: 720,
            crtFlashInMs: 100,
            crtOffMs: 150,
            tvDropDelayMs: 170,
            tvDropMs: 450,
            tvVeilInMs: 500,
            tvVeilOutMs: 450,
            tvCloseMs: 630,
        });
    });

    it('should not put the TV away before the switch-off and the drop have finished', () => {
        const { crtOffMs, tvDropDelayMs, tvDropMs, tvCloseMs } = MOTION.scene;
        expect(tvDropDelayMs).toBeGreaterThanOrEqual(crtOffMs);
        expect(tvCloseMs).toBeGreaterThanOrEqual(tvDropDelayMs + tvDropMs);
    });

    // T-072：設計稿第 18 版 book-in／book-out（暗層、曲詞編監）；第 23 版補四：冇框線，佢嘅開收時長拎走
    it('should use the booklet part timings of mockup version 18', () => {
        expect(MOTION.scene).toMatchObject({
            bookletVeilInMs: 300,
            bookletCreditInMs: 240,
            bookletCreditDelayMs: 40,
            bookletCreditStepMs: 40,
            bookletVeilOutMs: 240,
            bookletCreditOutMs: 160,
        });
        expect(MOTION.scene).not.toHaveProperty('bookletFrameOutMs');
        expect(MOTION.scene).not.toHaveProperty('bookletFrameInMs');
    });

    // 收返完先轉場景狀態：每部分都喺 bookletCloseMs 之內完；打開最遲嗰行曲詞編監（第 4 行）喺 BOOKLET_OPEN_MS 完
    it('should fit every booklet part inside the open and close durations', () => {
        const { scene } = MOTION;
        const LAST_CREDIT = 3;
        const lastCreditEnd =
            scene.bookletCreditDelayMs +
            LAST_CREDIT * scene.bookletCreditStepMs +
            scene.bookletCreditInMs;
        expect(lastCreditEnd).toBe(BOOKLET_OPEN_MS);
        expect(scene.bookletVeilInMs).toBeLessThanOrEqual(BOOKLET_OPEN_MS);
        const closing = [scene.bookletVeilOutMs, scene.bookletCreditOutMs];
        expect(Math.max(...closing)).toBe(scene.bookletCloseMs);
    });

    // T-082：設計稿 book-in／book-out 嘅歌詞部分；換行過場 0.3 秒（設計稿冇定）
    it('should use the booklet lyric timings and fit them inside the open and close durations', () => {
        const { scene } = MOTION;
        expect(scene).toMatchObject({
            bookletLineFanMs: 340,
            bookletLineFanDelayMs: 60,
            bookletLineFoldMs: 220,
            bookletPlainInMs: 300,
            bookletPlainInDelayMs: 80,
            bookletPlainOutMs: 200,
            lyricSeekGlideMs: 300,
        });
        // B-138：冇人用嘅 token 已刪
        expect(scene).not.toHaveProperty('bookletOpenMs');
        expect(scene).not.toHaveProperty('lyricAdvanceMs');
        expect(scene.bookletLineFanDelayMs + scene.bookletLineFanMs).toBe(BOOKLET_OPEN_MS);
        expect(scene.bookletPlainInDelayMs + scene.bookletPlainInMs).toBeLessThanOrEqual(
            BOOKLET_OPEN_MS,
        );
        expect(Math.max(scene.bookletLineFoldMs, scene.bookletPlainOutMs)).toBeLessThanOrEqual(
            scene.bookletCloseMs,
        );
    });

    // T-121（D129）：設計稿第 21 版 MOTION.eqBarMs、EQ.phase：音量條三條唔同步，各自一上一落嘅時間同錯開
    it('should bounce the equalizer bars with the periods and phases of mockup version 21', () => {
        expect(MOTION.loop.eqBarMs).toEqual([430, 360, 520]);
        expect(MOTION.loop.eqBarPhaseMs).toEqual([0, 170, 300]);
    });

    // T-109：設計稿第 20 版 versionGlow（成粒版本掣一明一暗，1.4 秒一個來回）
    it('should wait one 50 ms frame before the new disc slides in on the rotate notice', () => {
        expect(MOTION.scene.rotateSlotFrameMs).toBe(50);
    });

    it('should scroll a long rotate-notice title at 40 px per second after a 1.5 s pause', () => {
        expect(MOTION.loop.rotateMarqueePxPerSec).toBe(40);
        expect(MOTION.loop.rotateMarqueePauseMs).toBe(1500);
    });

    it('should tilt the rotate-notice phone icon with the 3.2 s period of the rotate-notice mockup', () => {
        expect(MOTION.loop.rotateHintMs).toBe(3200);
    });

    it('should blink the update button with the period of mockup version 20', () => {
        expect(MOTION.loop.updateBlinkMs).toBe(1400);
    });

    // T-140：設計稿第 24 版 SWIPE.settleMs = ROLL.seekGlideMs（300）、SWIPE.fadeMs = dialPlateFadeMs（220）；
    // 換歌時唱針升起再放低 = ARM_IN.dropMs × 2
    it('should settle, fade and lift the needle for a disc swipe like mockup version 24', () => {
        const { scene } = MOTION;
        expect(scene.skipSettleMs).toBe(300);
        expect(scene.skipSettleMs).toBe(scene.lyricSeekGlideMs);
        expect(scene.skipFadeMs).toBe(220);
        expect(scene.skipFadeMs).toBe(scene.dialPlateFadeMs);
        expect(scene.skipNeedleLiftMs).toBe(scene.needleDropMs * 2);
    });

    // T-167c：Duo 設計稿打開・直 cardOut .3s；cardIn .4s 延 .06s；閂歌書／收字母盤時碟名 veilIn .3s
    it('should move the lid now-playing card with the timings of the Duo mockup', () => {
        expect(MOTION.scene).toMatchObject({
            cardOutMs: 300,
            cardInMs: 400,
            cardInDelayMs: 60,
            cardVeilInMs: 300,
        });
    });

    // T-167f：Duo 設計稿打開・直 mvDeckIn .5s 延 .3s（跟電視升起）；mvDeckOut .45s 延 .17s（跟電視收埋）
    it('should move the open-portrait MV deck info with the timings of the Duo mockup', () => {
        expect(MOTION.scene).toMatchObject({
            mvDeckInMs: 500,
            mvDeckInDelayMs: 300,
            mvDeckOutMs: 450,
            mvDeckOutDelayMs: 170,
        });
        expect(MOTION.scene.mvDeckOutMs).toBe(MOTION.scene.tvDropMs);
        expect(MOTION.scene.mvDeckOutDelayMs).toBe(MOTION.scene.tvDropDelayMs);
    });
});
