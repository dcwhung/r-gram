/*
 * 播放端嘅上限同逾時（Technical Spec 組件圖 `config/limits.ts`）。
 */

/**
 * Catalog 請求（連讀 body）最多等幾耐，之後用本機上次嘅版本（Technical Spec「性能考量：首次載入」）。
 * Spec 冇定數值：Preload 期間等，太長會令冇網嘅用戶對住旗幟等好耐；8 秒夠慢網絡攞完約 150 KB。
 */
export const CATALOG_FETCH_TIMEOUT_MS = 8000;

/**
 * 背景小工作（例如攞另一張封面入 cache，CR-005 D56）：瀏覽器有空先做，最多等幾耐（requestIdleCallback 嘅 timeout）。
 * Spec 冇定數值：唔好同開 app 嘅載入搶網絡，但都唔好等到用戶已經離開。
 */
export const IDLE_TIMEOUT_MS = 5000;

/** 冇 requestIdleCallback（Safari）就遲呢個時間先做 */
export const IDLE_FALLBACK_MS = 1500;

/**
 * 一串背景工作（onIdleEach）冇 requestIdleCallback 時，第一件之後每件之間只讓一讓（交返畫面畫一格）。
 * 唔係每件再等 IDLE_FALLBACK_MS：7 款紋理就要等 10 秒先畫齊（T-150）
 */
export const IDLE_STEP_FALLBACK_MS = 0;

/**
 * Service Worker 留低幾多張 catalog 圖片（backlog B-071 ①）。而家 21 隻碟 × 兩張封面 × 大封面同縮圖 ≈ 84 張；
 * 留多啲位畀之後加碟同換封面（換咗嘅舊檔名唔會再用，超出上限由最舊嗰張清起）。
 */
export const CATALOG_IMAGE_CACHE_MAX_ENTRIES = 200;

/**
 * 歌書攞歌詞檔（API-072）最多等幾耐，之後顯示「未能載入歌詞」（下次打開歌書再試）。
 * Spec 冇定數值：同 catalog 一樣 8 秒；一份歌詞檔通常幾 KB，慢網絡都夠
 */
export const LYRICS_FETCH_TIMEOUT_MS = 8000;

/** Service Worker 留低幾多份歌詞（B-071 ③）：291 首歌，每首最多一份，留位畀改歌詞同加歌 */
export const LYRICS_CACHE_MAX_ENTRIES = 400;

/**
 * Preload 等 slab 字體最多幾耐（Technical Spec「字體」：逾時係常數；CR-004：bucket 字體失敗唔卡住）。
 * Spec 冇定數值：內建 Rokkitt 喺 precache，好快；慢嘅係 bucket 字體。3 秒之後照入主頁，字體遲到會重新量字（W-017）。
 */
export const FONT_LOAD_TIMEOUT_MS = 3000;

/**
 * Preload 等當前專輯封面最多幾耐。Spec 冇定數值：一張 1200 嘅 WebP 約 100–200 KB；
 * 慢網絡唔好令用戶對住旗幟等，攞唔到主頁照開（碟面先用專輯色，圖到咗再出）。
 */
export const COVER_PRELOAD_TIMEOUT_MS = 5000;

/**
 * Preload 等主頁紋理（CR-019 擬真材質；U-34）最多幾耐，之後照入主頁（未畫好嘅照用平色，畫好再換）。
 * Spec 冇定數值：T-150 量到 7 款合共冇減速約 0.5 秒、4 倍減速約 2 秒；背景分頁冇畫格就唔會畫，唔好卡住 Preload
 */
export const TEXTURE_PRELOAD_TIMEOUT_MS = 3000;

/*
 * 播放卡住（T-011 報告 §2.3「卡住」）：想播而冇出聲／等數據幾耐先算。唔係動畫，所以唔入 motion.ts。
 * 數值由報告定：4 秒通知、8 秒（前景）重新載入，每首最多重試 2 次，之後當載入失敗。
 */
export const STALL_NOTICE_MS = 4000;
export const STALL_RETRY_MS = 8000;
export const STALL_MAX_RETRIES = 2;

/**
 * 「上一首」（鎖屏）：播咗超過幾多秒就由頭播嗰首，唔換歌（Functional Spec D110，同 iPhone 音樂 app 一樣；
 * Plan T-038 P6）。正好呢個數或者以下 = 上一首
 */
export const PREVIOUS_RESTART_S = 3;

/**
 * 續播記錄（Functional Spec D12；T-062）：同一首歌播緊時，位置最多隔幾多秒先寫一次本機（唔好每格畫面寫）。
 * 換歌、暫停、停低即刻寫。Spec 冇定數值：重開 app 最多差幾秒，聽唔出；寫 localStorage 次數少
 */
export const RESUME_SAVE_INTERVAL_S = 5;

/**
 * 歌詞連續捲動（T-135）：一格之內播放位置同預計差超過幾多秒就當係跳位（拖進度、鎖屏跳），用 lyricSeekGlideMs 滑過去。
 * Spec 冇定數值：正常一格差幾十毫秒，卡住只會慢唔會跳；1 秒分得開
 */
export const SEEK_JUMP_S = 1;

/**
 * 歌詞連續捲動（CR-016 R-039）：播放位置未更新時最多按真時間推前幾多秒（卡住時唔會越行越遠）。
 * Spec 冇定數值：位置每秒更新約 4 次，0.5 秒夠蓋過兩次更新
 */
export const CLOCK_EXTRAPOLATE_MAX_S = 0.5;

/**
 * 閒置幾耐，返前台就當重開 app 重新載入（Functional Spec CR-027 D215：用戶 2026-12-10 定 30 分鐘）。
 * 閒置 = 唱片同 MV 都冇播緊（暫停都算）。同 IDLE_TIMEOUT_MS、IDLE_FALLBACK_MS（瀏覽器有空，requestIdleCallback）
 * 嘅「idle」唔同，所以叫 INACTIVE（B-139）
 */
export const INACTIVE_RELOAD_MS = 30 * 60 * 1000;
