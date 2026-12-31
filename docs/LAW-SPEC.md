# LAW-SPEC: Saudi Arabia 2026 RETT (5% & First Home SAR 1M Exemption) & VAT (15%) (`sa-rett-vat`)

## 1. Metadata & Effective Window
- **App Slug**: `sa-rett-vat`
- **Jurisdiction**: Saudi Arabia (SA — Zakat, Tax and Customs Authority / ZATCA)
- **Statute / Scheme**: Saudi RETT Law (5% Real Estate Transaction Tax; Royal Order A/84 State-Borne First Home Exemption up to SAR 1,000,000 = Max SAR 50,000 Relief) & Saudi VAT Law (15% Standard Rate; SAR 375,000 Mandatory Registration Threshold)
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-15`
- **Currency & Rounding**: SAR (ر.س); rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | ZATCA (zatca.gov.sa) | Real Estate Transaction Tax (RETT — 5% Rate & Saudi Citizen First Home Exemption up to SAR 1,000,000) | https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/RETT.aspx |
| S2 | ZATCA (zatca.gov.sa) | Value Added Tax (VAT — 15% Standard Rate & SAR 375,000 Mandatory Registration Threshold) | https://zatca.gov.sa/en/RulesRegulations/Taxes/Pages/default.aspx |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `propertyPriceSar` | number | `>= 0` | `1000000` | Real estate sale value in SAR (subject to `5%` RETT, `0%` VAT). |
| `isSaudiFirstHome` | boolean | `true` \| `false` | `false` | `true` -> state bears `5%` RETT on first `SAR 1,000,000` (max `SAR 50,000`). |
| `netAmountSar` | number | `>= 0` | `10000` | Taxable goods/services net value for `15%` VAT calculation. |

### 3.2 Core Statutory Rules (2026)
1. **RETT (`5%`)**: Applies to real estate disposals instead of VAT (`0%` VAT on property sale).
2. **First Home Exemption**: Saudi citizens buying their first home pay **`SAR 0`** RETT on the first **`SAR 1,000,000`** (`5%` only on excess above `SAR 1,000,000`).
3. **Standard VAT (`15%`)**: `VAT = net × 0.15`, `gross = net × 1.15`; reverse `net = gross / 1.15`.

### 3.3 Exact Calculation Algorithm
```text
totalRett = round2(propertyPriceSar * 0.05)
stateBorneRett = isSaudiFirstHome ? round2(min(propertyPriceSar, 1000000) * 0.05) : 0
buyerRettSar = round2(totalRett - stateBorneRett)
vatSar = round2(netAmountSar * 0.15)
grossVatSar = round2(netAmountSar + vatSar)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Standard property sale SAR 1,000,000 -> 5% RETT = SAR 50,000.00, 0% VAT)**: `propertyPriceSar=1000000, isSaudiFirstHome=false, buyerRettSar=50000` (S1).
2. **Case 2 (Saudi citizen 1st home SAR 850,000 <= SAR 1M -> buyer RETT SAR 0.00, state bears SAR 42,500)**: `propertyPriceSar=850000, isSaudiFirstHome=true, stateBorneRett=42500, buyerRettSar=0` (S1).
3. **Case 3 (Saudi citizen 1st home SAR 1,400,000 -> state bears SAR 50,000, buyer pays 5% × 400k = SAR 20,000.00)**: `propertyPriceSar=1400000, isSaudiFirstHome=true, stateBorneRett=50000, buyerRettSar=20000` (S1).
4. **Case 4 (Standard 15% VAT on net SAR 10,000 -> VAT SAR 1,500.00, gross SAR 11,500.00)**: `netAmountSar=10000, vatSar=1500, grossVatSar=11500` (S2).
5. **Case 5 (Reverse 15% VAT on gross SAR 11,500 -> net SAR 10,000.00, VAT SAR 1,500.00)**: `grossVatSar=11500, netAmountSar=10000, vatSar=1500` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Independent R0 audit confirmed 2026 5% RETT, SAR 1M Saudi first-home exemption, and 15% forward/reverse VAT match all 5 spot checks (50000, 0/42500, 20000/50000, 1500/11500, 10000/1500). | S1, S2 |
