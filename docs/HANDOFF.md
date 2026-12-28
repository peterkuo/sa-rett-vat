# sa-rett-vat 接手紀錄

## 專案狀態總覽

- **專案名稱**：Saudi RETT 5% & VAT 15%（`sa-rett-vat`）
- **地區分類**：**(A) 類硬法規地區限定**，`data-region="SA"`（Saudi Arabia / ZATCA）
- **目前版本**：`v001 · Beta`（`version.js` = `v001`）
- **發布狀態**：已完成本機開發、硬防線驗證與評審團 2.1 驗收並乾淨本機提交；**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 directory-queue**。
- **獨立唯讀評審團 2.1 分數**：**93 / 100**（零 P0、零 P1；已額外修繕評審團建議之 3 項 P2：Arabic RTL 主數字與明細／A4 列印對齊、RTL 百分比 `%` Bidi 隔離、`Details & A4` 分頁標籤與 `<summary>` 44px 熱區，並完成雙端複驗）。

## 法規常數與自動化驗證結果

- **`LAW_META`**（`calc.js`）：
  - `region`: `'SA'`
  - `taxYear`: `'2025-2026'`
  - `effectiveFrom`: `'2025-04-09'`
  - `reviewDue`: `'2027-01-01'`
  - `authority`: `'ZATCA (Zakat, Tax and Customs Authority)'`
  - `officialUrl`: `'https://zatca.gov.sa'`
- **自動化檢查（最終版全綠）**：
  - `node tools/prepare-preview.mjs` → `Preview v001`
  - `node --test tools/verify.mjs` → **20/20 通過**（含 `LAW_META`、`Date.UTC` 跨年度邏輯、整數 halala 零尾差正反抽稅、阿拉伯印度數字解析、雙語 `[ar, en]`、`offline.html` 白名單、18 語 `directory-names.json`、SW 一致性）
  - `node ../webapp-kit/tools/stability-lint.mjs sa-rett-vat --strict` → **0 error(s), 0 warn(s)**
  - `node ../webapp-kit/tools/stability-smoke.mjs sa-rett-vat` → **8/8 gates PASS**
- **雙端實機無頭 Edge 截圖實測**：
  - 桌機 `1280×800`（EN）：頂列 `44px`，`shRatio = 1.00`，雙欄一屏收盡，0 水平溢位
  - 手機 `390×844`（EN）：頂列 `44px`（≤ 56px），`shRatio = 1.22`，0 水平溢位
  - 手機 `390×844`（AR `?lang=ar`）：`dir="rtl"`，頂列 `44px` 單行不截斷，`shRatio = 1.23`，數字與 `%` 可讀且右對齊，0 水平溢位
- **待測／未驗項目**：iOS Safari / Android Chrome 實機安裝、正式 GitHub Pages 線上驗證（待 GH 發布員建倉推送後補驗）、摘 `Beta` 轉正式版前之 18 語系 UI 補齊與 `PERSONA-QA` 黑盒驗貨。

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

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-28T03:03:13.893Z
- **GitHub 儲存庫**：https://github.com/peterkuo/sa-rett-vat（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/sa-rett-vat/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs sa-rett-vat --sync --queue` 投遞至 `webApps` 待合批收錄。
