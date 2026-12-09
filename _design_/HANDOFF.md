# R Gram — 設計交接文件（交畀 Claude Code 做 development）

> 整理日期：2026-11-24　｜　設計版本：motion preview v16　｜　狀態：**設計方向已確認，未開始寫 app code**
>
> 呢份文件係一個設計 session 嘅總結。入面嘅「已確認」係用戶逐輪睇過 preview 之後定落嚟嘅；「假設」係設計時自行決定、用戶未明確確認嘅；「未解決」係開發前要問清楚嘅。**唔好將假設當成需求。**

---

## 1. 專案概要

| 項目 | 內容 |
|---|---|
| App 名 | **R Gram**（用戶揀定；R = RubberBand 簡稱 Rb，Gram = gramophone） |
| 係乜 | Fan-made PWA，專播香港樂隊 RubberBand 嘅專輯；介面係一部經典唱片機 |
| 平台 | PWA，直度手機為主（其他尺寸未設計） |
| 版本 | 介面顯示 `v0.1.0`（右上角細字） |
| 技術棧 | **今次 session 冇決定**，由開發階段定 |
| 設計來源 | `_mockups_/r-gram/index.html`（20 秒 canvas 動畫，可拖時間軸逐格睇） |

呢個 preview 係**動態設計稿，唔係 app 原型**：成個畫面係 canvas 逐格畫出嚟，冇真實互動、冇真實播放、冇 accessibility。開發時應該用 DOM／SVG／CSS 重新實作，canvas 只留畀真係需要嘅位（例如旗幟）。

---

## 2. 交接包內容

```
r-gram-handoff/
├── HANDOFF.md                      ← 呢份文件
├── _mockups_/r-gram/
│   ├── index.html                  ← 最終 preview（v16），直接用瀏覽器開
│   └── src/                        ← preview 嘅源碼，可重新 build
│       ├── anim.js                 ← 全部畫面同動態（所有尺寸、時間、顏色常數都喺檔頭）
│       ├── tools/template.html     ← 頁面外殼：字體、時間軸、封面載入、封面抽色
│       ├── tools/build_html.js     ← 將上面兩樣砌成 ../index.html
│       ├── tools/prep.py           ← 處理 logo 圖（放大、銳化）
│       ├── tools/extract_discography.py ← 由歌單頁抽出 data/discography.json（已由 _design_/tools/parse_discography.py 取代）
│       ├── assets/logo.png         ← 處理過嘅 logo（旗幟貼圖）
│       └── package.json
├── _design_/
│   ├── storyboard-sketch.png       ← 用戶最初手繪嘅 5 格分鏡
│   └── rubberband-logo-supplied.png← 用戶提供嘅樂隊 logo 原圖（572×536）
└── data/                           ← ⚠️ 已搬：JSON 而家喺 apps/api/seed/，來源檔係 _design_/rubberband-*.html（見 §9）
    ├── discography.json            ← 17 張專輯、262 首歌、YouTube ID（結構化）
    └── rubberband-discography.html ← 用戶提供嘅原始歌單頁（資料來源）
```

重新 build preview：`cd _mockups_/r-gram/src && npm install && npm run build`（已驗證 build 出嚟同 `index.html` 完全一樣）。

**冇放入包嘅嘢**：ITC Lubalin Graph Std Book 字體檔（商業字體，見 §8）；用戶畀過嘅網上參考圖（電視、唱臂、旋鈕等相片，屬第三方圖片）。

---

## 3. 整體設計規則（已確認）

| 規則 | 內容 |
|---|---|
| 主色 | 只用黑、白。主頁白底黑字；歌單頁黑底白字 |
| 專輯色 | 揀中邊張碟，介面就借用嗰張碟嘅顏色做強調色：年份橫線、歌號、音量條、Wheel 標記、進度圈、著燈光圈、背景淡彩 |
| 專輯色來源 | 載到真封面就由封面抽主色；抽唔到就用每張碟嘅預設色（`anim.js` → `ALBUMS[].accent`）。抽色邏輯喺 `template.html` → `dominantColor()` |
| 著燈色 | 專輯色嘅色相推到最鮮最亮（`glowColor()`：飽和 0.95、亮度 0.56） |
| 金屬質感 | 播放針、三粒主頁掣、電視旋鈕同按鈕**統一**用車床拉絲鋁：斜角邊、拉絲面、圓頂高光、落影；光源統一喺左上 |
| 字體 | 英文數字：ITC Lubalin Graph Std **Book**（只得一隻字重，靠大細分主次，唔做假粗體）。中文：Noto Sans HK 700／900 |
| CD 外觀 | 碟面係封面圖，冇任何字母或文字；外圍留一圈銀邊（半徑 0.972–1.0）；碟芯係透明圈（0.16）加黑色實心夾（0.118） |
| 版本號 | 右上角細字，全程顯示 |
| 左上資訊 | 碟名（大）→ 年份＋專輯色橫線 → 歌名（揀歌後先出）→ `TRACK nn · m:ss`（播歌後先出）。**冇 App 名** |

所有尺寸以 **1080 × 1920** 做基準（換算去 390pt 闊手機：× 0.361）。

---

## 4. 畫面同互動規格

### 4.1 Preload（旗幟）

| 項目 | 規格 |
|---|---|
| 畫面 | 全畫面黑色旗幟，印白色 RubberBand logo，飄揚 |
| 飄揚 | 布料網格（30×40 格），三組斜向波浪，有前後深度同摺位光暗；左邊旗杆位固定、右邊旗尾自由。參數喺 `FLAG`、`WAVE` |
| 載入指示 | 底部一條白色進度線＋三位數百分比 |
| 完成 | 成塊旗**淡出**（約 0.75 秒，同時輕微放大 5%），露出主頁 |

### 4.2 主頁

| 元件 | 位置／尺寸（1080 基準） | 行為 |
|---|---|---|
| CD | 圓心 (880, 1190)、半徑 740，佔右下大部分、右邊出界 | 入場由右下碌入；閒置時極慢自轉 |
| 左上資訊 | 左邊距 72，頂 92，成組縮到 2/3 | 碟名逐個字由下升起 |
| 播放針 | 軸心 (900, 330)，臂長 640 | **固定存在，冇入場動畫**。未播時打橫泊喺碟上方、針頭指左（176°），**唔掂碟面** |
| Info／Favourite／MV 三粒掣 | 左下，y = 1792，半徑 44；x = 124／262／400 | Favourite 揀咗：外圈著燈、心形轉著燈色。MV 見 §4.5 |
| Wheel 提示 | 底部置中一條細橫桿 | 㩒畫面底部打開 Wheel |

主頁專屬元件（播放針、三粒掣）由**打開 Wheel 嗰刻**一齊淡出，要到**揀完歌、隻碟縮返主頁**先再出現；中間由 Wheel 轉去歌單時唔可以閃返出嚟。

### 4.3 揀碟 Wheel

| 項目 | 規格 |
|---|---|
| 外形 | 淺色錶盤（唔係黑色），由底部升起嘅圓頂；闊 720（畫面闊度 2/3）、高 150 |
| 內容 | 白色邊圈、長短刻度（每張碟一條長、之間三條短）、深色字母 |
| 字母規則 | 專輯名第一個英文字母（A–Z）；中文名用第一個字（例：「電」） |
| 揀中 | 置中嗰格：字母放大（58 對 36）、刻度同頂部弧線標記轉專輯色 |
| 可見數量 | 同時見到約 5 個字母 |
| 轉動時嘅碟 | 所有碟沿一條弧線（半徑 1000、每張隔 30°）上落移動；揀中嗰張最大（半徑 620），前後嗰啲縮到 0.72 倍兼蓋一層白紗。**右邊嗰張永遠疊喺最頂** |
| 左上資訊 | 跟住轉換碟名同年份 |

### 4.4 歌單

| 項目 | 規格 |
|---|---|
| 進入 | 㩒碟面：Wheel 落返去，隻碟放大到圓心 (940, 1090)、半徑 1080，成個畫面轉黑再壓暗 80% |
| 排列 | 歌名沿住碟心嘅一條弧線排（半徑 520、每行隔 9.2°），喺畫面右半邊；上下各見約 4 行，越遠越淡 |
| 字級 | 揀中 42、其餘 32（歌號係字級嘅 0.72 倍） |
| 揀中標示 | 中間嗰行有**白色框線**（唔填色，高 88，左邊圓頭），框線右邊接住碟芯 |
| Play 掣 | 碟芯嗰個黑色實心夾就係 play 掣，上面有白色 play icon |
| 捲動 | 歌單沿弧線轉動，隻碟跟住一齊轉；左上歌名即時更新 |
| 㩒 play 嘅次序 | ① 框線同 play 掣閃一下專輯色 → ② **成組 highlight（框線、play 掣、歌單）完全淡走**（約 0.25 秒）→ ③ 之後隻碟先開始縮返主頁位置 |

### 4.5 播放

| 項目 | 規格 |
|---|---|
| 播放針 | 隻碟返到主頁後：抬起 → 由泊位（176°）**單一方向**向下轉到碟面（99°）→ 放低。放低之後隻碟先開始轉 |
| 碟芯 | 播緊顯示 **pause icon**；外圈淺色係全長，專輯色弧線係已播進度（由 12 點位順時針） |
| 左上 | 歌號變成三條音量條；下面出 `TRACK nn · m:ss` |
| 針頭 | 針頭上有一粒小燈，播放時著專輯色 |

### 4.6 MV 電視

| 項目 | 規格 |
|---|---|
| 觸發 | 㩒左下 MV 掣（外圈著燈） |
| 唱片機 | **停低**：播放針抬起返回泊位，隻碟滑行一下停，碟芯變返 play icon，音量條同時間停住 |
| 模糊層 | 電視升起時，後面成部唱片機連標題一齊變模糊再加一層淡白 |
| 電視位置 | 由底部彈上嚟（有回彈）；機身連腳佔畫面**下半**（y 962–1920），天線另計、伸上去疊住隻碟 |
| 電視外觀 | 五層：鋁邊機殼 → 凹入深灰面板 → 暖白色斜邊框 → 黑色膠邊 → 玻璃。螢幕上下邊明顯向外拱；玻璃有反光同暗角。兩支天線、兩隻向外斜嘅圓柱腳（有膠腳） |
| 開機 | 一條橫光線打開成畫面（約 0.45 秒） |
| MV 畫面 | 16:9 影片放喺 4:3 螢幕入面，上下有黑邊；有掃描線 |
| 控制 | 面板底部三粒按鈕，左到右：**play、pause、stop**，生效嗰粒外圈著燈 |
| 熄機 | 㩒 stop：畫面變白 → 壓成橫線 → 縮成光點 → 熄滅，全程約 0.28 秒；所有燈同時熄 |
| 機身下方 | 進度線（專輯色）、指示燈、`MV` ＋歌名、已播時間、一排散熱坑 |

---

## 5. 假設（設計時自行決定，用戶未明確確認）

| # | 假設 | 位置 |
|---|---|---|
| A1 | 電視上面兩粒大旋鈕係**音量**同**跳段**（用戶只指定咗下面三粒掣做 play／pause／stop） | §4.6 |
| A2 | MV 畫面係生成嘅光斑動畫佔位；真 app 喺嗰個位放 YouTube 影片 | §4.6 |
| A3 | 三粒主頁掣喺播歌時照樣顯示（當播歌都係主頁） | §4.2 |
| A4 | 著燈色跟專輯色相，冇寫死做某一隻綠 | §3 |
| A5 | Preview 入面進度圈當首歌得 20 秒、MV 得 12 秒，純粹為咗喺短片入面睇到郁；真 app 用真實長度 | `DEMO_TRACK_SECONDS`、`DEMO_MV_SECONDS` |
| A6 | Wheel 只放咗 14 張碟（A–K、R、W、電），冇放 ¿Frank?、Ciao 2021 Live、單曲 | 見 Q3 |
| A7 | 歌單字級冇真係縮到一半（用戶要求「細一半」，實際約 0.62 倍），因為再細喺手機上難睇 | §4.4 |
| A8 | 版本號留喺右上角（用戶只要求刪走 App 名） | §3 |

---

## 6. 未解決問題（開發前要問用戶）

**Q1 最重要，會影響成個架構，建議第一個問。**

| # | 問題 | 背景 |
|---|---|---|
| **Q1** | **「播唱片」嘅聲音由邊度嚟？** | 今次 session 完全冇傾過播放來源。資料入面唯一嘅媒體係 YouTube ID（262 首入面 174 首有，88 首冇）。如果聲音都係靠 YouTube，咁「播唱片」同「睇 MV」其實係同一條片，兩者點分？冇 YouTube ID 嘅 88 首歌點播？ |
| Q2 | 「R Gram」呢個名喺畫面邊度出現？ | 已提議三個位（preload 旗幟／右上同版本號並排／電視銘牌），用戶未揀 |
| Q3 | Wheel 點處理同一個字母嘅多張碟？邊啲碟要入 Wheel？ | 17 張入面有兩張 F（Frank、¿Frank?）同兩張 R（Concert #1、Ciao 2021 Live）；仲有精選、原聲大碟、單曲 |
| Q4 | Info 掣㩒落去出乜？ | 完全未設計 |
| Q5 | Favourite 係收藏**專輯**定**歌**？存喺邊？ | Preview 係喺主頁未播歌時㩒，似係專輯層級，但冇講明 |
| Q6 | 電視點樣收返？stop 之後部電視留喺度定落返去？唱片會唔會自動繼續？ | Preview 喺熄機後就完 |
| Q7 | 首歌冇 MV 時，MV 掣點顯示？ | 88 首歌冇任何影片；有啲得 Live／Audio／Lyric Video（見 `videoKind`） |
| Q8 | 旗幟係每次開 app 都出，定只係冷啟動？進度係咪反映真實載入？ | Preview 係固定約 2 秒 |
| Q9 | 橫度、平板、桌面點排？ | 只設計咗直度手機 |
| Q10 | 重覆收錄嘅歌要唔要特別處理？ | 262 個曲目入面有 151 個標咗「亦收錄於其他專輯」（約 70 個唔同歌名，主要嚟自演唱會同精選）。資料有 `alsoOn`，介面未設計 |

---

## 7. 開發時要留意嘅設計風險

呢啲係由 preview 量出嚟、同用戶團隊規則（ai-dev-team plugin）有出入嘅位，寫 spec 時要逐項交代。

| 風險 | 數字 | 對應規則 |
|---|---|---|
| 觸控目標偏細 | 主頁三粒掣直徑 88px ≈ 32pt；電視 play／pause／stop 直徑 38px ≈ **14pt** | 一般建議最少 44pt；電視三粒掣一定要加大感應範圍 |
| 文字偏細 | 歌單 32px ≈ 11.6pt、Wheel 字母 36px ≈ 13pt、版本號 26px ≈ 9.4pt | — |
| 動畫時長 | 旗幟淡出 0.75s、電視彈出 0.8s、播放針 0.65s、歌單進出 0.7s | UX 規則要求 duration token ≤ 300ms；呢啲係招牌轉場，spec 要寫理由或者調短 |
| 流程步數 | 當前專輯揀歌播：㩒碟 → 捲動 → play = **3 步**。換碟再播：開 Wheel → 轉 → 㩒碟 → 捲動 → play = **5 步** | 3-Step Flow：4–5 步要喺 spec 寫理由同已考慮嘅簡化方案 |
| `prefers-reduced-motion` | Preview 只係停喺一格靜止畫面 | 真 app 要為旗幟、碟轉動、電視彈出提供減少動態嘅版本 |
| Icon-only 掣 | Info、Favourite、MV、play／pause／stop 全部冇文字 | 全部要 `aria-label` |
| PWA 規則 | 版本號而家係寫死 `v0.1.0` | 要改由 `package.json` build time 注入；另要自動更新、`100dvh` 固定畫面 |
| Design-Source Binding | — | UI PR 寫 `Design Origin: mockup:_mockups_/r-gram/index.html` |

---

## 8. 版權同授權（未處理）

| 項目 | 狀況 |
|---|---|
| 字體 | ITC Lubalin Graph Std Book 係商業字體。Preview **冇嵌入**，只係讀用戶部機已裝嗰隻（`local()`），冇裝就用 Rokkitt（OFL）。**PWA 要畀其他裝置用就需要 web font 授權**，或者改用 Rokkitt 等開源字體 |
| 樂隊 logo | 用戶提供嘅圖，Preview 直接當貼圖用，冇重畫。只得 572px，放大後邊位略矇；正式用要高清檔，亦要留意使用權 |
| 專輯封面 | Preview 喺瀏覽器即時由 Apple Music／Spotify CDN 載入（`coverUrl`），冇存檔。長遠靠熱連結唔穩陣，亦有使用權問題 |
| 名 | 「R Gram」未查過有冇人用緊或者註冊咗 |
| Fan-made 聲明 | 公開發佈要喺 About 或者顯眼位寫明非官方 |

---

## 9. 資料（交接時：`data/discography.json`；而家：`apps/api/seed/`）

> ⚠️ **已由 CR-004 取代（2026-11-25）**：資料而家喺 `apps/api/seed/discography.json`、`credits.json`，由 `_design_/tools/parse_discography.py`、`parse_credits.py` 由新版來源檔生成（唔人手改）：21 個發行、291 首歌，每個發行加 `category`、`categoryNo`；假專輯 `singles` 已取消（佢嗰首 Ciao 係迷你專輯《在一起》第 1 首）。下面係交接時嘅舊版樣本同數字，只作參考。

結構：

```json
{
  "albums": [{
    "order": 15, "id": "komorebi", "wheelKey": "K", "title": "KOMOREBI",
    "releaseDate": "2026-11-27", "year": 2026, "type": "錄音室專輯（預購中）", "label": "R Flat",
    "coverUrl": "https://…/1200x1200bb.jpg", "trackCount": 12, "tracksWithVideo": 8,
    "tracks": [{ "no": 1, "title": "下一位參賽者", "subtitle": "派台 2025-05-12",
                 "youtubeId": "PfP7MjLR1H4", "videoKind": "MV", "alsoOn": [] }],
    "sourceNotes": "…"
  }]
}
```

| 留意 | 說明 |
|---|---|
| 規模 | 17 張專輯、262 首歌、174 首有 YouTube ID |
| `videoKind` | `MV`／`Live`／`Audio`／`Lyric Video`／`影片` 五種；唔係全部都係真 MV |
| `wheelKey` | 已按規則計好；有兩個 F、兩個 R（見 Q3） |
| `id` | 原歌單頁有重覆 id（兩個 `frank`、兩個 `album`），JSON 入面已改成唯一（`frank-ep`、`men-on-the-dragon-ost`、`singles`） |
| 同一條片重覆用 | 演唱會同精選專輯嘅歌，好多指住錄音室版本嘅同一個 YouTube ID |
| `sourceNotes` | 係當初搵資料時嘅筆記，**部分已過時**（有啲寫「未搵 MV」但其實已有 ID；`你和我` 嘅 ID 註明要再核實）。只可當參考，唔好當事實 |
| KOMOREBI | 2026-11-27 先正式上架；4 首新歌未有影片 |
| 單曲 | 冇封面圖（`coverUrl: null`） |
| 封面尺寸 | URL 尾段 `1200x1200bb` 可以換成 `600x600bb` 等（Apple CDN）；Spotify 嗰兩張得 640px |

---

## 10. Preview 源碼入面可以參考或者重用嘅部分

| 用途 | 位置（`src/anim.js`，除非另註） | 建議 |
|---|---|---|
| 所有尺寸、位置 | 檔頭 `HOME`、`FOCUS`、`ORBIT_*`、`LIST*`、`WHEEL*`、`INFO`、`ARM`、`BUTTONS`、`TV` | 直接換算成比例用 |
| 轉場時間同緩動 | `T`、`ease*` | 當設計意圖參考，實際 token 要對返 §7 |
| 旗幟布料 | `makeFlag`、`flagWave`、`shadeFlag`、`projectFlag`、`texturedTriangle`、`drawFlagMesh` | 可以原樣搬去一個 `<canvas>`；或者用 WebGL 重寫 |
| 碟沿弧線排位 | `discPose()` | 邏輯可重用，改用 CSS transform |
| 歌單弧線排位 | `drawList()` | 同上 |
| 拉絲鋁質感 | `cylinder`、`bevelRing`、`brushedFace`、`metalKnob`、`screw` | 建議轉做 SVG gradient 或者預先輸出成圖 |
| 播放針 | `paintTonearm()` | 建議轉做 SVG，旋轉用 CSS |
| 電視 | `drawTV()`、`drawTvDial()`、`crtPath()` | 機身轉 SVG；螢幕位放 YouTube iframe，用 `crtPath` 嘅形狀做 clip-path |
| 封面抽色 | `tools/template.html` → `dominantColor()`、`loadCover()` | 可重用；需要 CDN 支援 CORS，否則用預設色 |
| 著燈色 | `glowColor()` | 可重用 |
| 背景模糊 | `blurBackdrop()` | 唔好重用；真 app 用 CSS `backdrop-filter` 或 `filter: blur()` |

---

## 11. 未驗證事項

以下嘅嘢喺設計 session 入面**冇辦法實測**，開發時要盡早驗證：

- 真封面由 CDN 載入、貼上碟面、抽色：設計環境連唔到 CDN，成條路都冇用真封面行過。
- CDN 會唔會回 CORS header（決定抽唔抽到色；抽唔到會用預設色）。
- 用戶部機嘅 Lubalin Graph 字體係咪攞得到（只喺設計環境裝咗用戶提供嘅檔案測試過）。
- 有顯示卡加速嘅瀏覽器入面，旗幟網格同模糊嘅流暢度（只喺冇加速嘅 headless Chrome 量過，每格約 75–155ms，明顯偏慢，唔代表真機表現）。
- 用戶提供過兩條旗幟參考片，設計時都開唔到，旗幟係按文字描述做。

---

## 12. 設計決定紀錄（按版本）

| 版本 | 主要改動 |
|---|---|
| v1 | 按手繪分鏡做出 5 個場景：旗幟 preload、主頁 CD、字母 Wheel、弧形歌單、播放。深色主題 |
| v2 | 旗幟改布料網格；CD 放大；碟面刪走字母；Wheel 縮細；全部字改 slab serif；歌單縮細移右；左上資訊縮 1/3 |
| v3 | 停出 MP4，只出 HTML。旗幟改淡出；主頁改白底；刪 App 名；碟距減半；黑白主色＋專輯色；CD 銀邊；歌單改白框線＋碟芯 play 掣；加播放針 |
| v4 | 播放針未播時泊喺碟外、固定冇入場、揀碟時淡出、單一方向擺動；Wheel 改淺色刻度錶盤兼收窄；播放時 pause icon＋進度圈 |
| v5 | 揀碟到歌單全程冇播放針；㩒 play 後 highlight 先消失先縮碟；加 Info、Favourite 兩粒掣 |
| v6 | 兩粒掣移去左下 |
| v7–v10 | 掣同播放針統一金屬質感；幾輪來回後定案：v7 嘅底座、配重同方形針頭殼，加一條過順滑彎入針頭嘅臂管；掣用幼身光圈、心形跟著燈色 |
| v11 | Wheel 闊度收到畫面 2/3 |
| v12 | 字體改 ITC Lubalin Graph Std Book；加 5 秒 MV 電視（總長 20 秒） |
| v13 | 電視加層次、弧面螢幕、三色；播 MV 時唱片機停低兼模糊 |
| v14 | 修正電視腳光暗；刪推桿掣；加熄電視效果 |
| v15 | 熄電視加快；播放改用下面三粒 play／pause／stop 掣 |
| v16 | 改名做 R Gram |

---

## 13. 建議開發起步次序

1. 同用戶確認 **Q1（播放來源）**，再確認 Q2–Q7。
2. `/ai-dev-team:spec`：以本文件 §3–§4 做 functional spec 嘅基礎，§5 嘅假設逐項確認或者改。
3. `/ai-dev-team:plan`：決定技術棧、媒體播放方案、資料載入方式，處理 §7 同 §8。
4. Preview-First 已有（`_mockups_/r-gram/index.html`）；之後如果畫面有改動，照規則先更新 mockup 再寫 code。
