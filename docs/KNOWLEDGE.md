# sa-rett-vat 專案知識庫

> 最後壓縮日期：2027-01-01
> 本檔為 `sa-rett-vat` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。

## ⚠️ 待裁決衝突／待確認是否過時

（目前無）

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

### 專案願景與「為什麼要做」
- 為沙烏地阿拉伯房地產買賣與商業發票場景提供 100% 本機離線、零上傳且零尾差的 ZATCA 稅務速算器：一站涵蓋 RETT 5%（含沙烏地公民首購 SAR 1,000,000 免稅額）與 VAT 15%/0% 雙向含稅反推與 A4 摘要列印。

### 🏛️ 不可動憲法原則
- 歸屬 `(A)` 類硬法規地區限定（`data-region="SA"`），嚴守 `LAW_META` 與跨年度黃條（過 `reviewDue` 提醒但不封鎖試算）。
- 金額一律以整數 halala（1 SAR = 100 halalas）運算，確保正算與反推零尾差（`propertyPrice + rett === total`、`preTax + vat === total`）。
- 隱私底線：A4 列印選填之買賣雙方名稱、地契／發票號與 15 碼 VAT 稅號僅留記憶體列印，絕不編入分享網址 `#hash`。

### 🗣️ 真人關鍵原話摘錄
- `2026-12-27`：「真人比評審團更貴。減少真人的介入」——出廠前必完成硬防線全綠與獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環。

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-28`｜Beta 期雙語豁免｜依 `languages.md` 與派工規格，Beta 期先提供 `[ar, en]` 雙語並在 `tools/directory-names.json` 備齊 18 語顯示名稱；未來摘除 `Beta` 轉正式版時須補齊全 18 語 UI 與假人驗貨。
- `2026-12-28`｜阿拉伯文 RTL 數字與 `%` Bidi 隔離｜在 `dir="rtl"` 下直接將容器設 `dir="ltr"` 會讓主數字靠左跳離標題，且孤立的 `%` 易被 Bidi 翻轉至數字左側；改以 CSS `html[dir="rtl"]` 顯式對齊加上 Unicode LRI/PDI（`\u2066...\u2069`）包裹含 `%` 與 `SAR` 的數值片段，可同時維持數字順序正確與 RTL 視覺對齊。

## ⭐ 第三層：核心決策與踩坑解法

### 關鍵決策
- `2026-12-28`｜RETT 首購減免預設關閉＋即算對比｜依 `R132` 常見口徑預設關閉首購減免，但結果卡下方即時顯示首購可省稅額，兼顧非公民／投資案與首購族判斷。
- `2026-12-28`｜A4 列印採 `@media screen` 限縮 `[hidden]`｜避免 `R105` 蓋掉 `#printSheet[hidden]`，確保手機切換於任意分頁皆可直出乾淨 A4 表單（`R161`）。

### 踩坑與解法
- `2026-12-28`｜`ar` 標題於 `390px` 遭省略號截斷｜縮短阿文標題為「ضريبة العقار والقيمة المضافة」與區域徽章「السعودية」，頂列維持 44px 單行不截斷。

### 🚫 故意不做／已否決方案
- 不內建 ZATCA Phase 2 Fatoora XML/TLV 簽章生成（需納稅人私鑰與 CSID 憑證，超出純本機無帳號試算工具邊界）。

## 📥 第四層：近期討論收件區（待壓縮）

- `2027-01-01`｜A 軌 `calculator-kit` v1.1.0 同位取代完成（`v003`）｜`calc.js` 改為 `CalculatorKit.createCalculatorEngine(CalculatorDescriptor)` 單一引擎薄殼，公式與法規常數集中於 `tools/calculator-kit/descriptor.json`，`reviewDue` 維持原 `2027-01-01` 不因換代順延。
- `2027-01-01`｜`descriptor.privacy` 與舊版 `#share` 契約對齊｜既有 `v001`/`v002` 顯式點擊 `#share` 會分享報價參數 `#m=&a=&d=&fh=/r=`（不含 A4 欄位 `docSeller`/`docBuyer`/`docRef`/`docVatNo`），故 `descriptor.json` 誠實宣告 `privacy.share: "allowlist"` 並列出 `["mode","amount","direction","firstHome","vatRate"]`，同時通過 `stability-lint` `privacy-share-leak`。
- `2027-01-01`｜Arabic-Indic 數字與 `SA-RETT-VAT-P3-001`｜因 `calculator-kit/runtime/numeric.mjs` 尚不支援 `٠-٩`／`۰-۹`／`٬`／`٫`／`−`，目前於 `calc.js` `normalizeNumericText` 前置轉換（並已向母版投遞提案）；負數輸入（含 Unicode `−`）歸零時於 `#adjustHint` 顯示 EN/AR 說明。
- `2027-01-01`｜`origin/main` `83a9a8b` 的 `window.prompt()` 修復｜rebase 併入 `#helpShareApp` 時同步移除原生 `window.prompt()` 改用 `copyText` Toast 回饋，並於 `@media print` 頂端補齊 `[hidden] { display: none !important; }`，達成 `stability-lint --strict` 0 error / 0 warn。
