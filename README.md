# Saudi RETT 5% & VAT 15% (`sa-rett-vat`)

An offline-first, zero-dependency Saudi Arabia (ZATCA) Real Estate Transaction Tax (RETT 5%) & Value Added Tax (VAT 15% / 0%) calculator for desktop and mobile.

## Features

- **RETT 5% (Real Estate Transaction Tax)**:
  - Forward (`Property Price → Total Payable`) and reverse (`Total Budget → Max Property Price`) calculation.
  - Toggleable **Saudi Citizen First Home Exemption** (0% RETT on the first **SAR 1,000,000**; 5% on the excess), with instant savings comparison.
- **VAT 15% & 0% (ZATCA Standard Invoice)**:
  - Inclusive and exclusive calculation (`15%` standard / `0%` zero-rated).
- **Zero-Drift Integer Math**: All amounts compute in integer halalas (`1 SAR = 100 halalas`), supporting comma-separated and Arabic-Indic numerals (`٠-٩`).
- **Bilingual (`ar` / `en`) with RTL Support**: Automatic `dir="rtl"` layout for Arabic and LTR isolation for SAR amounts and percentages.
- **Printable A4 Summary & Privacy-First Share**: Clean `@media print` A4 summary sheet with optional local-only seller/buyer/deed reference fields; `#share` links encode calculation parameters only in URL hash.
- **100% Local & Offline**: Works offline via Service Worker and single-file `offline.html` download (`Ctrl+S` / `⌘S`).

## Verification

```powershell
node tools/icons.mjs
node tools/prepare-preview.mjs
node --test tools/verify.mjs
node ../webapp-kit/tools/stability-lint.mjs . --strict
node ../webapp-kit/tools/stability-smoke.mjs .
```

## License

MIT License — see [LICENSE](LICENSE). Listed in [TaiOne Web Apps](https://peterkuo.github.io/webApps/).
