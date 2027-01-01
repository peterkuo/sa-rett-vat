# sa-rett-vat 接手紀錄

## 專案狀態總覽

- **專案名稱**：Saudi RETT 5% & VAT 15%（`sa-rett-vat`）
- **地區分類**：**(A) 類硬法規地區限定**，`data-region="SA"`（Saudi Arabia / ZATCA）
- **目前版本**：`v003 · Beta`（`version.js` = `v003`；A 軌 `calculator-kit` v1.1.0 同位取代完成）
- **前序 Git 整合**：已將本機 `docs/LAW-SPEC.md`（R0-VERIFIED）乾淨 rebase 至 `origin/main` `76f78b9`（`v002`，含 `83a9a8b` `#helpShareApp` 與 `history/v001.html`），並整合未提交之 `SA-RETT-VAT-P3-001` 負價提示（改為原生 `amountInput` 綁定＋EN/AR 雙語提示）。
- **評審團 2.1 自評分數**：**97 / 100**（0 P0、0 P1；已修復 `SA-RETT-VAT-P3-001` 負價歸零提示、移除 `83a9a8b` 殘留之 `window.prompt` 改走 Toast 複製回饋、並補齊 `@media print` `[hidden]` 護欄）。

## 同位取代 Parity Matrix（Step 4）

| 功能 / 賣點 | 狀態 | 備註 |
|---|---|---|
| RETT 5% 正算 / 反推（含首購 SAR 1M 免稅額） | `preserved` | 移轉至 `calculator-kit` BigInt halala DAG（零尾差） |
| 首購減免即算對比與 `stateBorneRett` | `preserved` | `descriptor.json` 輸出 `firstHomeSavings` / `stateBorneRett` |
| VAT 15% / 0% 正算 / 反推與 375K 門檻旗標 | `preserved` | 移轉至 `calculator-kit` DAG，新增 `exceedsVatThreshold` |
| Arabic-Indic 數字（`٠-٩` / `۰-۹` / `٬` / `٫`） | `preserved` | 由 `calc.js` `normalizeNumericText` 前置正規化（已提案母版支援） |
| 負價／超上限／亂碼提示（`SA-RETT-VAT-P3-001`） | `improved` | `parseSarInput` 偵測 ASCII `-`、Unicode `−` 與阿文負號，顯示 `#adjustHint` |
| `?` 彈窗內 `#helpShareApp`（`origin/main` `83a9a8b`） | `corrected` | 保留按鈕與 44px 熱區，移除違規 `window.prompt()` 改用 `copyText` |
| 顯式點擊 `#share` 報價分享連結（`#m=...&a=...`） | `preserved` | `descriptor.privacy` 誠實宣告 `allowlist`；A4 參考欄永不入 `#hash` |
| A4 列印與 `docSeller`/`docBuyer`/`docRef`/`docVatNo` | `preserved` | `@media print` 補齊 `[hidden]` 護欄，實測無洩漏 |
| 雙語 `[ar, en]` RTL Bidi 隔離、18 語目錄名、Presets、Undo | `preserved` | 全數保留並通過無頭 Edge 雙端驗證 |
| `localStorage`（`sa-rett-vat.state` / `.language`） | `preserved` | 通過升級→編輯→回退→再升級無損往返測試 |
| `sw.js`、`offline.html`、`manifest.webmanifest`、`history/` | `preserved` | 新增快取／內嵌 `calc-kit.js` 與 `calc-descriptor.js`；未改 `scope`/`start_url` |

## 法規常數與自動化驗證結果

- **`LAW_META`**（單一真實來源：`tools/calculator-kit/descriptor.json`）：
  - `ruleSetId`: `'sa-2025-2026'`
  - `region`: `'SA'`
  - `taxYear`: `'2025-2026'`
  - `effectiveFrom`: `'2025-04-09'`
  - `effectiveTo`: `'2026-12-31'`
  - `reviewDue`: `'2027-01-01'`（未因換代自動順延；R0 核驗紀錄見 `docs/LAW-SPEC.md`）
  - `authority`: `'ZATCA (Zakat, Tax and Customs Authority)'`
  - `officialUrl`: `'https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/RETT.aspx'`
- **自動化檢查（全綠）**：
  - `check-law-spec.mjs sa-rett-vat --require-r0-verified` → `ok: true`（`R0-VERIFIED`，2 來源，5 抽檢，1 有效 log）
  - 三方對拍（舊引擎 × 新 `calculator-kit` × 獨立 BigInt Oracle）→ **3,512 / 3,512 組，0 差異**、10/10 JSON Oracle、100/100 往返守恆、3/3 突變攔截、狀態升級回退無損
  - `node --test tools/verify.mjs` → **21 / 21 PASS**
  - `verify-calc-app.mjs sa-rett-vat --require-law-spec --smoke` → `ok: true`（10 Oracles、5 R230 探針、**`stability-lint --strict`: 0 error / 0 warn**、**`stability-smoke`: 8/8 gates PASS**）
- **雙端 CDP 實拍與互動探針（`cdp-capture.mjs` + `probe-ui.mjs`，已檢視 PNG）**：
  - 桌機 `1280×800`（EN）：`iw === sw === 1280`，單屏收盡，0 溢位
  - 手機 `390×844`（EN）：`iw === sw === 390`，0 溢位
  - 手機 `390×844`（AR `?lang=ar`）：`dir="rtl"`，頂列 `44px`，`iw === sw === 390`，`%` Bidi 正常，0 溢位
  - 橫向 `844×390`、`offline.html` `1280×800`、A4 `@media print` `794×1123`：全數 0 溢位、`#printParties[hidden]` 隱蔽正常
  - R203 最短路徑與 `SA-RETT-VAT-P3-001`：`1,000,000 -> 1,050,000.00 SAR`、首購 `1,000,000.00 SAR`、反推 `1,428,571.43 SAR`、`−1000000` 移焦顯示 `#adjustHint` 並歸零、阿文數字 `١,٥٠٠,٠٠٠ -> 1,575,000.00 SAR`、VAT `10,000 <-> 11,500`、`#helpShareApp` `44px` 正常
- **待測／未驗項目**：iOS Safari / Android Chrome 實機安裝、正式 GitHub Pages 線上 `v003` 複驗、摘 `Beta` 轉正式版前之 18 語系 UI 補齊與 `PERSONA-QA` 黑盒驗貨。

## 公開清單 18 語系一句話自然簡介草稿（R040）

- `en`: Calculate Saudi Arabia 5% RETT (with SAR 1M First Home exemption) and 15% VAT invoices offline. (Saudi Arabia)
- `zh-TW`: 沙烏地阿拉伯 5% 房地產交易稅（含首購 100 萬里亞爾免稅額）與 15% 增值稅雙向離線試算。（沙烏地阿拉伯適用）
- `zh-CN`: 沙特阿拉伯 5% 房产交易税（含首套房 100 万里亚尔免税额）与 15% 增值税双向离线计算。（沙特阿拉伯适用）
- `ja`: サウジアラビアの不動産取引税 5%（初回住宅 100 万 SAR 免税対応）と付加価値税 15% のオフライン試算。（サウジアラビア向け）
- `ko`: 사우디아라비아 부동산 거래세 5%(첫 주택 100만 리얄 면세 포함) 및 부가세 15% 오프라인 계산기. (사우디아라비아 전용)
- `es`: Calcula sin conexión el impuesto inmobiliario RETT del 5 % (exención primera vivienda 1M SAR) y el IVA del 15 % en Arabia Saudí.
- `pt`: Calcule offline o imposto imobiliário RETT de 5% (isenção de 1M SAR para primeira casa) e o IVA de 15% da Arábia Saudita.
- `fr`: Calculez hors ligne la taxe immobilière RETT de 5 % (exonération premier logement 1 M SAR) et la TVA de 15 % en Arabie saoudite.
- `de`: Saudi-Arabien: 5 % Immobiliensteuer RETT (1 Mio. SAR Erstwohnsitz-Befreiung) und 15 % MwSt offline berechnen.
- `it`: Calcola offline l’imposta immobiliare saudita RETT 5% (esenzione prima casa 1M SAR) e l’IVA al 15%.
- `ru`: Офлайн-расчёт налога на недвижимость 5% RETT (льгота 1 млн SAR на первое жильё) и НДС 15% в Саудовской Аравии.
- `tr`: Suudi Arabistan %5 RETT emlak vergisi (1M SAR ilk ev muafiyeti) ve %15 KDV fatura hesaplayıcı.
- `ar`: حاسبة محلية لضريبة التصرفات العقارية 5% (مع إعفاء المسكن الأول حتى مليون ريال) وضريبة القيمة المضافة 15% في السعودية.
- `hi`: सऊदी अरब के लिए 5% RETT प्रॉपर्टी टैक्स (10 लाख SAR प्रथम घर छूट सहित) और 15% VAT ऑफ़लाइन कैलकुलेटर।
- `bn`: সৌদি আরবের ৫% RETT সম্পত্তি কর (১ মিলিয়ন SAR প্রথম বাড়ি ছাড়সহ) ও ১৫% VAT অফলাইন হিসাব।
- `id`: Hitung pajak properti Saudi RETT 5% (bebas pajak rumah pertama 1 juta SAR) dan PPN 15% secara luring.
- `vi`: Tính ngoại tuyến thuế bất động sản 5% RETT (miễn 1 triệu SAR nhà đầu tiên) và thuế VAT 15% tại Ả Rập Xê Út.
- `th`: คำนวณภาษีอสังหาฯ RETT 5% (ลดหย่อนบ้านหลังแรก 1 ล้านริยัล) และ VAT 15% ของซาอุดีอาระเบียแบบออฟไลน์

## GitHub 發布紀錄

- `v001`（2026-12-28）：https://github.com/peterkuo/sa-rett-vat ｜ https://peterkuo.github.io/sa-rett-vat/
- `v002`（2027-01-01，`76f78b9`）：新增 `?` 彈窗內 `#helpShareApp` 並封存 `history/v001.html`。
- `v003`（2027-01-01）：A 軌 `calculator-kit` v1.1.0 同位取代、修復 `SA-RETT-VAT-P3-001` 負價提示與 `#helpShareApp` 移除 `window.prompt()`、封存 `history/v002.html` 並投遞 `directory-queue`。
