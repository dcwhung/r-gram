/*
 * 動畫時長 token（毫秒）。元件唔可以寫死毫秒數。
 * - feedback：㩒落去嘅即時回饋，全部 ≤ 300ms（團隊規則）
 * - scene：場景過場，用戶已接受超過 300ms（Functional Spec D1）；數值以設計稿第 15 版做準（CR-002「過場動畫」）
 * - loop：不停重覆嘅提示（例如版本掣一明一暗）
 * - input：輸入嘅時間規則（例如㩒住幾耐），唔係動畫，冇 CSS 變數
 * styles/tokens.css 有同名嘅 CSS 變數；motion.test.ts 鎖住數值。
 */
export const FEEDBACK_MAX_MS = 300;

/** 幾個過場共用嘅時長（同一個數唔寫兩次）：滑過去（歌詞跳位、撥歌）、字母盤底盤淡出、唱針放低 */
const GLIDE_MS = 300;
const PLATE_FADE_MS = 220;
const NEEDLE_DROP_MS = 160;
/** 撥歌換咗之後唱針升起再放低：升 + 落（設計稿第 24 版 ARM_IN.dropMs × 2） */
const NEEDLE_LIFT_DROPS = 2;
/** 電視熄機之後停一停再向下收埋（Duo 打開・直唱盤嗰半嘅 MV 資訊同步淡出） */
const TV_DROP_DELAY_MS = 170;
const TV_DROP_MS = 450;

export const MOTION = {
    feedback: {
        /** 文字、狀態淡入淡出 */
        fadeMs: 200,
        /** 唱片夾 icon 切換；唱針放低之後小燈光暈淡入 */
        swapMs: 120,
    },
    scene: {
        /** 轉碟：字母盤底盤、其他碟滑入、指針轉動 */
        discChangeMs: 500,
        /** 橫向提示頁：新碟擺到右邊之後等一格先滑入，令瀏覽器先畫出起點（T-160、W-102） */
        rotateSlotFrameMs: 50,
        /** 字母盤每個字母彈出 */
        dialKeyMs: 260,
        /** 打開時每個字母遲幾耐（順時針逐個出） */
        dialKeyOpenStepMs: 14,
        /** 字母（同細點）淡入淡出（設計稿第 18 版 dialkey 嘅 opacity） */
        dialKeyFadeMs: 180,
        /** 字母盤底盤淡入淡出（設計稿 dialplate 嘅 opacity） */
        dialPlateFadeMs: PLATE_FADE_MS,
        /**
         * 揀碟時唱臂、三粒細掣、左上歌名嗰部分淡出淡入；其他碟同旋鈕光圈嘅淡入淡出
         *（設計稿第 18 版 SWAP_FADE_MS；Functional Spec D52）
         */
        chromeFadeMs: 320,
        /** 有冇 ♥ 碟一變（收藏第一首／全部取消），刻度線、字母、指針轉去新角度（設計稿第 22 版補一；D141） */
        scaleRespreadMs: 400,
        /**
         * 碟停定嘅後備等待（唔係動畫）：碟嘅 CSS 過場實際遲 55–80 ms 先開始（QA S-299），碟停定以而家隻碟嘅
         * transitionend 為準；聽唔到就喺滑動時間之後再等呢段先當停定（T-119）
         */
        discLandSlackMs: 250,
        /**
         * 大唱片機 ↔ 細唱片機（D142；設計稿第 22 版補一 MOTION.miniReturnMs，同 discChangeMs 一樣長）：去 = 轉盤、
         * 載入嘅碟、壓碟縮去右上角，手上隻碟由碟疊滑入；返 = 倒轉，完咗唱臂同左上歌名先用 chromeFade 淡入
         */
        miniReturnMs: 500,
        /** 歌單欄出現（字母盤開住）：每行由右上飄落兼淡入（設計稿第 19 版 PANEL_FLOAT.duration） */
        columnRowInMs: 460,
        /** 每行遲幾耐出發（行多就縮短：成欄攤開唔超過 columnRowSpreadMs） */
        columnRowStaggerMs: 60,
        columnRowSpreadMs: 560,
        /**
         * Duo 打開・橫左屏分欄歌單欄頂 300 ↔ 440 轉位（B-154，用戶 2026-12-11；Duo 設計稿 MOTION.gridFloatMs、
         * gridColumnStaggerMs）：每欄由右上（同逐行飄落一樣嘅起點）淡入飄去新位，每欄 460；一欄飄完先到下一欄
         *（左 → 中 → 右：開始 0／460／920）
         */
        gridFloatMs: 460,
        gridColumnStaggerMs: 460,
        /** 㩒碟面：歌單欄先向上收起兼淡出，收埋先開弧線歌單（D127；設計稿第 21 版 columnCollapseMs） */
        columnCollapseMs: 240,
        /*
         * 弧線歌單打開（D127；設計稿第 21 版 list-open，同歌書嘅同名部分一樣）：暗層同左上白字淡入 300；
         * 歌名遲 60 由中心位置沿弧線展開 340。取消第 19 版由歌單欄飄落（LIST_FLOAT）；第 23 版補四冇框（冇框線伸出）
         */
        listVeilMs: 300,
        listLineFanMs: 340,
        listLineFanDelayMs: 60,
        /*
         * 收弧線歌單（T-163；CR-028 D216；設計稿第 28 版 list-closing）：打開嘅倒轉，同歌書收返一樣：
         * 暗層同左上白字淡出 240；歌名沿弧線收返去中心位置兼淡出 220；收完（listCloseMs）先轉場景狀態
         */
        listVeilOutMs: 240,
        listLineFoldMs: 220,
        listCloseMs: 240,
        /** 碟轉一圈 */
        discRotationMs: 5400,
        /** 唱臂轉入碟上面 / 返泊位（由泊位開始播嘅第一段：升高住轉入） */
        tonearmMs: 650,
        /** 唱針放低 / 升起（開場第二段、暫停、繼續）；設計稿第 17 版 ARM_IN.dropMs */
        needleDropMs: NEEDLE_DROP_MS,
        /** 歌書成個收返（最長嗰部分完咗；收返完先轉場景狀態，期間鎖住 i 掣；useBookletClosing） */
        bookletCloseMs: 240,
        /*
         * 歌書嘅各部分（設計稿第 18 版 book-in／book-out；Technical Spec「歌書過場」；T-072）。
         * 打開：暗層同左上白字淡入 300；曲詞編監逐行由左滑入 240（第 i 行遲 40 + i × 40）。
         * 收返：暗層同白字淡出 240；曲詞編監淡出 160。第 23 版補四：冇框線（佢嘅 300／220 拎走）
         */
        bookletVeilInMs: 300,
        bookletCreditInMs: 240,
        bookletCreditDelayMs: 40,
        bookletCreditStepMs: 40,
        bookletVeilOutMs: 240,
        bookletCreditOutMs: 160,
        /*
         * 歌書歌詞（T-082；設計稿 book-in／book-out）：打開時弧線歌詞由而家嗰行沿弧線展開 340（遲 60）、
         * 純文字欄淡入 300（遲 80）；收返時歌詞收返 220、純文字欄淡出 200。
         * 唱到下一行嘅移位用 lyricSeekGlideMs（T-135 連續捲動；原本嘅 lyricAdvanceMs 冇人用，B-138 刪咗）
         */
        bookletLineFanMs: 340,
        bookletLineFanDelayMs: 60,
        bookletLineFoldMs: 220,
        bookletPlainInMs: 300,
        bookletPlainInDelayMs: 80,
        bookletPlainOutMs: 200,
        /*
         * Duo 打開・直機蓋歌資訊卡（T-167c；Duo 設計稿 cardOut、cardIn、veilIn）：開字母盤舊卡淡出落 300；
         * 閂歌書、收字母盤卡淡入上移 400（遲 60），碟名淡入 300
         */
        cardOutMs: 300,
        cardInMs: 400,
        cardInDelayMs: 60,
        cardVeilInMs: 300,
        /** 歌詞連續捲動（T-135；設計稿第 23 版 ROLL.seekGlideMs = lyricAdvanceMs = 300）：跳位時快速滑去新位置 */
        lyricSeekGlideMs: GLIDE_MS,
        /*
         * 碟面上下撥（T-140；設計稿第 24 版 SWIPE.settleMs = ROLL.seekGlideMs、SWIPE.fadeMs）：放手之後行埋／彈返，
         * 換歌前弧線預覽淡走；換咗之後唱針輕輕升起再放低
         */
        skipSettleMs: GLIDE_MS,
        skipFadeMs: PLATE_FADE_MS,
        skipNeedleLiftMs: NEEDLE_DROP_MS * NEEDLE_LIFT_DROPS,
        /*
         * MV 電視（設計稿「MV 電視」嘅 CSS：tvRise、antennaOut／In、crtOn、crt-white、crtOff、tvDrop、tv-veil；T-060）。
         * 開：升起 800（回彈）；天線 500 之後彈出 350；螢幕 700 開始由一條白線打開 220，白光 720 之後淡走 200；
         * 背後模糊層淡入 500。收（㩒 ■ 或者播完）：熄機 150（白光 100 淡入）→ 170 之後向下收埋 450、
         * 天線縮返 150、模糊層 170 之後淡走 450；TV_CLOSE_MS 630 之後先轉場景狀態
         */
        /** MV 電視由底部升起（有回彈） */
        tvRiseMs: 800,
        tvAntennaOutMs: 350,
        tvAntennaOutDelayMs: 500,
        tvAntennaInMs: 150,
        /** 螢幕開機：升到位嗰刻開始 */
        crtOnDelayMs: 700,
        crtOnMs: 220,
        crtFlashOutMs: 200,
        crtFlashOutDelayMs: 720,
        crtFlashInMs: 100,
        crtOffMs: 150,
        /** 電視向下收埋（熄機之後） */
        tvDropDelayMs: TV_DROP_DELAY_MS,
        tvDropMs: TV_DROP_MS,
        tvVeilInMs: 500,
        tvVeilOutMs: 450,
        /** 㩒 ■ 之後幾耐電視先算收埋（熄機 + 停一停 + 收埋；設計稿 TV_CLOSE_MS） */
        tvCloseMs: 630,
        /*
         * Duo 打開・直唱盤嗰半嘅 MV 資訊（T-167f；Duo 設計稿 mvDeckIn、mvDeckOut）：開 MV 時遲 300 淡入上移 500；
         * 熄機時跟電視收埋（遲 170）淡出落 450
         */
        mvDeckInMs: 500,
        mvDeckInDelayMs: 300,
        mvDeckOutMs: TV_DROP_MS,
        mvDeckOutDelayMs: TV_DROP_DELAY_MS,
        /*
         * Preload（T-034）：數值由設計稿 _mockups_/r-gram/src/anim.js（v16）嘅時間線 T 嚟
         *（loadStart 0.25 → loadEnd 1.85 → flagFade0 2.05 → flagFade1 2.8）
         */
        /** 載入完成後成塊旗淡出（同時放大少少） */
        flagFadeMs: 750,
        /** 進度到 100 之後停一停先淡出 */
        preloadHoldMs: 200,
        /** 進度線每完成一項向前行一步（v16 由 0 行到 100 用 1.6 秒；三項各三分之一） */
        preloadStepMs: 530,
        /** 開頭嘅風由七成力加到全力 */
        flagGustMs: 1000,
        /** 進度線同百分比喺開場之後幾耐先淡入、淡入用幾耐 */
        preloadBarDelayMs: 200,
        preloadBarInMs: 300,
    },
    /** 不停重覆嘅提示（減少動態效果時唔郁，CSS 處理） */
    loop: {
        /** 有新版本：成粒版本掣一明一暗一個來回（設計稿第 20 版 versionGlow，T-109） */
        updateBlinkMs: 1400,
        /** 橫向提示頁：手機圖示由打橫轉返直一個來回（設計稿 tilt 3.2s，T-160） */
        rotateHintMs: 3200,
        /** 橫向提示頁：歌名放唔落就跑馬燈（用戶 2026-12-09）：每秒行幾多 px，同開始前停幾耐 */
        rotateMarqueePxPerSec: 40,
        rotateMarqueePauseMs: 1500,
        /**
         * 左上歌名前面嘅音量條（D129；設計稿第 21 版 MOTION.eqBarMs、EQ.phase）：播緊時三條各自一上一落
         * 嘅時間（唔同步），同開始時錯開幾多（CSS 用負 delay）。純 CSS 假動畫，唔接 Web Audio（D103）
         */
        eqBarMs: [430, 360, 520],
        eqBarPhaseMs: [0, 170, 300],
    },
    /** 輸入規則（唔係動畫）：減少動態效果都一樣 */
    input: {
        /** 㩒住旋鈕幾耐就開字母盤（D132：輕㩒係開／收；㩒住冇擰就鬆手，字母盤留住） */
        dialHoldMs: 180,
        /** 快擰途中唔顯示歌單欄：旋鈕停喺一隻碟幾耐先出（設計稿第 19 版 PANEL_FLOAT.settle；B-086 ④） */
        columnSettleMs: 140,
        /**
         * 播完最後一首隔幾耐「放低隻碟」變返未揀歌（Functional Spec D99，用戶確認 3 秒；
         * Technical Spec「播完最後一首」）。減少動態效果照等
         */
        endedReleaseMs: 3000,
        /**
         * MV 電視出咗之後幾耐先理㩒薄紗（W-091 覆檢）：連㩒兩下觀看 MV，第二下會落喺薄紗，唔好開完即刻熄。
         * 比一般連㩒兩下嘅間隔（約 300 ms）長少少
         */
        tvVeilArmMs: 400,
    },
} as const;
