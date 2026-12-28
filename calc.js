'use strict';

// Saudi Arabia ZATCA Real Estate Transaction Tax (RETT 5%, with Saudi citizen First Home
// SAR 1,000,000 exemption) & Standard VAT (15% / 0%) inclusive/exclusive calculator.
// All monetary amounts are computed in integer halalas (1 SAR = 100 halalas) for zero rounding drift.

const LAW_META = Object.freeze({
  region: 'SA',
  taxYear: '2025-2026',
  effectiveFrom: '2025-04-09',
  reviewDue: '2027-01-01',
  authority: 'ZATCA (Zakat, Tax and Customs Authority)',
  officialUrl: 'https://zatca.gov.sa'
});

const HALALAS_PER_SAR = 100;
const MAX_SAR = 1_000_000_000;
const MAX_HALALAS = MAX_SAR * HALALAS_PER_SAR;
const FIRST_HOME_EXEMPT_SAR = 1_000_000;
const FIRST_HOME_EXEMPT_HALALAS = FIRST_HOME_EXEMPT_SAR * HALALAS_PER_SAR;
const RETT_RATE_PCT = 5;
const VAT_RATES = Object.freeze([15, 0]);

function parseIsoDateUtc(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  return Date.UTC(year, month, day);
}

function isLawReviewDue(now = new Date()) {
  const dueMs = parseIsoDateUtc(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  const todayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayMs > dueMs;
}

function clampHalalas(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_HALALAS, Math.max(0, Math.round(n)));
}

function sarToHalalas(sarInput, fallbackHalalas = 0) {
  if (sarInput === '' || sarInput === null || sarInput === undefined) return 0;
  const cleaned = String(sarInput)
    .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
    .replace(/[,\s\u066C]/g, '')
    .replace(/\u066B/g, '.');
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return fallbackHalalas;
  return clampHalalas(Math.round(n * HALALAS_PER_SAR), fallbackHalalas);
}

function halalasToSarNumber(halalas) {
  return clampHalalas(halalas, 0) / HALALAS_PER_SAR;
}

function formatSar(halalas, options = {}) {
  const h = clampHalalas(halalas, 0);
  const sar = h / HALALAS_PER_SAR;
  const minFrac = options.decimals ?? (h % 100 === 0 && options.trimZeroDecimals ? 0 : 2);
  const formatted = sar.toLocaleString('en-US', {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: 2
  });
  return options.withUnit === false ? formatted : `${formatted} SAR`;
}

function calculateRett(amountHalalas, dir = 'excl', firstHomeExempt = false) {
  const input = clampHalalas(amountHalalas, 0);
  const direction = dir === 'incl' ? 'incl' : 'excl';
  const isFirstHome = Boolean(firstHomeExempt);

  let propertyPrice = 0;
  let exemptPortion = 0;
  let taxableBase = 0;
  let rett = 0;
  let total = 0;

  if (direction === 'excl') {
    propertyPrice = input;
    exemptPortion = isFirstHome ? Math.min(propertyPrice, FIRST_HOME_EXEMPT_HALALAS) : 0;
    taxableBase = propertyPrice - exemptPortion;
    rett = Math.round((taxableBase * RETT_RATE_PCT) / 100);
    total = propertyPrice + rett;
  } else {
    total = input;
    if (!isFirstHome) {
      propertyPrice = Math.round(total / (1 + RETT_RATE_PCT / 100));
      rett = total - propertyPrice;
      exemptPortion = 0;
      taxableBase = propertyPrice;
    } else if (total <= FIRST_HOME_EXEMPT_HALALAS) {
      propertyPrice = total;
      rett = 0;
      exemptPortion = propertyPrice;
      taxableBase = 0;
    } else {
      const excessTotal = total - FIRST_HOME_EXEMPT_HALALAS;
      taxableBase = Math.round(excessTotal / (1 + RETT_RATE_PCT / 100));
      propertyPrice = FIRST_HOME_EXEMPT_HALALAS + taxableBase;
      rett = total - propertyPrice;
      exemptPortion = FIRST_HOME_EXEMPT_HALALAS;
    }
  }

  const standardRettAtPrice = Math.round((propertyPrice * RETT_RATE_PCT) / 100);
  const exemptRettAtPrice = Math.round(
    (Math.max(0, propertyPrice - FIRST_HOME_EXEMPT_HALALAS) * RETT_RATE_PCT) / 100
  );
  const firstHomeSavings = Math.max(0, standardRettAtPrice - exemptRettAtPrice);
  const effectiveRatePct = propertyPrice > 0 ? (rett / propertyPrice) * 100 : 0;

  return {
    direction,
    firstHomeExempt: isFirstHome,
    ratePct: RETT_RATE_PCT,
    propertyPrice,
    exemptPortion,
    taxableBase,
    rett,
    total,
    effectiveRatePct,
    standardRettAtPrice,
    exemptRettAtPrice,
    firstHomeSavings
  };
}

function calculateVat(amountHalalas, rateInput = 15, dir = 'excl') {
  const input = clampHalalas(amountHalalas, 0);
  const ratePct = Number(rateInput) === 0 ? 0 : 15;
  const direction = dir === 'incl' ? 'incl' : 'excl';

  let preTax = 0;
  let vat = 0;
  let total = 0;

  if (direction === 'excl') {
    preTax = input;
    vat = Math.round((preTax * ratePct) / 100);
    total = preTax + vat;
  } else {
    total = input;
    preTax = ratePct === 0 ? total : Math.round(total / (1 + ratePct / 100));
    vat = total - preTax;
  }

  const vatSharePct = total > 0 ? (vat / total) * 100 : 0;

  return {
    direction,
    ratePct,
    preTax,
    vat,
    total,
    vatSharePct
  };
}

function normalizeState(input = {}) {
  const mode = input.mode === 'vat' ? 'vat' : 'rett';
  const rettAmount = clampHalalas(input.rettAmount ?? 150_000_000, 150_000_000);
  const vatAmount = clampHalalas(input.vatAmount ?? 1_000_000, 1_000_000);
  const rettDir = input.rettDir === 'incl' ? 'incl' : 'excl';
  const vatDir = input.vatDir === 'incl' ? 'incl' : 'excl';
  const firstHome = Boolean(input.firstHome);
  const vatRate = Number(input.vatRate) === 0 ? 0 : 15;
  return { mode, rettAmount, vatAmount, rettDir, vatDir, firstHome, vatRate };
}

function encodeShareHash(state) {
  const s = normalizeState(state);
  const params = new URLSearchParams();
  params.set('m', s.mode);
  params.set('a', String(s.mode === 'rett' ? s.rettAmount : s.vatAmount));
  params.set('d', s.mode === 'rett' ? s.rettDir : s.vatDir);
  if (s.mode === 'rett') params.set('fh', s.firstHome ? '1' : '0');
  else params.set('r', String(s.vatRate));
  return '#' + params.toString();
}

function decodeShareHash(hashStr) {
  if (!hashStr || typeof hashStr !== 'string') return null;
  const raw = hashStr.startsWith('#') ? hashStr.slice(1) : hashStr;
  if (!raw || !raw.includes('=')) return null;
  const params = new URLSearchParams(raw);
  const m = params.get('m');
  if (m !== 'rett' && m !== 'vat') return null;
  const a = clampHalalas(Number(params.get('a')), m === 'rett' ? 150_000_000 : 1_000_000);
  const d = params.get('d') === 'incl' ? 'incl' : 'excl';
  if (m === 'rett') {
    return {
      mode: 'rett',
      rettAmount: a,
      rettDir: d,
      firstHome: params.get('fh') === '1'
    };
  }
  return {
    mode: 'vat',
    vatAmount: a,
    vatDir: d,
    vatRate: params.get('r') === '0' ? 0 : 15
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    HALALAS_PER_SAR,
    MAX_SAR,
    MAX_HALALAS,
    FIRST_HOME_EXEMPT_SAR,
    FIRST_HOME_EXEMPT_HALALAS,
    RETT_RATE_PCT,
    VAT_RATES,
    parseIsoDateUtc,
    isLawReviewDue,
    clampHalalas,
    sarToHalalas,
    halalasToSarNumber,
    formatSar,
    calculateRett,
    calculateVat,
    normalizeState,
    encodeShareHash,
    decodeShareHash
  };
}
