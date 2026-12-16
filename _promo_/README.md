# R Gram 宣傳片

歌迷自製、非官方嘅 R Gram 宣傳片：用真 app（production build）錄嘅畫面合成，配原創音樂。

## 影片

| 檔案                       | 版本 | 畫面來源                    | 大小   | 備註                     |
| -------------------------- | ---- | --------------------------- | ------ | ------------------------ |
| `rgram-promo-v27-1080p.mp4` | v27  | 1× 錄影（390 × 844 CSS px） | 9.6 MB | 定稿文字、A3 配樂        |
| `rgram-promo-v28-1080p.mp4` | v28  | 2× 錄影（780 × 1688 px）    | 9.8 MB | 同 v27 一樣，畫面清晰一倍 |

| 規格     | 數值                                    |
| -------- | --------------------------------------- |
| 長度     | 40.000 秒（2400 格）                    |
| 畫面     | 1920 × 1080、60 fps、H.264、CRF 18      |
| 聲音     | AAC 192 kbps、48 kHz、−14.0 LUFS、−2.3 dBTP |
| 介面語言 | 英文（宣傳片字幕）                      |

## 鏡頭同文字（定稿）

| 鏡頭 | 時間（秒）     | 內容                 | 大字                                   | 細字                                                                 |
| ---- | -------------- | -------------------- | -------------------------------------- | -------------------------------------------------------------------- |
| 1–2  | 0–2.5          | Logo                 | （logo）                               | A fan-made gramophone for RubberBand, a Hong Kong Cantopop band.     |
| 3    | 2.5–5.678      | 碟疊                 | Pick a **song.**                       | All RubberBand songs, spinning on vinyl.                             |
| 4    | 5.678–9.356    | 轉碟                 | Spin the dial.                         | Find the album that takes you back.                                  |
| 5    | 9.356–12.533   | 落針                 | Drop the needle.                       | Sit back. Let's enjoy the song.                                      |
| 6    | 12.533–15.711  | 弧線歌單             | Sweep the **tracklist.**               | Every song, one swipe away.                                          |
| 7    | 15.711–18.889  | 歌書                 | Live the lyrics.                       | Feel the words. Find the line that's yours.                          |
| 8    | 18.889–22.067  | MV 電視              | Watch the story.                       | Step into the world behind the song.                                 |
| 9    | 22.067–25.244  | Favourites           | Tap the heart.                         | Keep the songs you love close.                                       |
| 10   | 25.244–30.422  | iPhone Duo 轉姿勢    | Fold the **phone.**                    | Your gramophone moves with you.                                      |
| 11   | 30.422–34.322  | 多裝置               | One gramophone. **Every screen.**      | （標籤：Foldable / Computer / Tablet / Phone / HomeView）            |
| 12   | 34.322–37.5    | 開 app               | Open in your browser. **No install.**  | **Add it to your Home Screen.** Music, one tap away. + `rgram.vercel.app` |
| 13   | 37.5–40        | 結尾 Logo            | （logo）                               | Made by fans, for fans. / Unofficial · Not affiliated with RubberBand |

- 所有 tagline 同一字號：大字 96 px、細字 46 px，唔分行。
- 鏡頭 4、7、8、9、11 嘅手機用同一個鏡頭視角（`dialView()`），左邊實體掣睇得到。
- 鏡頭 11 裝置跟鏡頭 10 轉姿勢嘅節奏（0.45 秒）彈出，落喺配樂拍子（第 42、43.5、45 拍）。

## 配樂

原創（冇用任何現成歌曲），city-pop／lo-fi soul 風格，版本 **A3**：

| 項目   | 設定                                                          |
| ------ | ------------------------------------------------------------- |
| 速度   | 全片固定 113 BPM；第 0 拍 = 落針（9.356 秒）                   |
| 樂器   | 結他、低音結他、鼓、鋼琴（全部合成）、黑膠沙沙聲（−6 dB）      |
| 鏡頭 11 | 裝置落地重音；11 → 12 平順過渡（落差 1.5 dB）                  |
| 結尾   | 唱盤停低（spin-down）效果                                      |
| 混音   | `volume=-3.3dB` + `alimiter=limit=0.84` → −14.0 LUFS          |

## 重新製作

全部喺 `source/`；生成物（錄影、frames、輸出）已 gitignore。需要 Node（Playwright + Chromium）、Python 3（numpy、scipy、soundfile；量度用 librosa）、ffmpeg。

**字體**：商業字體 ITC Lubalin Graph **永遠唔入 repo**。本機有就自己準備檔案：

- 錄影：`RG_FONT_FILE=/path/to/lubalin.otf`，同 build 播放端時 `VITE_FONT_URL=https://rgram.vercel.app/promo-font/lubalin.otf`（`record/app.cjs` 截住 `/promo-font/` 回呢個檔）。
- 合成：抄一份去 `source/compose/assets/lubalin-graph-book.otf`（已 gitignore），或者本機已安裝。冇就跌返 Rokkitt。
- Rokkitt 直接讀 `apps/player/src/assets/fonts/`。

### 1. 錄 app 畫面

```bash
npm run build -w apps/player
```

```bash
cd _promo_/source && RG_FORCE_DSF=2 node record/session.cjs rec7 <clip>
```

| 環境變數       | 用途                                                                  |
| -------------- | --------------------------------------------------------------------- |
| `RG_DIST`      | 播放端 build 位置（預設 `apps/player/dist`；電腦版 clip `mLaptop` 用另一個 build） |
| `RG_FORCE_DSF` | `2` = 2× 錄影（v28）；唔設 = 1×（v27）。3×、4× 會跌 fps，唔建議         |
| `RG_FONT_FILE` | Lubalin 字體檔（見上面）                                              |

Clip 名睇 `record/session.cjs` 嘅 `JOBS`（`stack1`–`stack3`、`dial`、`arc`、`booklet`、`fav`、`mv`、`mvTap`、`duo*`、`mLaptop`、`mPhone`、`mHomeview`）；每個鏡頭用邊段 app 操作睇 `plan/plan.json`。

### 2. 轉 clip 做 frames

```bash
cd _promo_/source && python3 plan/build_compose.py
```

`rec7/<clip>` → `clips7/<clip>.mp4`（60 fps）→ `compose/frames/<clip>/`，並更新 `compose/plan.js`（每個 clip 嘅時間標記）。

### 3. 合成同 render

```bash
cd _promo_/source && cat compose/head7.js compose/scenes7.js > compose/timeline.js
```

```bash
cd _promo_/source && node render/render.cjs out/frames 60
```

```bash
cd _promo_/source && ffmpeg -framerate 60 -i out/frames/%05d.jpg -c:v libx264 -pix_fmt yuv420p -crf 18 -movflags +faststart out/rgram-promo-silent.mp4
```

- `renderAt(t)` 係決定性嘅：同一個 `t` 永遠出同一格。淨睇幾格：`node render/render.cjs out/check 60 7.0 16.5`。
- 量 tagline 位置同字號：`node render/measure.cjs 7.0 16.5`。
- 改文字：`compose/scenes7.js`；改鏡頭長度：`compose/head7.js` 嘅 `SHOT_LEN`。

### 4. 配樂同混音

```bash
cd _promo_/source && python3 music/compose_v26.py A3 out/score.wav
```

```bash
cd _promo_/source && ffmpeg -i out/rgram-promo-silent.mp4 -i out/score.wav -map 0:v -map 1:a -c:v copy -af "volume=-3.3dB,alimiter=limit=0.84:level=false" -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart out/rgram-promo-1080p.mp4
```

- `compose_v26.py` 其他版本：`A`、`B`、`C`、`A2`、`A3-NOSPIN`（冇唱盤停低）。
- 檢查：`python3 music/shot_tempo_v26.py out/score.wav 113`（每個鏡頭嘅 BPM）、`python3 music/measure_a3.py out/score.wav`（每段 RMS）。
- 響度：`ffmpeg -i out/rgram-promo-1080p.mp4 -af ebur128=peak=true -f null -`。
