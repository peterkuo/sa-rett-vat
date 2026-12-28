# sa-rett-vat 專案規則

此為獨立的 GitHub Pages Web App。先讀相鄰的 `../webapp-kit/NEW-APP-PLAYBOOK.md`、`../webapp-kit/AGENTS.md`、`../webapp-kit/languages.md`、`../webapp-kit/docs/KNOWLEDGE-CALC-FINANCE.md`，無法存取時讀 [完整規則快照](docs/WEBAPP-RULES.md)。用繁體中文溝通。

## 本專案分類與規範摘要

- **地區分類**：**(A) 類硬法規地區限定 App**，ISO 3166-1 alpha-2 `data-region="SA"`（Saudi Arabia / ZATCA）。
- **版本狀態**：`v001 · Beta`（`version.js` 為 `v001`，頁首低調純文字 `v001 · Beta by TaiOne`）。
- **語言範圍**：Beta 期依 `R127` 採雙語 `[ar, en]`（首選不支援回退 `en`），`#language` 收折於「？」彈窗頂端以維持手機頂列單行 `≤ 56px`；含 `ar` 同步切換 `dir="rtl"`。摘除 `Beta` 轉正式版前須補齊全 18 語系 UI 與假人驗貨。
- **法規常數與免責（`R130`）**：`calc.js` 導出 `LAW_META`（`region: 'SA'`, `taxYear: '2025-2026'`, `effectiveFrom: '2025-04-09'`, `reviewDue: '2027-01-01'`, `authority: 'ZATCA...'`, `officialUrl: 'https://zatca.gov.sa'`），以 `Date.UTC()` 比對 `reviewDue`；結果區旁與「？」內皆備齊免責三要素。
- **計算精度**：一律採整數 halala（1 SAR = 100 halalas）運算，確保正反抽稅零尾差守恆；支援阿拉伯印度數字（`٠-٩`）輸入。
- **安全與發布**：零外部執行期依賴、零上傳（A4 參考欄位不進分享網址 `#hash` 或跨裝置傳送）；每次修改後跑 `node tools/prepare-preview.mjs`、`node --test tools/verify.mjs`、`node ../webapp-kit/tools/stability-lint.mjs . --strict`、`node ../webapp-kit/tools/stability-smoke.mjs .`。
