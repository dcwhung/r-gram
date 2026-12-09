/*
 * 繁體中文語言檔（預設語言）。介面文字一律用中文書面語，唔用廣東話口語字（writtenChinese.test.ts 會擋）。
 * 用詞以已確認嘅設計稿做準：_mockups_/home-turntable/index.html（Functional Spec CR-002「介面語言同 i18n」）。
 * 專輯名、歌名、歌詞、人名係資料，唔喺呢度。`{名}` 係參數。
 */
export const zhHant = {
    app: {
        name: 'R Gram',
        /** PWA 描述（manifest 同 `<meta name="description">`；build 時由 vite.config.ts 注入） */
        description: '歌迷自製的 RubberBand 唱片機（非官方）',
        unofficial: '歌迷自製　非官方',
        version: 'v{version}',
    },
    preload: {
        /** 進度線（role="progressbar"）嘅標籤 */
        loading: '載入中',
        /** 內容資料完全攞唔到（網絡同本機副本都冇；Functional Spec US-001） */
        failed: '未能載入唱片資料',
        retry: '重試',
        /** logo 下面嘅副題（Functional Spec D133；設計稿第 21 版 T.bandTagline）：印喺旗布上，跟 logo 一齊飄 */
        tagline: '來自香港的樂隊',
        /** 底部：非官方聲明 · 版本號（設計稿第 18 版 preloadCard()；兩邊各兩個半形空格） */
        footer: '{notice}  ·  {version}',
    },
    album: {
        trackCount: '{count} 首',
    },
    track: {
        number: '第 {no} 首',
        /** 左上資訊：歌號 · 播放位置（`m:ss`） */
        position: '第 {no} 首 · {time}',
        /** 「第 nn 首 · 」後面：已播 / 全長（D130；設計稿第 21 版 T.elapsedTotal）；全長未知就只出已播 */
        elapsedTotal: '{elapsed} / {total}',
        /** 音檔載入失敗（US-004 一行錯誤提示）：左上「第 nn 首 · 」後面取代時間 */
        failed: '未能播放',
        /** 同一件事，畀讀屏（live region）：講埋歌名 */
        failedNotice: '未能播放「{title}」',
        /** 碟面向下撥：播咗超過 3 秒（或者冇上一首）嘅目標（T-140；設計稿第 24 版 T.restartTrack） */
        restart: '重頭播起',
    },
    list: {
        open: '開啟歌單',
        /** 碟面嘅鍵盤後備（T-140，aria-description；撥得先有） */
        skipKeys: '上一首：向上鍵；下一首：向下鍵',
        close: '關閉歌單',
        /** 冇歌嘅碟（設計稿 T.emptyAlbum；Functional Spec D39） */
        empty: '尚未有歌曲',
        /** 弧線歌單（role="listbox"，T-037）同碟名下面嘅歌單欄（role="list"）嘅名 */
        label: '{album} 的歌曲',
        /** 一行（弧線歌單 role="option"、歌單欄 role="listitem"）：歌號同歌名 */
        track: '第 {no} 首：{title}',
        /** 未有音檔嘅一行（灰色、唔停得；D11） */
        unavailable: '第 {no} 首：{title}（未有音檔）',
    },
    playback: {
        play: '播放',
        /** 唱片夾㩒落會播邊首（B-088 ③）：碟名、歌號、歌名；未知（冇歌播得）就用 play */
        playTrack: '播放《{album}》第 {no} 首：{title}',
        pause: '暫停',
    },
    disc: {
        change: '選擇唱片',
        changeDone: '完成選擇',
        /** 單曲冇封面或者封面載入失敗時圓標上嘅字（D196、D200；固定字，各語言都係「Single」） */
        singleWord: 'Single',
    },
    /** 拎住另一隻碟時右上角嘅細唱片機（T-048；設計稿第 18 版 T.nowPlaying、loadedPaused、backToPlaying） */
    miniTurntable: {
        playing: '播放中',
        paused: '已暫停',
        /** 載入嘅歌播完（設計稿第 19 版 T.loadedEnded） */
        ended: '已播完',
        /** 成粒掣嘅名：講埋入面嗰首歌（完整歌名，唔截短；review S-175） */
        backPlaying: '返回播放中的唱片：{title}',
        backPaused: '返回已暫停的唱片：{title}',
        backEnded: '返回已播完的唱片：{title}',
        /** 載入嘅歌載入失敗（S-242；細唱片機嘅字用 track.failed，同左上一樣） */
        backFailed: '返回未能播放的唱片：{title}',
    },
    favourites: {
        title: '我的收藏',
        empty: '尚未收藏歌曲',
        go: '前往「我的收藏」',
        add: '收藏這首歌',
        /** Favourites 碟嘅歌原本嗰隻碟（D19；設計稿 TRACKS.favourites：碟名 · 年份；冇年份就淨係碟名） */
        origin: '{album} · {year}',
    },
    booklet: {
        open: '歌書：歌詞及創作人員',
        /** 呢首歌冇歌詞（D128；設計稿第 21 版 T.noLyrics）：i 掣變灰，名講埋原因 */
        openNoLyrics: '{label}（此曲沒有歌詞）',
        close: '關閉歌書',
        /** 歌書成個（role="dialog"）嘅名 */
        label: '歌書：{title}',
        /** 曲詞編監一行畀讀屏（完整嘅名，就算畫面上截短咗） */
        credit: '{label}：{name}',
        /** 曲詞編監成欄（role="list"）嘅名 */
        credits: '創作人員',
        /** 歌詞（有時間標記：role="group"；冇時間標記：可以捲嘅一欄）嘅名 */
        lyrics: '歌詞',
        /** 呢首歌冇歌詞（框入面一行；同 list.empty 一樣嘅做法） */
        noLyrics: '尚未有歌詞',
        /** 歌詞檔攞唔到（網絡、超時；下次打開歌書再試） */
        lyricsFailed: '未能載入歌詞',
        composer: '曲',
        lyricist: '詞',
        arranger: '編',
        producer: '監',
    },
    mv: {
        open: '觀看 MV',
        play: '播放 MV',
        pause: '暫停 MV',
        stop: '關閉電視',
        volume: 'MV 音量',
        seek: '快轉或倒轉',
        /** 音量旋鈕讀出嘅值（aria-valuetext，T-061） */
        volumeValue: '{percent}%',
        muted: '已靜音',
        /** 快轉／倒轉旋鈕讀出嘅值：而家位置／長度 */
        seekValue: '{time}／{duration}',
        /** 電視成組（role="group"）嘅名 */
        tv: 'MV 電視',
        /** MV 載入失敗（螢幕上一行；US-004 同類嘅提示） */
        failed: '未能播放 MV',
        /** 同一件事，畀讀屏（live region）：講埋歌名 */
        failedNotice: '未能播放「{title}」的 MV',
        /** 電視開住時鎖屏嘅標題：歌名 + 「MV」（Technical Spec「Media Session → MV 開住」） */
        sessionTitle: '{title}（MV）',
    },
    mode: {
        label: '播放模式：{mode}',
        order: '順序播放',
        all: '全部重複',
        one: '單曲重複',
        shuffle: '隨機播放',
    },
    /** 手機打橫時嘅畫面（T-039、T-160；Functional Spec US-015、CR-024「請打直」） */
    rotate: {
        reason: '本應用程式不支援橫向操作',
        action: '請將裝置轉回直向，繼續使用',
        /** 狀態字 + 歌號時間：「播放中：第 07 首 · 0:43 / 4:31」 */
        statusLine: '{status}：{track}',
    },
    /**
     * 用緊 app 時有新版（T-039、T-109；Functional Spec D14：下次開 app 會自動更新）：右上版本號變成掣。
     * available：讀屏聽到嘅通知；applyLabel：版本掣嘅完整名，講明會重新載入（播放會停）
     */
    update: {
        available: '已有新版本',
        applyLabel: '已有新版本，立即更新並重新載入',
    },
} as const;
