(function () {
  'use strict';

  const VAT_RATE = 0.20;       // Incl VAT = Ex VAT + 20%
  const TRADE_FACTOR = 0.5;    // Trade = half of Ex VAT
  const DISCOUNT = 0.05;       // Disc. = Trade - 5%

  const fields = {
    incVat: document.getElementById('incVat'),
    exVat: document.getElementById('exVat'),
    trade: document.getElementById('trade'),
    disc: document.getElementById('disc'),
  };
  const order = ['incVat', 'exVat', 'trade', 'disc'];

  // Convert any field's value to the Ex VAT price.
  const toExVat = {
    incVat: (v) => v / (1 + VAT_RATE),
    exVat: (v) => v,
    trade: (v) => v / TRADE_FACTOR,
    disc: (v) => v / (1 - DISCOUNT) / TRADE_FACTOR,
  };

  // Work out every field from the Ex VAT price.
  const fromExVat = {
    incVat: (ex) => ex * (1 + VAT_RATE),
    exVat: (ex) => ex,
    trade: (ex) => ex * TRADE_FACTOR,
    disc: (ex) => ex * TRADE_FACTOR * (1 - DISCOUNT),
  };

  function format(n) {
    // Round half up to 2 decimal places, avoiding floating point surprises.
    return (Math.round((n + Number.EPSILON) * 100) / 100).toFixed(2);
  }

  // Keep only digits and a single decimal point, with at most 2 decimals.
  function sanitise(text) {
    let s = text.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    const dot = s.indexOf('.');
    if (dot !== -1) {
      s = s.slice(0, dot + 1) + s.slice(dot + 1).replace(/\./g, '').slice(0, 2);
    }
    return s;
  }

  function recalculate(sourceKey) {
    const raw = fields[sourceKey].value;
    const value = parseFloat(raw);

    if (raw === '' || raw === '.' || isNaN(value)) {
      order.forEach((key) => {
        if (key !== sourceKey) fields[key].value = '';
      });
      return;
    }

    const ex = toExVat[sourceKey](value);
    order.forEach((key) => {
      if (key !== sourceKey) fields[key].value = format(fromExVat[key](ex));
    });
  }

  order.forEach((key, index) => {
    const input = fields[key];

    input.addEventListener('input', () => {
      const clean = sanitise(input.value);
      if (clean !== input.value) {
        const pos = Math.max(0, input.selectionStart - (input.value.length - clean.length));
        input.value = clean;
        input.setSelectionRange(pos, pos);
      }
      recalculate(key);
    });

    // Tidy the entry to 2 decimal places when leaving the box.
    input.addEventListener('blur', () => {
      const v = parseFloat(input.value);
      if (!isNaN(v)) input.value = format(v);
      else input.value = '';
    });

    // Select the existing number on focus so typing replaces it.
    input.addEventListener('focus', () => {
      setTimeout(() => input.setSelectionRange(0, input.value.length), 0);
    });

    // Return / Next on the keyboard moves to the next box; last one closes keyboard.
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        const next = fields[order[index + 1]];
        if (next) next.focus();
        else input.blur();
      }
    });
  });

  // Make tapping anywhere on a row focus that row's input.
  document.querySelectorAll('.row').forEach((row) => {
    row.addEventListener('click', (e) => {
      if (e.target.tagName !== 'INPUT') row.querySelector('input').focus();
    });
  });

  // Tapping empty background closes the keyboard.
  document.querySelector('.app').addEventListener('click', (e) => {
    if (e.target.classList.contains('app') || e.target.tagName === 'H1') {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') {
        document.activeElement.blur();
      }
    }
  });

  document.getElementById('prices').addEventListener('submit', (e) => e.preventDefault());

  document.getElementById('clear').addEventListener('click', () => {
    order.forEach((key) => { fields[key].value = ''; });
    if (document.activeElement) document.activeElement.blur();
  });

  // iOS: stop the page being dragged/scrolled when the keyboard is open.
  document.addEventListener('touchmove', (e) => {
    if (e.target.tagName !== 'INPUT') e.preventDefault();
  }, { passive: false });
  window.addEventListener('scroll', () => window.scrollTo(0, 0));

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      // updateViaCache: 'none' always fetches a fresh sw.js, so updates are noticed.
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).catch(() => { /* offline support unavailable */ });
    });
  }
})();
