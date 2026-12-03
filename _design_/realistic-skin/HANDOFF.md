# R Gram 擬真材質（Realistic Skin）交接

> 來源：claude.ai 設計 session，2026-12-03。用戶逐步睇過並確認唱盤主畫面同 MV 電視兩個畫面（最後一句：「依家 OK 晒，可以整理比 R Gram」）。
> 呢份文件只係交接材料：**未改過 repo 任何檔案、未開 branch、未 push**。
> 設計畫布（有真封面同 MV 畫面嘅版本，連原圖對照）：https://claude.ai/artifact/GKAoouQbXmLvLau4awjh7B （私人連結，只有用戶開到）

## 1. 包內容同擺位

解壓後成個放入 repo 根，路徑已跟 `_mockups_/`、`_design_/` 慣例。

| 路徑 | 內容 |
| --- | --- |
| `_mockups_/realistic-skin/index.html` | 靜態預覽：唱盤主畫面 + MV 電視，各 393 × 852（build 出嚟，唔好直接改） |
| `_mockups_/realistic-skin/src/build.py` | `python3 _mockups_/realistic-skin/src/build.py` 重新生成 `index.html` |
| `_mockups_/realistic-skin/src/turntable.template.html`、`tv.template.html` | 兩個畫面嘅 source（HTML + inline SVG） |
| `_mockups_/realistic-skin/src/turntable_parts.py`、`tv_parts.py` | 用參數生成嘅零件：旋鈕刻度、唱頭（銀／黑）、顯像管弧面路徑 `barrel()` |
| `_mockups_/realistic-skin/src/materials.css` | 材質 token（拉絲鋁、滾花、黑膠反光） |
| `_mockups_/realistic-skin/src/assets/` | **Placeholder**：碟芯封面、MV 畫面、Dynamic Island 縮圖；`tv-bg.jpg` = 唱盤畫面縮圖（電視後面模糊背景） |
| `_design_/realistic-skin/preview-*.png` | 用 placeholder render 嘅兩張預覽 |
| `_design_/realistic-skin/HANDOFF.md` | 呢份文件 |

冇放入包（repo 係 public）：真封面同 MV 畫面嘅截圖、用戶畀過嘅參考相（唱臂、唱頭、AI 電視圖）、Lubalin 字體檔。

## 2. 建議流程

1. 呢個係**視覺語言改動**，同 `_design_/HANDOFF.md` §3「黑白 + 專輯色、白色主畫面」有出入，而 Functional Spec 已 Approved → 要行 **Change Request**（上一個係 CR-017）。
2. 現有 Design Source 係 `_mockups_/home-turntable/src/template.html`。呢個包係獨立預覽，**未合併入嗰份設計稿**；CR 要決定係將數值同畫法寫返入 `template.html`（出新一版），定係將 `realistic-skin` 列為唱盤同電視外觀嘅 Design Source。
3. PR 嘅 Design Origin 行：`mockup: _mockups_/realistic-skin/index.html`。
4. `claude/charming-cannon-8yulp0` push 即部署 Worker；今次只涉及 `apps/player`，但照舊要過 review 同 QA 先 push。

## 3. 已確認嘅決定（用戶原話整理）

| # | 決定 |
| --- | --- |
| R1 | 兩個畫面保留原本 layout、文字、封面，只加材質、光暗同機械細節 |
| R2 | 底色由純白改做暖象牙色，有幼紋；調色係象牙白、拉絲銀、深石墨、黑 |
| R3 | 唱臂 J 位：主管直落，輕微彎一下，之後有一段**直管**入唱頭；唱頭同尾段直管成一直線 |
| R4 | 唱頭放大、加細節，揀**銀色**（同黑色版比較過之後揀；黑色版參數仲喺 `turntable_parts.VARIANTS`） |
| R5 | MV 電視同一套擬真風格，立體感要強 |
| R6 | 顯像管玻璃同邊框上下邊要**向外拱**（用戶指出平邊版本「無咗弧形凸出嚟嘅感覺」） |
| R7 | 電視機腳：圓錐腳，光暗要合理；比第一版**粗一半、短三分一** |
| R8 | 光源統一右上方：高光偏右上，陰影落左下 |

用戶問過能否做到 AI 圖嗰種相片級立體感：純 code 做唔到；混合做法（AI 圖做靜態機身底圖 + code 疊動態部分）提出咗，**用戶未揀**，而家係純 code 版。

## 4. 座標換算

預覽係 393 × 852 CSS px（高身手機）。app 嘅 `DESIGN_WIDTH` = 1080、`DESIGN_HEIGHT` = 1920（`stage/fitStage.ts`），所以 **闊度同 x：預覽 px × 2.748 = 設計單位**。

y 唔可以直接乘：預覽比 1920 高，上下組各自貼頂貼底，仲有安全區。用**相對位移**換算：

| 參考點 | 預覽 px | 設計單位 | 驗證 |
| --- | --- | --- | --- |
| 碟心 | (341.67, 554.33) | `DISC` (940, 1196) | 唱臂軸心相對碟心 −315.0px × 2.748 = −866，同 `ARM.y` 330 − 1196 吻合 |
| 電視機身左上角 | (13.2, 457.3) | `PHONE_TV` (36, 928) | 機身闊 366.2px × 2.748 = 1006，同 `w` 1008 吻合 |

下面數值全部係預覽 px。

## 5. 唱盤主畫面

位置同大細冇變嘅：碟、唱盤邊、碟芯、播放掣、三粒細掣、旋鈕同刻度、螺絲、左上資訊、版本號。

| 零件 | 數值 | 畫法重點 |
| --- | --- | --- |
| 底色 | `#fefcf7` → `#f7f3ea` → `#ece6d9` 放射漸變，光心 (64%, 16%) | 上面疊 `feTurbulence` 細紋，`mix-blend-mode: multiply`，opacity .36 |
| 唱盤邊 | R 260.7 | 拉絲錐形漸變 + 幼滾花；陰影落左下 |
| 黑膠 | R 254.7 | 由上至下：邊唇 → 5 條分軌（R 119／151／178／208／232）→ `--gloss` → 幼坑紋（週期 1.5px）→ 粗坑紋（7.1px）→ `--sheen` → 底色 |
| 內圈光面 | R 100.5 | 光面 + 鎖紋，食返 `--sheen` |
| 唱臂軸心 | (327.5, 239.3)，底座 R 33.7，軸帽 R 11.7 | 底座拉絲鋁 + 4 粒螺絲（離軸心 ±17） |
| 臂管 | 粗 7.4 | `M327.5 239.3 L298.2 419.77 Q296.12 432.6 298.31 441.33 L301.48 453.94`；6 層描邊做圓管高光 |
| 臂管角度 | 主管向左偏 9.2°；尾段向右偏 14.1°（彎 23.3°） | 套環喺主管 `y`=13、100、168（由軸心起計） |
| 配重 | 31 × 39，跟主管轉 9.2° | 滾花帶 + 黑色刻度環 + 螺紋短軸 |
| 唱頭 | 原點 (301.48, 453.94)，轉 75.9°；長 28、後闊 16、前闊 14 | 滾花鎖環（5.6 × 10）、兩條長槽（13 × 2.2）各一粒一字螺絲、中間凸筋、前端三條對位刻度、cartridge 前嘴凸出 3.2、側面 finger lift |
| 落影 | 臂、配重、唱頭一齊 `translate(-11, 8)`、模糊 2.7、opacity .5 | 現有 `ARM_SHAPE.tube.shadow` 係 (5, 9)：方向相反，見 §9 |

## 6. MV 電視

位置同大細照原圖，機腳同顯像管形狀除外。

| 零件 | 數值（機身內嘅以機身左上角做原點） | 畫法重點 |
| --- | --- | --- |
| 背景 | 唱盤畫面模糊 11px + 象牙色薄紗（約 .74–.84） | app 入面應該照舊用 `backdrop-filter`（D113），唔使圖 |
| 機身 | (13.2, 457.3)，366.2 × 326.7，圓角 14 | 橫向拉絲（暖銀）、圓邊內陰影、底部 3.6px 厚度、陰影落左下 |
| 黑色面板 | (9.8, 9.4)，347 × 247，圓角 10 | 深凹內陰影 |
| 米色邊框 | (15.1, 14)，273 × 237.7 | `barrel()`：左右拱 1.4、上下拱 3、角 24／23；外加內斜面 |
| 玻璃 | (27.1, 23.7)，249 × 218.3 | `barrel()`：左右拱 2.4、上下拱 5.5、角 26／24；用 `clip-path: path()` 裁 |
| MV 畫面 | 玻璃內 (4.7, 42.3)，239 × 134.4（16:9） | 掃描線（2px 週期）、四邊弧形遮罩令畫面邊微彎、暗角、頂部跟弧度嘅反光線、左上柔光 |
| 控制面板 | (292.8, 15.7)，58.3 × 234.7，圓角 9 | 喇叭柵 8 條（間距 5.5） |
| 旋鈕 | Ø 51.6，中心喺面板內 (29, 93.2) 同 (29, 173.2) | 黑色刻度盤 24 格 + 滾花銀帽 Ø 33.6 + 凸起把手 25 × 6.6 |
| 底部一行 | 進度線 (25.4, 265.2) 闊 192.4；虛線 (25.4, 308.1) 闊 188.4 | 凹槽、橙色 LED 燈、凹刻虛線 |
| 播放掣 | Ø 29，中心 x = 254.6／299／343.5，y = 290.7 | 凸環 + 凹面；啟用中嘅掣橙色光圈 `#f5a623` |
| 機腳 | 頂中心 (75.2, 782) 同 (317.5, 782)；頂闊 27.6、底闊 14.6、長 25.5；外撇 11° | 圓錐光暗（高光帶跟錐度收窄）、弧形金屬環 `y` 15.5–17.6、黑膠腳墊、頂部機身遮擋陰影、腳底貼地陰影 |
| 天線 | 尖端 (120, 350)、(269.3, 335.3)；底座 x 180.3–212.3 | 三節伸縮、圓珠尖 |

現有 `phoneTv.ts` 已經有 `mask.bulgeX/Y`、`glass.bulgeX/Y`（9／20 設計單位）同 `corner`：新弧面可以用返呢啲欄位，數值換算後對比。機腳現時長 92 設計單位，新版約 70；頂闊約 76。

## 7. 材質 token（`materials.css`）

| Token | 用途 |
| --- | --- |
| `--alu` + `--hair` | 拉絲鋁圓面：細掣、旋鈕面、唱臂底座、播放掣 |
| `--knurl` + `--shade` | 滾花邊：音量旋鈕外圈、中央播放掣、電視旋鈕 |
| `--sheen`、`--gloss` | 黑膠反光扇形（主扇形約 236°，對面 57°） |

搬入 app 時改名對齊 `apps/player/src/styles/tokens.css`；現有 `--color-stage: #f4f4f2` 會由象牙色取代（`--color-paper: #f5f3ee` 已經接近）。

## 8. 對應現有檔案（建議落手位）

| 範圍 | 檔案 |
| --- | --- |
| 唱臂、唱頭 | `components/tonearm/armShape.ts`（`path`、`head`、`shell`、`cartridge`、`collar`、`counterweight`）、`ArmTube.tsx`、`Tonearm.tsx`、`tonearm.css` |
| 黑膠、唱盤邊 | `components/disc/Vinyl*.tsx`、`vinylLayer.ts`、`discStyle.ts`、`disc.css` |
| 細掣、旋鈕 | `components/metal-button/metalButton.css`、`components/knob/*`、`components/metal/StageGradient.tsx` |
| 電視 | `components/tv/TvShell.tsx`、`TvGlass.tsx`、`TvScreen.tsx`、`TvPanel.tsx`、`TvKnob.tsx`、`TvButtons.tsx`、`tvShapes.ts`、`tv.css` |
| 版面數字 | `stage/layouts/phone.ts`、`phoneTv.ts`（數值係資料，元件只讀表） |
| 底色、token | `styles/tokens.css`、`stage/stage.css` |

## 9. 我自行決定嘅位（未逐項問用戶）

- **唱頭小燈冇咗**：現有 `ARM_SHAPE.led`（著燈光暈）喺新唱頭變咗螺絲位。要保留就要揀位（例如前端對位刻度位置）。
- **落影方向**：新版統一落左下；現有唱臂落影係右下。
- **灰字加深**：年份、歌號時間、版本號用 `#6f6b63`，為咗喺象牙底有 4.5:1 對比。
- **電視背景**：預覽用圖模擬模糊；橙色 accent 照原圖保留。
- **機腳外撇角度**：9.7° → 11°，因為腳粗咗之後照舊角度外側邊會向內收。
- **Status bar** 係重畫嘅示意，唔屬於 app。

## 10. 未解決問題

| # | 問題 |
| --- | --- |
| Q1 | 專輯色規則：「揀中嘅 CD 帶出自己嘅顏色」喺擬真材質下面仲用唔用？用喺邊度（LED、光圈、刻度）？ |
| Q2 | 唱頭小燈要唔要保留？（§9） |
| Q3 | 字母盤、弧線歌單、歌書、細唱片機、Preload 旗幟、管理端跟唔跟呢套材質？今次只做咗兩個畫面 |
| Q4 | 唱臂其餘姿勢（泊位、升針）同暗層上面嘅樣未畫 |
| Q5 | 混合做法（AI 底圖）仲考唔考慮？ |

## 11. 風險同規則出入

- **效能**：全畫面 `feTurbulence`、多層 `repeating-radial-gradient`／`conic-gradient`、SVG 模糊濾鏡。碟會轉，T-131 嘅碟面點陣快取同 `vinylLayer` 靜止層要重新量；建議紋理預先畫成點陣，唔好每格重算。
- **摩爾紋**：幼坑紋（1.5px 週期）喺非整數縮放會出紋；舞台按比例縮放時要試。
- **感應範圍**：電視播放掣 Ø 29、細掣 Ø 32.6，視覺大細同原圖一樣，44pt 感應範圍照現有做法另計。
- **元件規則**：`.tsx` 函數 ≤ 50 行、檔案 ≤ 150 行、唔用 magic number。預覽嘅 inline style 同座標要拆成幾何表同 CSS。
- **i18n**：預覽入面嘅 `aria-label` 係示意，正式文字經 `src/i18n/zh-Hant.ts`，用中文書面語。
- **字體**：預覽後備字體係 Roboto Slab；app 照 FR-041（已裝 Lubalin → bucket 字體檔 → Rokkitt）。

## 12. 未驗證

- 冇喺真機（iPhone）睇過：紋理清晰度、摩爾紋、流暢度都未知。
- 預覽只係靜態：碟轉動、唱臂郁動、旋鈕轉動、電視升起同熄機效果都未喺新材質下試過。
- `clip-path: path()` 喺設計畫布檢視器 render 正常；Safari 實機未試。
- 換算只對過碟心、唱臂軸心、電視機身三個點；其餘數值搬入幾何表時要逐個對 `clearance.test.ts`。
