'use strict';

// Single-engine adapter backed directly by calculator-kit (calc-kit.js + calc-descriptor.js).
// Source of truth for all statutory parameters & formulas: tools/calculator-kit/descriptor.json.
// All monetary amounts are computed in exact BigInt integer halalas (1 SAR = 100 halalas).

const _ck = typeof module !== 'undefined' && module.exports
  ? require('./calc-kit.js')
  : globalThis.CalculatorKit;
const _desc = typeof module !== 'undefined' && module.exports
  ? require('./calc-descriptor.js')
  : globalThis.CalculatorDescriptor;

if (!_ck || !_desc) {
  throw new Error('sa-rett-vat: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
}

const _engine = _ck.createCalculatorEngine(_desc);
const _primaryRuleSet = _desc.ruleSets[0];
const _params = _desc.params[_primaryRuleSet.paramsRef];

const LAW_META = Object.freeze({
  ruleSetId: _primaryRuleSet.id,
  region: _desc.LAW_META.region,
  taxYear: _desc.LAW_META.taxYear,
  effectiveFrom: _desc.LAW_META.effectiveFrom,
  effectiveTo: _desc.LAW_META.effectiveTo,
  reviewDue: _desc.LAW_META.reviewDue,
  authority: _desc.LAW_META.authority,
  officialUrl: _desc.LAW_META.officialUrl,
  timeZone: _desc.LAW_META.timeZone
});

const HALALAS_PER_SAR = 100;
const MAX_HALALAS = Number(_params.maxHalalas);
const MAX_SAR = MAX_HALALAS / HALALAS_PER_SAR;
const FIRST_HOME_EXEMPT_HALALAS = Number(_params.firstHomeCapHalalas);
const FIRST_HOME_EXEMPT_SAR = FIRST_HOME_EXEMPT_HALALAS / HALALAS_PER_SAR;
const RETT_RATE_PCT = Number(_params.rettRatePct);
const VAT_RATES = Object.freeze(Object.keys(_params.vatRates).map(Number).sort((a, b) => b - a));
const VAT_THRESHOLD_HALALAS = Number(_params.vatThresholdHalalas);
const DEFAULT_EVAL_DATE = LAW_META.effectiveFrom;

function parseIsoDateUtc(isoDate) {
  const parsed = _ck.parseStrictIsoDate(String(isoDate || '').trim());
  if (parsed.status !== 'ok') return NaN;
  return Date.UTC(parsed.value.year, parsed.value.month - 1, parsed.value.day);
}

function isLawReviewDue(now = new Date()) {
  const d = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(d.getTime())) return false;
  return _ck.checkLawReviewDue({ ...LAW_META, timeZone: 'UTC' }, d).due;
}

function clampHalalas(val, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(MAX_HALALAS, Math.max(0, Math.round(n)));
}

function halalasToDecimalStr(halalas) {
  const h = BigInt(clampHalalas(halalas, 0));
  const whole = h / 100n;
  const frac = (h % 100n).toString().padStart(2, '0');
  return whole.toString() + '.' + frac;
}

function normalizeNumericText(rawInput) {
  return String(rawInput)
    .replace(/[\u0660-\u0669]/g, ch => String(ch.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, ch => String(ch.charCodeAt(0) - 0x06F0))
    .replace(/[\uFF10-\uFF19]/g, ch => String(ch.charCodeAt(0) - 0xFF10))
    .replace(/[\u2212\uFF0D]/g, '-')
    .replace(/[,\s\u066C\u00A0\u202F]/g, '')
    .replace(/\u066B/g, '.');
}

function parseSarInput(sarInput, fallbackHalalas = 0) {
  if (sarInput === '' || sarInput === null || sarInput === undefined) {
    return { halalas: 0, adjusted: null };
  }
  const cleaned = normalizeNumericText(sarInput);
  if (!cleaned) return { halalas: 0, adjusted: null };

  const num = Number(cleaned);
  if (!Number.isFinite(num)) {
    return { halalas: fallbackHalalas, adjusted: 'invalid' };
  }
  if (num < 0) {
    return { halalas: 0, adjusted: 'negative' };
  }

  const strict = _ck.parseStrictInputNumber(cleaned, {
    digits: 2,
    decimal: '.',
    group: ',',
    allowGrouping: false,
    signed: false,
    min: 0n,
    max: BigInt(MAX_HALALAS)
  });
  if (strict.status === 'ok') {
    return { halalas: Number(strict.value), adjusted: null };
  }
  if (strict.reason === 'above-max' || num > MAX_SAR) {
    return { halalas: MAX_HALALAS, adjusted: 'max' };
  }
  const rounded = Math.round(num * HALALAS_PER_SAR);
  if (rounded > MAX_HALALAS) {
    return { halalas: MAX_HALALAS, adjusted: 'max' };
  }
  return { halalas: clampHalalas(rounded, fallbackHalalas), adjusted: null };
}

function sarToHalalas(sarInput, fallbackHalalas = 0) {
  return parseSarInput(sarInput, fallbackHalalas).halalas;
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

function evalEngine(inputs) {
  const res = _engine.evaluate(inputs, { evaluationDate: DEFAULT_EVAL_DATE });
  if (!res || !res.actionsAllowed || !res.snapshot) {
    throw new Error(`sa-rett-vat engine evaluation failed: ${res?.reason || 'unknown'}`);
  }
  return res.snapshot.outputs;
}

function calculateRett(amountHalalas, dir = 'excl', firstHomeExempt = false) {
  const input = clampHalalas(amountHalalas, 0);
  const direction = dir === 'incl' ? 'incl' : 'excl';
  const isFirstHome = Boolean(firstHomeExempt);

  const out = evalEngine({
    mode: 'rett',
    amount: halalasToDecimalStr(input),
    direction,
    firstHome: isFirstHome,
    vatRate: '15'
  });

  const propertyPrice = Number(out.propertyPrice);
  const exemptPortion = Number(out.exemptPortion);
  const taxableBase = Number(out.taxableBase);
  const stateBorneRett = Number(out.stateBorneRett);
  const rett = Number(out.rett);
  const total = Number(out.rettTotal);
  const standardRettAtPrice = Number(out.standardRettAtPrice);
  const exemptRettAtPrice = Number(out.exemptRettAtPrice);
  const firstHomeSavings = Number(out.firstHomeSavings);
  const effectiveRatePct = propertyPrice > 0 ? (rett / propertyPrice) * 100 : 0;

  return {
    direction,
    firstHomeExempt: isFirstHome,
    ratePct: RETT_RATE_PCT,
    propertyPrice,
    exemptPortion,
    taxableBase,
    stateBorneRett,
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

  const out = evalEngine({
    mode: 'vat',
    amount: halalasToDecimalStr(input),
    direction,
    firstHome: false,
    vatRate: String(ratePct)
  });

  const preTax = Number(out.vatPreTax);
  const vat = Number(out.vatTax);
  const total = Number(out.vatTotal);
  const exceedsVatThreshold = Boolean(out.exceedsVatThreshold);
  const vatSharePct = total > 0 ? (vat / total) * 100 : 0;

  return {
    direction,
    ratePct,
    preTax,
    vat,
    total,
    exceedsVatThreshold,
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
    VAT_THRESHOLD_HALALAS,
    parseIsoDateUtc,
    isLawReviewDue,
    clampHalalas,
    normalizeNumericText,
    parseSarInput,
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
