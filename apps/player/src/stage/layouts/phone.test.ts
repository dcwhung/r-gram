import { PHONE_LAYOUT } from './phone';

/* 幾何表嘅數值以設計稿 template.html 嘅常數做準 */
describe('PHONE_LAYOUT', () => {
    // W-009：設計稿 ARM = { x: 900, y: 330, base: 92, park: 176 }；CR-019 D173：播放角度 = 第 25 版 ARM_REAL.play 99.2
    it('should carry the tonearm pivot, base and angles of the mockup', () => {
        expect(PHONE_LAYOUT.arm).toEqual({
            x: 900,
            y: 330,
            base: 92,
            parkDeg: 176,
            playDeg: 99.2,
        });
    });

    // 第 22 版補二、補三：ORBIT = { r: 1000, a0: -48, step: 56, scale: 1, veil: 0.42, spread: 0.9, showBefore: 1, showAfter: 2 }
    it('should carry the disc orbit of mockup version 22 addenda 2 and 3', () => {
        expect(PHONE_LAYOUT.orbit).toEqual({
            r: 1000,
            startDeg: -48,
            stepDeg: 56,
            scale: 1,
            veil: 0.42,
            spread: 0.9,
            showBefore: 1,
            showAfter: 2,
        });
    });

    // CR-003 決定 2：設計稿 SCALE = { from: 185, to: 376.25, … }；弧固定，唔再有每格固定角度
    it('should carry the fixed scale arc of the mockup', () => {
        expect(PHONE_LAYOUT.scale).toEqual({
            fromDeg: 185,
            toDeg: 376.25,
            inner: 92,
            outer: 104,
            long: 112,
            heart: 26,
            heartGap: 18,
        });
    });

    // T-048：設計稿第 18 版 MINI = { x: 930, y: 322, r: 120, labelGap: 28, hitPad: 300, label: 24, title: 36,
    // titleMin: 24, titleStep: 2, labelDy: −62, titleDy: −14, titleLeft: 330 }（B-083 ④，設計稿 bcfc0fc）：
    // 兩行字推上咗喺歌單第一行上面，歌名向左用到 330；「播放中」字距 4（miniTurntable()）。
    // T-124（D139）：第 22 版補一 MINI_ICON = { size: 18, gap: 10, rise: 0.36 } 同 miniStateIcon() 嘅形狀
    //（▶ 闊 0.86、❚❚ 每條闊 0.3 隔 0.22、■ 邊長 0.86，圓角 1.5）
    it('should carry the mini turntable of the mockup', () => {
        expect(PHONE_LAYOUT.miniTurntable).toEqual({
            x: 898,
            y: 322,
            r: 120,
            labelGap: 28,
            hitPad: 300,
            label: { size: 24, dy: -62, spacing: 4 },
            title: { size: 36, dy: -14, minSize: 24, step: 2, left: 330 },
            icon: {
                size: 18,
                gap: 10,
                rise: 0.36,
                play: 0.86,
                bar: 0.3,
                barGap: 0.22,
                stop: 0.86,
                corner: 1.5,
            },
            arm: { pivot: { x: 1608, y: 512 }, turnDeg: 40, parkDeg: 154 },
        });
    });

    /*
     * 設計稿第 19 版 TRACKLIST = { x: 74, right: 600, top: 330, bottomOpen: 1470, bottomIdle: 1290,
     * size: 28, pitch: 66, number: 0.72, numberW: 56, fade: 100, bar: 5, barX: 44, scrimSolid: 0, scrimEnd: W,
     * scrimOpacity: 0.62, rowPad: 20 }；trackPanel() 寫死嘅位置條最短 60、拖動門檻 6 px；
     * PANEL_FLOAT 嘅 dx 170、dy −62（每行由右上飄落）
     */
    it('should carry the held track column of the mockup', () => {
        expect(PHONE_LAYOUT.heldTracks).toEqual({
            x: 74,
            right: 600,
            top: 330,
            bottomOpen: 1470,
            bottomIdle: 1290,
            size: 28,
            pitch: 66,
            number: { scale: 0.72, width: 56 },
            fade: 100,
            bar: { width: 5, x: 44, minLength: 60 },
            rowReach: 20,
            scrim: { solid: 0, end: 1080, opacity: 0.62 },
            dragThresholdPx: 6,
            entrance: { dx: 170, dy: -62 },
            // 第 25 版 TITLE_HALO.fade50、gTitleHalo50（D179）
            halo: { width: 6, colour: '#ffffff', opacity: 0.5 },
            // T-159：第 26 版補一 COLUMN_NOTE = { size: 22, gap: 16, opacity: 0.55 }；fitNote 剩位 > size × 3 先出
            note: { size: 22, gap: 16, opacity: 0.55, minChars: 3, fitSpacing: 1 },
        });
    });

    // T-159：第 26 版補一 NOTE = { y: 368, pitch: 38, size: 24 }；infoParts() 嘅 x 74、letter-spacing 1
    it('should carry the single note line of mockup version 26 addendum 1', () => {
        expect(PHONE_LAYOUT.info.note).toEqual({ x: 74, y: 368, size: 24, spacing: 1, pitch: 38 });
    });

    // CR-026 D211、D212（設計稿第 27 版 MINI_ARM）：細唱片機成部向左移（x 930 → 898）；唱臂同橫向提示頁一樣
    it('should carry the left-side tonearm of the mini turntable of mockup version 27', () => {
        expect(PHONE_LAYOUT.miniTurntable.x).toBe(898);
        expect(PHONE_LAYOUT.miniTurntable.arm).toEqual({
            pivot: { x: 1608, y: 512 },
            turnDeg: 40,
            parkDeg: 154,
        });
    });

    // 設計稿 info()：拎住另一隻碟時碟名闊度到 MINI.x − MINI.r − 20
    it('should narrow the album title to the left of the mini turntable while holding', () => {
        expect(PHONE_LAYOUT.info.title.rightWhenHeld).toBe(758);
    });

    // T-035：左上資訊同版本號，數值照設計稿 info()（第 17 版）
    it('should carry the top-left info block and the version text of the mockup', () => {
        const { info } = PHONE_LAYOUT;
        expect(info.title).toMatchObject({
            x: 70,
            latin: { y: 192, size: 88, spacing: 1 },
            cjk: { y: 188, size: 80, spacing: 4 },
        });
        expect(info.year).toEqual({ x: 74, y: 244, size: 29, spacing: 6 });
        expect(info.rule).toEqual({ gap: 22, y: 234, length: 98, width: 3.5 });
        expect(info.song).toMatchObject({ x: 128, y: 318, size: 44 });
        expect(info.bars).toEqual({
            x: 74,
            step: 13,
            width: 8,
            height: 30,
            corner: 1.5,
            lift: 2,
            levels: [0.72, 1, 0.5],
            // 第 21 版 EQ.low、EQ.high（D129）：跳動時每條喺最高 30 嘅 28%–100% 之間
            low: 0.28,
            high: 1,
        });
        // 第 18 版 SONG_FIT：heart 71 = 心形中心離歌名尾 46 + 半個心形 25；heartRise 0.364 × 字級
        expect(info.heart).toEqual({
            gap: 46,
            size: 50,
            rise: 0.364,
            stroke: 2.6,
            haloOpacity: 0.55,
        });
        // 設計稿 infoParts()：Favourites 碟原本嗰隻碟（from）；播緊時喺「第 nn 首」行下面（T-070）
        expect(info.origin).toEqual({ x: 74, y: 368, size: 22, spacing: 2, belowTrack: 36 });
        expect(info.track).toEqual({ x: 74, y: 368, size: 22, spacing: 3 });
        expect(info.version).toEqual({ x: 1008, y: 118, size: 22, spacing: 3 });
    });

    // T-109：有新版本時版本號變成掣（設計稿第 20 版 UPDATE_PILL；charW 係設計稿估字闊用，app 量真字）
    it('should carry the update button of mockup version 20', () => {
        expect(PHONE_LAYOUT.info.update).toEqual({
            size: 26,
            padX: 26,
            h: 58,
            right: 1034,
            midDy: -9,
            stroke: 3,
            hit: 122,
        });
    });

    // 碟名右邊留返同左邊一樣嘅位（T-035）；歌名連心形停喺唱臂底座 36 之外（第 18 版 SONG_FIT.right）
    it('should keep the title within the right margin and the song line clear of the tonearm base', () => {
        const { info, arm } = PHONE_LAYOUT;
        expect(info.title.maxRight).toBe(1080 - info.title.x);
        expect(info.song.maxRight).toBe(arm.x - arm.base - 36);
    });

    // CR-005 D51；第 18 版 SONG_FIT = { size: 44, min: 32, step: 2, pitch: 38, lift: 22, secondRight: 470 }
    it('should carry the two-line song title constants of the mockup', () => {
        expect(PHONE_LAYOUT.info.song).toEqual({
            x: 128,
            y: 318,
            size: 44,
            minSize: 32,
            step: 2,
            maxRight: 772,
            lift: 22,
            pitch: 38,
            secondRight: 470,
        });
    });

    // T-034：設計稿第 18 版 preloadCard()：logo 560 闊、中心 (540, 860)；BAR = { x: 340, y: 1640, w: 400 }；
    // （T-137 拎走百分比 BAR.y + 56）「R Gram」1802、非官方 · 版本 1846
    it('should carry the Preload text and progress line of the mockup', () => {
        const { preload } = PHONE_LAYOUT;
        expect(preload.bar).toEqual({ x: 340, y: 1640, width: 400, stroke: 4, trackOpacity: 0.25 });
        // T-137（用戶 2026-12-03）：拎走百分比；「R Gram」同聲明照設計稿嘅位，唔跟住移
        expect(preload).not.toHaveProperty('percent');
        expect(preload.name).toEqual({ x: 540, y: 1802, size: 34, spacing: 2 });
        expect(preload.notice).toEqual({ x: 540, y: 1846, size: 22, spacing: 3 });
        expect(preload.logo).toMatchObject({ x: 540, y: 860, width: 560 });
    });

    // v16 anim.js FLAG：布料 1760 × 2400、由 (−240, −240) 起、30 × 40 格、光暗圖 90 × 120、波幅 122、焦距 1500；
    // logo 喺 v16 平放時嘅中心係 x = 838 − 240 = 598：布料摺皺會將佢拉返去畫面中間（第 18 版嘅 540）
    it('should carry the cloth of the v16 flag and its logo offset', () => {
        const { flag, logo } = PHONE_LAYOUT.preload;
        expect(flag).toEqual({
            width: 1760,
            height: 2400,
            x: -240,
            y: -240,
            cols: 30,
            rows: 40,
            lightCols: 90,
            lightRows: 120,
            amp: 122,
            focal: 1500,
        });
        expect(logo.x + logo.drift).toBe(838 + flag.x);
    });

    // T-122：設計稿第 21 版 PRELOAD = { taglineSize: 28, taglineGap: 58 }、LOGO_WORDMARK = { from: 4 / 640, to: 635 / 640 }
    //（logo-full.png 入面「RubberBand」字樣嘅左右邊；flagTagline.node.test 由 PNG 再量一次）
    it('should carry the tagline under the logo of mockup version 21', () => {
        expect(PHONE_LAYOUT.preload.tagline).toEqual({
            size: 28,
            gap: 58,
            wordmark: { from: 4 / 640, to: 635 / 640 },
        });
    });

    // 冇 catalog 嘅錯誤同重試掣（設計稿冇畫，T-034 定）：喺進度線嘅位，唔撞「R Gram」；掣嘅感應範圍夠 44pt
    it('should keep the retry button clear of the app name with a 44pt touch area', () => {
        const { failure, name } = PHONE_LAYOUT.preload;
        const { hitPt, viewportPt } = PHONE_LAYOUT.clearance;
        const minHit = (hitPt * 1080) / viewportPt;
        expect(failure.retry.hit).toBeGreaterThanOrEqual(minHit);
        expect(failure.retry.y + failure.retry.hit / 2).toBeLessThan(name.y - name.size);
        expect(failure.message.y).toBeLessThan(failure.retry.y - failure.retry.hit / 2);
    });

    /*
     * T-037：設計稿第 23 版補四 LIST = { r: 556, step: 9.2, focus: 42, rest: 32, number: 0.72, visible: 4.3 }（冇 frame）；
     * listLayer()、dimLayer() 寫死嘅數：歌名喺歌號後面 numberSize × 1.25 + 18；行嘅感應範圍左邊喺弧線左邊之前 50
     *（以前框圓頭嘅最左 = 6 + 88 ÷ 2；設計稿冇感應範圍，T-139 照舊留位）；鍵盤 focus 短線（D161 🅰️，設計稿冇）
     * 喺碟心下面 30、長 48、粗 4；越遠越淡 = (1 − |k| ÷ visible)^1.5，唔係揀中嗰行 × 0.62，未有音檔再 × 0.5，最淡 0.06；暗層 80% 黑。
     * 歌名約 8 個中文字（以揀中嗰行嘅字級計，設計稿表格「歌名最多約 8 個中文字」）；拖動門檻同歌單欄一樣 6 px（互動格）。
     * 第 20 版 LIST_LOOP = { markW: 230, markStroke: 5, dot: 9, gap: 8, minOpacity: 0.45 }：接駁位嘅點同短線
     */
    it('should carry the arc track list of the mockup', () => {
        expect(PHONE_LAYOUT.arc).toEqual({ r: 556, stepDeg: 9.2 });
        expect(PHONE_LAYOUT.list).toEqual({
            focusSize: 42,
            restSize: 32,
            number: { scale: 0.72, gapEm: 1.25, pad: 18 },
            hitLead: 50,
            focusLine: { dy: 30, length: 48, width: 4 },
            visible: 4.3,
            fade: { power: 1.5, rest: 0.62, off: 0.5, min: 0.06 },
            veil: 0.8,
            titleChars: 8,
            dragThresholdPx: 6,
            seam: { dot: 9, gap: 8, length: 230, stroke: 5, minOpacity: 0.45 },
        });
    });

    // 設計稿 LOGO：Favourites 碟面嘅 logo（闊 = 碟半徑 × 0.36、中心喺碟芯下面 × 0.46、圖嘅高闊比）
    it('should carry the Favourites disc logo of the mockup', () => {
        expect(PHONE_LAYOUT.favouritesLogo).toEqual({ width: 0.36, centreY: 0.46, aspect: 0.8203 });
    });

    /*
     * T-119：設計稿第 21 版補一、補二 DISC_STYLES = { 'vinyl-label': { hole: 0.026, label: 1 / 3, grooves: [0.37, 0.955],
     * edge: 0.985 }, 'picture-disc': { hole: 0.026, cover: 0.962, grooves: [0.2, 0.945], edge: 0.985 } }、
     * PICTURE_RIM = { fill: '#1b1b1d', shine: 0.22, outline: '#000' }
     */
    it('should carry the two vinyl disc styles of mockup version 21 addendum 2', () => {
        expect(PHONE_LAYOUT.discStyles).toEqual({
            vinylLabel: { hole: 0.026, label: 1 / 3, grooves: [0.37, 0.955], edge: 0.985 },
            pictureDisc: {
                hole: 0.026,
                cover: 0.962,
                grooves: [0.2, 0.945],
                edge: 0.985,
                rim: { fill: '#1b1b1d', shine: 0.22, outline: '#000' },
            },
        });
    });

    /*
     * T-119（D124）：設計稿第 21 版補一 SPINDLE_PIN = 16、WEIGHT = { radius: 0.112, dimGap: 2, top: 0.86, ring: 0.71,
     * ringWidth: 0.085, inlay: 0.58, turned: [0.8, 0.76, 0.66] }
     */
    it('should carry the spindle pin and the record weight of mockup version 21 addendum 1', () => {
        expect(PHONE_LAYOUT.spindlePin).toBe(16);
        expect(PHONE_LAYOUT.weight).toEqual({
            radius: 0.112,
            dimGap: 2,
            top: 0.86,
            ring: 0.71,
            ringWidth: 0.085,
            inlay: 0.58,
            turned: [0.8, 0.76, 0.66],
        });
    });

    // T-119：設計稿第 21 版補一 FAV_LABEL（紅色圓標上嘅 logo：闊 = 圓標半徑 × 0.6、中心喺下面 × 0.63）
    it('should carry the logo on the red Favourites label of the mockup', () => {
        expect(PHONE_LAYOUT.favouritesLabel).toEqual({
            width: 0.6,
            centreY: 0.63,
            aspect: 0.8203,
        });
    });

    // T-158：設計稿第 26 版 BLANK_LABEL、LABEL_WORD、LABEL_WRAP、coverlessFace() 嘅黑色圓標 #141414
    it('should carry the brand label of mockup version 26', () => {
        expect(PHONE_LAYOUT.brandLabel).toEqual({
            paper: '#f4f1ea',
            dark: '#141414',
            inkBlack: '#000000',
            inkWhite: '#ffffff',
            logo: { width: 0.6, centreY: -0.63, aspect: 0.8203 },
            word: { y: 0.66, size: 0.2, spacing: 0, maxWidth: 1.05, charWidth: 0.66 },
            wrap: { minScale: 0.7, lineGap: 1.1, secondWidth: 0.85 },
        });
    });

    // T-072：設計稿第 18 版 CREDITS = { x: 74, y: 446, pitch: 48, label: 24, value: 26 }（名喺 x + 44）、dimLayer() 0.8；
    // 第 23 版補四（用戶 2026-12-03）：冇 highlight 框（ARC.frame、focusFrame() 拎走）
    it('should carry the booklet of the mockup', () => {
        expect(PHONE_LAYOUT.booklet).toMatchObject({
            veil: 0.8,
            credits: { x: 74, y: 446, pitch: 48, label: 24, value: 26, valueDx: 44 },
        });
        expect(PHONE_LAYOUT.booklet).not.toHaveProperty('frame');
    });

    // T-082：設計稿第 18 版 ARC（44 / 32、0.7 − 0.2 × …）、第 17 版 LONG、PLAIN_LAYOUT、PLAIN、CLAMP_BAND（+ 20）
    it('should carry the booklet lyrics of the mockup', () => {
        expect(PHONE_LAYOUT.booklet.lyrics).toMatchObject({
            hubGap: 20,
            rim: 10,
            arc: {
                now: 44,
                nowMin: 32,
                other: 32,
                fade: { near: 0.7, step: 0.2, min: 0.18 },
            },
            plain: {
                x: 230,
                top: 690,
                bottom: 1650,
                size: 30,
                pitch: 1.45,
                indentEm: 1,
                fade: 110,
            },
        });
    });

    // T-138（CR-017）：設計稿第 23 版補三 ROLL = { maxTravelS: 6, hubGap: 40, visibleSteps: 6 }
    it('should carry the rolling lyrics of the mockup', () => {
        expect(PHONE_LAYOUT.booklet.lyrics.roll).toEqual({
            maxTravelS: 6,
            hubGap: 40,
            visibleSteps: 6,
        });
    });

    // S-342（T-135 review）、T-138 A7：逐句排法同右邊淡出、縮字、交替先用嘅值，唔留
    it('should not keep the values of the per-line lyrics or the right-edge fade', () => {
        const { lyrics } = PHONE_LAYOUT.booklet;
        ['inset', 'long', 'cutFade', 'edgeGap'].forEach((name) =>
            expect(lyrics).not.toHaveProperty(name),
        );
        ['around', 'nowStep'].forEach((name) => expect(lyrics.arc).not.toHaveProperty(name));
    });

    // T-140（CR-018）：設計稿第 24 版 SWIPE（px 係螢幕上手指郁嘅 CSS px）同 SWIPE_ARC（B2 弧線預覽）
    it('should carry the disc swipe of mockup version 24', () => {
        expect(PHONE_LAYOUT.skip).toEqual({
            startPx: 10,
            distancePx: 56,
            velocityPxPerMs: 0.5,
            minVelocityPx: 24,
        });
        expect(PHONE_LAYOUT.skipPreview).toMatchObject({
            rows: 2,
            wash: 0.45,
            peak: 0.95,
            iconCap: 0.7,
            iconGap: 14,
            iconFrom: 0.4,
            // T-093d：手機只壓暗碟面（HomeView 先係成個舞台）
            washScope: 'disc',
        });
    });
});
