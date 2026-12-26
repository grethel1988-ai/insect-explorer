# 小小昆蟲探險家（國小二年級生態課程網站）專案筆記

## 上次做到哪（2026-12-26）
已完成首頁按鈕精簡與全站互動／繪本測驗題目微調（移除所有題目括號與文字註解並同步更新 6 個題目語音 MP3），並推送至 GitHub Pages 更新上線版本。

### 2026-12-26 完成事項
1. **首頁精簡**（[index.html](file:///d:/昆蟲生態/index.html)、[app.js](file:///d:/昆蟲生態/js/app.js)）：
   - 移除首頁 Hero 區「🔍 先去暖身站：誰是昆蟲？」按鈕與對應事件綁定，保留下方卡片區暖身站入口與「🔊 聽老師介紹」按鈕。
2. **測驗題目微調與去括號註解**（[curriculum.js](file:///d:/昆蟲生態/js/data/curriculum.js)、[stories.js](file:///d:/昆蟲生態/js/data/stories.js)）：
   - 蜻蜓互動測驗第 2 題簡化為「蜻蜓屬於哪一種變態昆蟲？」。
   - 全面移除全站互動測驗與 4 本繪本閱讀測驗題目（含題幹、選項、分類籃、連連看、排序卡片、翻翻樂與解析／提示）中的括號與文字註解。
   - 同步重新生成 6 個對應 Edge-TTS 台灣國語 MP3 語音檔（`dragonfly-q0.mp3`、`dragonfly-q1.mp3`、`butterfly-q0.mp3`、`bee-q4.mp3`、`challenge-q5.mp3`、`story-bee-q0.mp3`）。

---

## 前次進度（2026-12-25）
已完成全站 **5 種裝置尺寸響應式設計檢測與 4 項 CSS 排版修正**，並補齊最後 **4 張獨立日系水彩原畫**（小紫斑蝶與三種台灣明星螞蟻），全站插圖現已 **100% 為獨立生成之統一水彩畫風**。

### 2026-12-25 完成事項
1. **跨裝置響應式檢測與修正**（[style.css](file:///d:/昆蟲生態/css/style.css)）：
   - 實機測試 1280×800、1024×768、768×1024、390×844、360×740 共 5 種視窗與全部 5 大視圖。
   - 修正 1280×800 桌機滿版模式 `.reader-body` 長文頁垂直裁切並重疊底列（改為內部 `overflow-y: auto` 搭配 `margin: auto 0` 兼顧短文置中與長文捲動，並同步開啟 `.quiz-stage` 內部捲動）。
   - 修正 1024×768 平板橫向首頁卡片 3 顆按鈕裁切（將 `.topic-grid`／`.badge-grid` 2 欄斷點提前至 `1140px`，並補上 `641px–740px` 2+1 按鈕折行）。
   - 修正 360×740 小螢幕手機 `.reader-footer` 擠壓與橫向溢出（頁碼圓點獨立置頂、雙翻頁鍵等寬並排）。
   - 修正 390×844 手機生命史頁 `.lifecycle-img-stage` 微幅 4.1px 溢出（補齊 `min-width: 0` 與 `width: 100%; height: auto`）。
2. **補齊最後 4 張獨立日系水彩插圖**（`1152×864` JPG，統一米白水彩紙柔邊暈染風格）：
   - [butterfly-purple.jpg](file:///d:/昆蟲生態/assets/images/butterfly-purple.jpg)（小紫斑蝶：紫藍幻光前翅、白點斑紋、山野花枝）
   - [ant-formosae.jpg](file:///d:/昆蟲生態/assets/images/ant-formosae.jpg)（蓬萊家蟻：黑頭胸、胸背小刺突、黃褐腳與腹部、中高海拔苔木野花）
   - [ant-kaohsiung.jpg](file:///d:/昆蟲生態/assets/images/ant-kaohsiung.jpg)（高雄巨山蟻：金黃透亮體色、樹洞與蜜滴）
   - [ant-taipei.jpg](file:///d:/昆蟲生態/assets/images/ant-taipei.jpg)（臺北巨山蟻：深黑光澤、大頭兵蟻守衛樹洞）

3. **平板／手機觸控左右滑動翻頁**（[app.js](file:///d:/昆蟲生態/js/app.js)、[index.html](file:///d:/昆蟲生態/index.html)、[style.css](file:///d:/昆蟲生態/css/style.css)）：
   - 於 `#storybook-book`（繪本故事）與 `#reader-card`（主題小學堂）新增 `_bindSwipeNavigation` 觸控滑動翻頁（左滑下一頁、右滑上一頁；具水平門檻 48px、防垂直捲動誤觸、忽略按鈕與多指手勢、最後一頁不誤跳測驗）。
   - 於平板／手機版繪本底列顯示「👆 左右滑動也可以翻頁」提示，並加上 `touch-action: pan-y`。
4. **Git 初始化與 GitHub Pages 部署**：
   - 新增 `.gitignore`、`.nojekyll`，初始化 `main` 分支並推上公開倉庫 `https://github.com/grethel1988-ai/insect-explorer`。
   - 啟用 GitHub Pages，正式上線網址：`https://grethel1988-ai.github.io/insect-explorer/`。
   - 產出課堂投影／列印用 QR Code：[qrcode-insect-explorer.png](file:///d:/昆蟲生態/qrcode-insect-explorer.png)。

---

## 前次進度（2026-12-20）
已完成「**小小昆蟲探險家**」全站文章、測驗與首頁文案的**去 AI 味全面改寫**（套用 `speak-human-tw` Skill）、繪本與小學堂**標題置中與段落首行空二字排版**、多音字補齊（含「繭殼／卵殼／背殼／空殼／破殼」與「睡上一覺／長出／長成」），並同步重產全站 **135 個 Edge-TTS 台灣國語 MP3 語音檔**。

### 2026-12-20 完成事項
1. **全站去 AI 味改寫（`speak-human-tw`）**：
   - [stories.js](file:///d:/昆蟲生態/js/data/stories.js)：改寫 4 本第一人稱繪本（24 頁）與 20 題閱讀測驗，清理密集破折號、罐頭正向收尾、預告式導言、假坦白鉤子與浮誇修飾，保留所有生態事實、難字注音與測驗知識點。
   - [curriculum.js](file:///d:/昆蟲生態/js/data/curriculum.js)：改寫 5 大主題小學堂（29 頁）、15 個生命史階段與 46 題題庫，精簡過密粗體（每頁 2–3 處核心詞）、去除「超級／精準／夢幻」等空洞修飾與重複罐頭稱讚。
   - [index.html](file:///d:/昆蟲生態/index.html)：精修首頁介紹文案、護照說明與過關彈窗文字，並同步更新開場語音稿 `INTRO_TEXT`。
2. **文章閱讀排版調整**（[style.css](file:///d:/昆蟲生態/css/style.css)）：
   - 繪本標題（`.story-page-title`）改為置中對齊（`text-align: center`）。
   - 繪本段落（`.story-page-text p`）與小學堂文章段落（`.read-content p`）加上首行空二字（`text-indent: 2em`）。
   - 於 `.zh-wrap` 加上 `text-indent: 0`，避免難字注音繼承段落縮排而跑位。
3. **多音字修正與全站語音重產**（[generate_audio.py](file:///d:/昆蟲生態/scripts/generate_audio.py)）：
   - `PRONUNCIATION_MAP` 新增 `睡上一覺→睡上一叫`、`長出→掌出`、`長成→掌成`、`繭殼→繭咳`、`卵殼→卵咳`、`背殼→背咳`、`空殼→空咳`、`破殼→破咳`。
   - 同步重產全站 **135 個** MP3 語音檔，驗證零空檔、HTML 標籤零錯配。

---

## 前次進度（2026-12-13）
已在「**小小昆蟲探險家**」原有四大昆蟲主題卡片下，新增四本台灣明星昆蟲第一人稱**日系細緻水彩電子書繪本**（纖紅蜻蜓、高雄巨山蟻、小紫斑蝶、東方蜂），並完成 3D 電子書翻頁效果、翻頁音效、每本 5 題專屬閱讀測驗與 44 段 Edge-TTS 台灣國語語音朗讀。

### 2026-12-13 新增事項
1. **四大明星昆蟲第一人稱繪本與 20 題閱讀測驗**（[stories.js](file:///d:/昆蟲生態/js/data/stories.js)）：
   - 主題一・蜻蜓 ➔ 《纖紅蜻蜓：南投草澤的紅寶石空投俠》（6 頁繪本 ＋ 5 題閱讀測驗）
   - 主題二・螞蟻 ➔ 《高雄巨山蟻：陽光樹洞裡的金黃飛毛腿》（6 頁繪本 ＋ 5 題閱讀測驗）
   - 主題三・蝴蝶 ➔ 《小紫斑蝶：跨越山谷的紫色幻光旅人》（6 頁繪本 ＋ 5 題閱讀測驗）
   - 主題四・蜜蜂 ➔ 《東方蜂：晨霧山林裡的熱血小騎士》（6 頁繪本 ＋ 5 題閱讀測驗）
2. **電子書 3D 翻頁閱讀器**（[index.html](file:///d:/昆蟲生態/index.html)、[app.js](file:///d:/昆蟲生態/js/app.js)、[style.css](file:///d:/昆蟲生態/css/style.css)、[speech.js](file:///d:/昆蟲生態/js/speech.js)）：
   - 首頁 4 張昆蟲卡片新增「`🎨 繪本故事`」按鈕，並支援小學堂 ↔ 繪本故事 ↔ 閱讀測驗快速切換。
   - 桌機採對開書脊與 CSS 3D `rotateY` 翻頁動畫（支援左右方向鍵與頁碼點點跳頁），搭配 Web Audio 柔和紙張翻頁音效 `playPageFlip()`；手機直向自動切換滑動翻頁。
   - 讀完第 6 頁後直接銜接 5 題繪本閱讀理解測驗，星等紀錄保存於 `localStorage`（`storyStars`）。
3. **日系細緻水彩插圖與語音檔**：
   - 新增 24 幅繪本插圖於 `assets/images/stories/`：**全數 24 / 24 幅**皆為全新獨立生成之日系細緻水彩原畫（`1152×864`，每本 6 頁完全對應故事場景、無文字無浮水印）。
   - 擴充 [generate_audio.py](file:///d:/昆蟲生態/scripts/generate_audio.py) 支援 `--only-stories` 與 `--only-fixed`，完成生成 44 個新 MP3（`story-*-p0..5.mp3`、`story-*-q0..4.mp3`）。
4. **語音多音字修正與全域 Skill 建立**：
   - 於 [generate_audio.py](file:///d:/昆蟲生態/scripts/generate_audio.py) 新增 `PRONUNCIATION_MAP` 同音字替換表（僅套用於 TTS 朗讀，不影響畫面顯示）：`長大→掌大`、`睡大覺→睡大叫`、`打招呼→打招乎`、`越長越壯→越掌越壯`、`樹葉縫裡→樹葉鳳裡`、`黃澄澄→黃成成`，並同步重產受影響之 MP3。
   - 調整東方蜂第 3 頁與測驗第 2 題用語：「剛畢業時」改為「剛成蟲時」，並同步更新語音檔。
   - 新增全域 Skill [SKILL.md](file:///C:/Users/User/.gemini/config/skills/taiwan-tts-mp3/SKILL.md)（`taiwan-tts-mp3`），未來生成語音檔時自動採用 Edge-TTS 自然台灣國語 MP3、提供男／女聲選項，並自動套用多音字替換表。

---

## 既有基礎（2026-12-12）
已完成整套國小二年級「**小小昆蟲探險家**」純前端互動生態課程網站，整合 NotebookLM《二年級生態》研究報告與台灣在地明星昆蟲教材，支援直接雙擊 [index.html](file:///d:/昆蟲生態/index.html) 離線開啟，也支援本機伺服器與 GitHub Pages 部署。

### 今日完成事項
1. **完整 6 大關卡架構**（[curriculum.js](file:///d:/昆蟲生態/js/data/curriculum.js)）：
   - **暖身站：誰是昆蟲？**（2 頁昆蟲小學堂 ＋ 選擇題 ＋ 9 張卡片拖曳分類，含蜻蜓、蟑螂、白蟻）。
   - **主題一：蜻蜓**（7 頁蜻蜓小學堂，含互動聚光燈生長過程、性別秘密、纖紅蜻蜓與無霸勾蜓獨立專頁 ＋ 8 道測驗）。
   - **主題二：螞蟻**（8 頁螞蟻小學堂，含互動聚光燈生長過程、性別與雄蟻專頁、蓬萊家蟻／高雄巨山蟻／臺北巨山蟻三頁獨立專頁 ＋ 8 道測驗）。
   - **主題三：蝴蝶**（5 頁蝴蝶小學堂，含互動聚光燈生長過程、性別秘密、小紫斑蝶與台灣寬尾鳳蝶獨立專頁 ＋ 8 道測驗）。
   - **主題四：蜜蜂**（7 頁蜜蜂小學堂，含互動聚光燈生長過程、性別與雄蜂專頁、東方蜂與西洋蜂獨立專頁 ＋ 8 道測驗）。
   - **終極大挑戰：昆蟲博士關**（10 題綜合選擇 ＋ 1 題 8 小題綜合配合題 ＋ 1 題 8 張卡片翻翻樂記憶配對）。
2. **專屬兒童繪本水彩插圖**：共生成並整理 18 張水彩插圖於 `assets/images/`（含 4 張生命史循環圖、9 種台灣明星昆蟲獨立圖），全數採用 `object-fit: contain` 避免裁切。
3. **互動功能與低年級友善設計**：
   - **動態聚光燈效果**：切換「卵、幼蟲／水蠆、蛹、成蟲」按鈕時，左側生命史循環圖自動打上聚光燈＋金色光圈，並與下方步驟膠囊三邊聯動。
   - **右側直式注音**：依台灣國小課本標準排版（二三四聲在右側、輕聲在上方），附頂部一鍵開關。
   - **自然台灣國語語音**：使用 `edge-tts`（`zh-TW-HsiaoChenNeural`，語速 `-6%`）預先生成全站 MP3 語音檔於 `assets/audio/`，搭配可重複執行的批量腳本 [generate_audio.py](file:///d:/昆蟲生態/scripts/generate_audio.py)。
   - **滿版無捲軸與響應式設計**：桌機寬螢幕（`≥ 1180×780`）單視窗滿版零右側捲軸；平板橫／直向與手機（`390×844`）實測全部 PASS。
   - **探險護照**：使用 `localStorage` 保存 6 枚徽章與星等進度。

---

## 踩坑與注意事項
- **直接雙擊 `index.html`（`file://`）相容性**：瀏覽器會阻擋 `file://` 的 ES Module（`<script type="module">`），已全面改為標準 `<script>` 搭配全域 `window.InsectApp` 命名空間，雙擊與 HTTP 伺服器完全一致。
- **Edge-TTS 多音字（破音字）處理**：免費版 `edge-tts` 不支援自訂 SSML `<phoneme>`，改採「畫面 HTML 與 `speakText` 分離 ＋ `PRONUNCIATION_MAP` 同音字替換表」處理，修改後執行 `py -X utf8 scripts/generate_audio.py --only-fixed` 即可快速只重產受影響語音。
- **圖片 `alt` 含注音 HTML**：`page.title` 含 `<span class="zh-wrap">` 時不可直接塞進 `alt="..."`，已於 [app.js](file:///d:/昆蟲生態/js/app.js) 用 `replace(/<[^>]+>/g, '')` 去除標籤。
- **CSS `text-indent` 繼承注音跑位**：段落 `<p>` 加上 `text-indent: 2em` 時，內部的 `inline-flex`／`inline-block` 注音元素 `.zh-wrap` 會繼承縮排導致字與注音間出現空白，已於 `.zh-wrap` 加上 `text-indent: 0` 解決。
- **全站插圖統一**：原本以裁切柔邊暫代的 `butterfly-purple.jpg` 與三張螞蟻特寫圖已於 2026-12-25 全數替換為獨立生成之 `1152×864` 日系水彩原畫。

---

## 下一步建議
1. **實體平板／手機試用驗收**：掃描 [qrcode-insect-explorer.png](file:///d:/昆蟲生態/qrcode-insect-explorer.png) 開啟線上網站，實測繪本與小學堂的手指左右滑動翻頁、語音朗讀播放與測驗點擊操作。
2. **班級課堂微調**：依學生實際使用回饋調整注音、題目難度或補充教材（修改 [curriculum.js](file:///d:/昆蟲生態/js/data/curriculum.js) 後重跑 `py -X utf8 scripts/generate_audio.py`，再 `git push` 即可自動更新網站）。
