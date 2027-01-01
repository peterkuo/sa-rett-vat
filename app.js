'use strict';

const el = id => document.getElementById(id);
const LANG_KEY = 'sa-rett-vat.language';
const STATE_KEY = 'sa-rett-vat.state';

const RETT_PRESETS = [
  { halalas: 50_000_000, label: '500K' },
  { halalas: 100_000_000, label: '1M' },
  { halalas: 150_000_000, label: '1.5M' },
  { halalas: 250_000_000, label: '2.5M' },
  { halalas: 500_000_000, label: '5M' }
];

const VAT_PRESETS = [
  { halalas: 50_000, label: '500' },
  { halalas: 100_000, label: '1K' },
  { halalas: 500_000, label: '5K' },
  { halalas: 1_000_000, label: '10K' },
  { halalas: 5_000_000, label: '50K' }
];

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let toastTimer = 0;
let undoHandler = null;
let activeSubtab = 'inputs';
let adjustHintKind = null;

function updateAdjustHint(kind = adjustHintKind) {
  adjustHintKind = kind || null;
  const hint = el('adjustHint');
  if (!hint) return;
  if (!adjustHintKind) {
    hint.hidden = true;
    hint.textContent = '';
    return;
  }
  const t = messages[currentLang()];
  const key = adjustHintKind === 'negative'
    ? 'adjustNegativeHint'
    : (adjustHintKind === 'max' ? 'adjustMaxHint' : 'adjustInvalidHint');
  hint.textContent = t[key] || '';
  hint.hidden = false;
}

function showToast(message, undoFn = null, durationMs = 2600) {
  if (!toast || !toastText) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  undoHandler = typeof undoFn === 'function' ? undoFn : null;
  if (undoBtn) undoBtn.hidden = !undoHandler;
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, undoHandler ? 4200 : durationMs);
}

function hideToast() {
  clearTimeout(toastTimer);
  undoHandler = null;
  if (undoBtn) undoBtn.hidden = true;
  if (!toast) return;
  toast.classList.remove('show');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
}

if (undoBtn) {
  undoBtn.onclick = () => {
    const fn = undoHandler;
    hideToast();
    if (fn) fn();
  };
}

let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(LANG_KEY)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function currentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function fmtIso(val) {
  return '\u2066' + String(val) + '\u2069';
}

function fmtMsg(template, vars = {}) {
  let out = String(template || '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

function loadInitialState() {
  let saved = {};
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (raw) saved = JSON.parse(raw);
  } catch {}
  const fromHash = decodeShareHash(location.hash);
  return normalizeState({ ...saved, ...(fromHash || {}) });
}

let state = loadInitialState();

function persistState() {
  try {
    localStorage.setItem(STATE_KEY, JSON.stringify(state));
  } catch {}
}

function activeAmount() {
  return state.mode === 'rett' ? state.rettAmount : state.vatAmount;
}

function setActiveAmount(halalas) {
  const clamped = clampHalalas(halalas, 0);
  if (state.mode === 'rett') state.rettAmount = clamped;
  else state.vatAmount = clamped;
}

function formatInputFromHalalas(halalas) {
  return formatSar(halalas, { withUnit: false, trimZeroDecimals: true });
}

function syncInputBox() {
  const input = el('amountInput');
  if (!input) return;
  input.value = formatInputFromHalalas(activeAmount());
}

function renderPresets() {
  const presets = state.mode === 'rett' ? RETT_PRESETS : VAT_PRESETS;
  const current = activeAmount();
  const buttons = document.querySelectorAll('#presetRow .preset-btn');
  buttons.forEach((btn, idx) => {
    const item = presets[idx];
    if (!item) return;
    btn.textContent = item.label;
    btn.dataset.halalas = String(item.halalas);
    btn.classList.toggle('is-current', current === item.halalas);
  });
}

function renderPrintRows(rows, totalIdx) {
  const tbody = el('printRows');
  if (!tbody) return;
  tbody.replaceChildren();
  rows.forEach(([label, amountStr], idx) => {
    const tr = document.createElement('tr');
    if (idx === totalIdx) tr.className = 'is-total';
    const tdLabel = document.createElement('td');
    tdLabel.textContent = label;
    const tdVal = document.createElement('td');
    tdVal.setAttribute('dir', 'ltr');
    tdVal.textContent = amountStr;
    tr.append(tdLabel, tdVal);
    tbody.append(tr);
  });

  const partiesBox = el('printParties');
  if (partiesBox) {
    const t = messages[currentLang()];
    const fields = [
      [t.docSellerLabel, el('docSeller')?.value?.trim()],
      [t.docBuyerLabel, el('docBuyer')?.value?.trim()],
      [t.docRefLabel, el('docRef')?.value?.trim()],
      [t.docVatNoLabel, el('docVatNo')?.value?.trim()]
    ].filter(([, val]) => Boolean(val));
    partiesBox.replaceChildren();
    partiesBox.hidden = fields.length === 0;
    for (const [k, v] of fields) {
      const item = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = k + ': ';
      const span = document.createElement('span');
      span.textContent = v;
      item.append(strong, span);
      partiesBox.append(item);
    }
  }

  const dateEl = el('printDate');
  if (dateEl) dateEl.textContent = new Date().toISOString().slice(0, 10);
  const basisEl = el('printBasis');
  if (basisEl) basisEl.textContent = `${LAW_META.authority} · ${LAW_META.taxYear}`;
}

function render() {
  const t = messages[currentLang()];
  const isRett = state.mode === 'rett';

  el('modeRett').setAttribute('aria-selected', String(isRett));
  el('modeVat').setAttribute('aria-selected', String(!isRett));
  el('rettGroup').hidden = !isRett;
  el('vatGroup').hidden = isRett;

  // Annual review banner (R130)
  const reviewBanner = el('reviewBanner');
  const reviewText = el('reviewBannerText');
  const duePassed = isLawReviewDue();
  if (reviewBanner && reviewText) {
    reviewBanner.hidden = !duePassed;
    if (duePassed) {
      reviewText.textContent = fmtMsg(t.reviewWarning, { due: LAW_META.reviewDue });
    }
  }

  // Stepper & direction labels
  const downBtn = el('amountDown');
  const upBtn = el('amountUp');
  if (isRett) {
    downBtn.textContent = '−50K';
    downBtn.setAttribute('aria-label', '-50,000 SAR');
    upBtn.textContent = '+50K';
    upBtn.setAttribute('aria-label', '+50,000 SAR');
    el('amountLabel').textContent = state.rettDir === 'incl' ? t.amountLabelRettIncl : t.amountLabelRettExcl;
    el('dirBtnExcl').textContent = t.dirRettExcl;
    el('dirBtnIncl').textContent = t.dirRettIncl;
    el('dirBtnExcl').setAttribute('aria-pressed', String(state.rettDir === 'excl'));
    el('dirBtnIncl').setAttribute('aria-pressed', String(state.rettDir === 'incl'));
    el('firstHomeToggle').setAttribute('aria-pressed', String(state.firstHome));
    el('ruleBriefText').textContent = t.rulesRettNote;
  } else {
    downBtn.textContent = '−100';
    downBtn.setAttribute('aria-label', '-100 SAR');
    upBtn.textContent = '+100';
    upBtn.setAttribute('aria-label', '+100 SAR');
    el('amountLabel').textContent = state.vatDir === 'incl' ? t.amountLabelVatIncl : t.amountLabelVatExcl;
    el('dirBtnExcl').textContent = t.dirVatExcl;
    el('dirBtnIncl').textContent = t.dirVatIncl;
    el('dirBtnExcl').setAttribute('aria-pressed', String(state.vatDir === 'excl'));
    el('dirBtnIncl').setAttribute('aria-pressed', String(state.vatDir === 'incl'));
    el('vatRate15').setAttribute('aria-pressed', String(state.vatRate === 15));
    el('vatRate0').setAttribute('aria-pressed', String(state.vatRate === 0));
    el('ruleBriefText').textContent = t.rulesVatNote;
  }

  renderPresets();

  const statusPill = el('statusPill');
  const compareHint = el('compareHint');
  const barBase = el('barBase');
  const barExempt = el('barExempt');
  const barTax = el('barTax');

  if (isRett) {
    const res = calculateRett(state.rettAmount, state.rettDir, state.firstHome);
    el('heroLabel').textContent = res.direction === 'incl' ? t.heroRettIncl : t.heroRettExcl;
    statusPill.textContent = res.firstHomeExempt ? t.pillRettFirstHome : t.pillRettStd;
    statusPill.classList.toggle('is-exempt', res.firstHomeExempt);
    el('heroOutput').textContent = formatSar(res.direction === 'incl' ? res.propertyPrice : res.total);
    el('heroSub').textContent = fmtMsg(t.heroSubRett, {
      rett: fmtIso(formatSar(res.rett)),
      eff: fmtIso(res.effectiveRatePct.toFixed(2) + '%')
    });

    el('bdLabel1').textContent = t.bdPrice;
    el('bdVal1').textContent = formatSar(res.propertyPrice);
    el('bdLabel2').textContent = res.firstHomeExempt ? t.bdExempt : t.bdTaxable;
    el('bdVal2').textContent = formatSar(res.firstHomeExempt ? res.exemptPortion : res.taxableBase);
    el('bdLabel3').textContent = t.bdRett;
    el('bdVal3').textContent = formatSar(res.rett);
    el('bdLabel4').textContent = t.bdTotalPayable;
    el('bdVal4').textContent = formatSar(res.total);

    if (res.total > 0) {
      const exemptW = (res.exemptPortion / res.total) * 100;
      const taxW = (res.rett / res.total) * 100;
      const baseW = Math.max(0, 100 - exemptW - taxW);
      barBase.style.width = baseW.toFixed(2) + '%';
      barExempt.style.width = exemptW.toFixed(2) + '%';
      barTax.style.width = taxW.toFixed(2) + '%';
    } else {
      barBase.style.width = '100%';
      barExempt.style.width = '0%';
      barTax.style.width = '0%';
    }

    if (res.propertyPrice <= FIRST_HOME_EXEMPT_HALALAS && res.propertyPrice > 0) {
      compareHint.textContent = t.compareExemptZero;
    } else if (res.firstHomeExempt) {
      compareHint.textContent = fmtMsg(t.compareExemptOn, {
        savings: fmtIso(formatSar(res.firstHomeSavings)),
        std: fmtIso(formatSar(res.standardRettAtPrice))
      });
    } else {
      compareHint.textContent = fmtMsg(t.compareExemptOff, {
        savings: fmtIso(formatSar(res.firstHomeSavings)),
        std: fmtIso(formatSar(res.standardRettAtPrice)),
        exempt: fmtIso(formatSar(res.exemptRettAtPrice))
      });
    }

    renderPrintRows([
      [t.bdPrice, formatSar(res.propertyPrice)],
      [t.bdExempt, formatSar(res.exemptPortion)],
      [t.bdTaxable, formatSar(res.taxableBase)],
      [t.bdRett, formatSar(res.rett)],
      [t.bdTotalPayable, formatSar(res.total)]
    ], 4);
  } else {
    const res = calculateVat(state.vatAmount, state.vatRate, state.vatDir);
    el('heroLabel').textContent = res.direction === 'incl' ? t.heroVatIncl : t.heroVatExcl;
    statusPill.textContent = res.ratePct === 0 ? t.pillVat0 : t.pillVat15;
    statusPill.classList.remove('is-exempt');
    el('heroOutput').textContent = formatSar(res.direction === 'incl' ? res.preTax : res.total);
    el('heroSub').textContent = fmtMsg(t.heroSubVat, {
      rate: fmtIso(res.ratePct + '%'),
      vat: fmtIso(formatSar(res.vat)),
      share: fmtIso(res.vatSharePct.toFixed(2) + '%')
    });

    el('bdLabel1').textContent = t.bdPreTax;
    el('bdVal1').textContent = formatSar(res.preTax);
    el('bdLabel2').textContent = fmtMsg(t.bdVat, { rate: fmtIso(res.ratePct + '%') });
    el('bdVal2').textContent = formatSar(res.vat);
    el('bdLabel3').textContent = t.bdTotal;
    el('bdVal3').textContent = formatSar(res.total);
    el('bdLabel4').textContent = t.bdTaxShare;
    el('bdVal4').textContent = res.vatSharePct.toFixed(2) + '%';

    if (res.total > 0) {
      const taxW = (res.vat / res.total) * 100;
      const baseW = Math.max(0, 100 - taxW);
      barBase.style.width = baseW.toFixed(2) + '%';
      barExempt.style.width = '0%';
      barTax.style.width = taxW.toFixed(2) + '%';
    } else {
      barBase.style.width = '100%';
      barExempt.style.width = '0%';
      barTax.style.width = '0%';
    }

    compareHint.textContent = t.compareVatNote;

    renderPrintRows([
      [t.bdPreTax, formatSar(res.preTax)],
      [fmtMsg(t.bdVat, { rate: fmtIso(res.ratePct + '%') }), formatSar(res.vat)],
      [t.bdTotal, formatSar(res.total)]
    ], 2);
  }
}

function buildSummaryText() {
  const t = messages[currentLang()];
  if (state.mode === 'rett') {
    const res = calculateRett(state.rettAmount, state.rettDir, state.firstHome);
    return fmtMsg(t.summaryRettTemplate, {
      dir: res.direction === 'incl' ? t.dirRettIncl : t.dirRettExcl,
      price: formatSar(res.propertyPrice),
      exempt: formatSar(res.exemptPortion),
      taxable: formatSar(res.taxableBase),
      rett: formatSar(res.rett),
      total: formatSar(res.total)
    });
  }
  const res = calculateVat(state.vatAmount, state.vatRate, state.vatDir);
  return fmtMsg(t.summaryVatTemplate, {
    rate: res.ratePct,
    dir: res.direction === 'incl' ? t.dirVatIncl : t.dirVatExcl,
    preTax: formatSar(res.preTax),
    vat: formatSar(res.vat),
    total: formatSar(res.total)
  });
}

async function copyText(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
    return ok;
  } catch {
    showToast(failMsg);
    return false;
  }
}

function setSubtab(tab) {
  activeSubtab = tab === 'breakdown' ? 'breakdown' : 'inputs';
  el('tabInputs').setAttribute('aria-selected', String(activeSubtab === 'inputs'));
  el('tabBreakdown').setAttribute('aria-selected', String(activeSubtab === 'breakdown'));
  el('inputsPanel').classList.toggle('is-active', activeSubtab === 'inputs');
  el('breakdownPanel').classList.toggle('is-active', activeSubtab === 'breakdown');
}

function translate() {
  const code = currentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) node.textContent = t[node.dataset.text];
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'sa-rett-vat', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  updateAdjustHint(adjustHintKind);
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(LANG_KEY, choice);
    else localStorage.removeItem(LANG_KEY);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};

window.addEventListener('languagechange', () => {
  if (!choice) translate();
});

el('help').onclick = () => dialog.showModal();

// Mode switching
el('modeRett').onclick = () => {
  if (state.mode === 'rett') return;
  state.mode = 'rett';
  updateAdjustHint(null);
  persistState();
  syncInputBox();
  render();
};

el('modeVat').onclick = () => {
  if (state.mode === 'vat') return;
  state.mode = 'vat';
  updateAdjustHint(null);
  persistState();
  syncInputBox();
  render();
};

// Mobile sub-tabs
el('tabInputs').onclick = () => setSubtab('inputs');
el('tabBreakdown').onclick = () => setSubtab('breakdown');

// Amount editing
const amountInput = el('amountInput');
amountInput.oninput = () => {
  const parsed = parseSarInput(amountInput.value, activeAmount());
  setActiveAmount(parsed.halalas);
  updateAdjustHint(parsed.adjusted);
  persistState();
  render();
};
amountInput.onblur = () => {
  const parsed = parseSarInput(amountInput.value, activeAmount());
  syncInputBox();
  if (parsed.adjusted) updateAdjustHint(parsed.adjusted);
};

el('amountDown').onclick = () => {
  const step = state.mode === 'rett' ? 5_000_000 : 10_000;
  const next = activeAmount() - step;
  updateAdjustHint(next < 0 ? 'negative' : null);
  setActiveAmount(next);
  persistState();
  syncInputBox();
  render();
};

el('amountUp').onclick = () => {
  const step = state.mode === 'rett' ? 5_000_000 : 10_000;
  const next = activeAmount() + step;
  updateAdjustHint(next > MAX_HALALAS ? 'max' : null);
  setActiveAmount(next);
  persistState();
  syncInputBox();
  render();
};

for (const btn of document.querySelectorAll('#presetRow .preset-btn')) {
  btn.onclick = () => {
    const halalas = Number(btn.dataset.halalas);
    if (!Number.isFinite(halalas)) return;
    updateAdjustHint(null);
    setActiveAmount(halalas);
    persistState();
    syncInputBox();
    render();
  };
}

// Direction toggles
el('dirBtnExcl').onclick = () => {
  if (state.mode === 'rett') state.rettDir = 'excl';
  else state.vatDir = 'excl';
  persistState();
  render();
};

el('dirBtnIncl').onclick = () => {
  if (state.mode === 'rett') state.rettDir = 'incl';
  else state.vatDir = 'incl';
  persistState();
  render();
};

// First home exemption toggle
el('firstHomeToggle').onclick = () => {
  state.firstHome = !state.firstHome;
  persistState();
  render();
};

// VAT rate buttons
for (const btn of document.querySelectorAll('#vatGroup .seg-btn')) {
  btn.onclick = () => {
    state.vatRate = Number(btn.dataset.vat) === 0 ? 0 : 15;
    persistState();
    render();
  };
}

// Optional A4 fields update print table live
for (const id of ['docSeller', 'docBuyer', 'docRef', 'docVatNo']) {
  const node = el(id);
  if (node) node.oninput = () => render();
}

// Load sample & Reset with Undo
el('sampleBtn').onclick = () => {
  const t = messages[currentLang()];
  const prev = { ...state };
  if (state.mode === 'rett') {
    state.rettAmount = 185_000_000; // SAR 1,850,000 residential villa
    state.rettDir = 'excl';
    state.firstHome = true;
  } else {
    state.vatAmount = 2_500_000; // SAR 25,000 commercial invoice
    state.vatDir = 'excl';
    state.vatRate = 15;
  }
  updateAdjustHint(null);
  persistState();
  syncInputBox();
  render();
  showToast(t.sampleLoaded, () => {
    state = prev;
    updateAdjustHint(null);
    persistState();
    syncInputBox();
    render();
    showToast(messages[currentLang()].restored);
  });
};

el('resetBtn').onclick = () => {
  const t = messages[currentLang()];
  const prev = { ...state };
  setActiveAmount(0);
  if (state.mode === 'rett') state.firstHome = false;
  updateAdjustHint(null);
  persistState();
  syncInputBox();
  render();
  showToast(t.resetDone, () => {
    state = prev;
    updateAdjustHint(null);
    persistState();
    syncInputBox();
    render();
    showToast(messages[currentLang()].restored);
  });
};

// Share, Copy, Print
el('share').onclick = async () => {
  const t = messages[currentLang()];
  const hash = encodeShareHash(state);
  const base = /^https?:$/.test(location.protocol) ? location.origin + location.pathname : '';
  const shareUrl = base ? base + hash : '';
  const summary = buildSummaryText();
  const payloadText = shareUrl ? `${summary}\n${shareUrl}` : summary;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(shareUrl ? { title: document.title, text: summary, url: shareUrl } : { title: document.title, text: summary });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyText(payloadText, t.shareCopied, t.shareFailed);
};

el('copySummary').onclick = () => {
  const t = messages[currentLang()];
  copyText(buildSummaryText(), t.copied, t.copyFailed);
};

el('printBtn').onclick = () => {
  render();
  if (typeof window.print === 'function') window.print();
};

syncInputBox();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    const t = messages[currentLang()];
    await copyText(u, t.shareCopied, t.shareFailed);
  });
})();
