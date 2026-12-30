/*
 * SimPulse — app.js
 * Vanilla JS client for the mock stock market app (zero dependencies, strict CSP).
 * All market math and order accounting lives in mock-data.js (window.SIMPULSE_DATA).
 * Every dynamic string interpolated into innerHTML passes through esc().
 */
(function () {
  'use strict';

  var DATA = window.SIMPULSE_DATA;
  var STORAGE_KEY = 'simpulse.state.v1';
  var TICK_MS = 2500;
  var DEFAULT_QTY = '10';
  var TIMEFRAMES = ['1D', '1W', '1M', '1Y'];

  /* ------------------------------------------------------------------ *
   * DOM + formatting helpers
   * ------------------------------------------------------------------ */

  function $(id) {
    return document.getElementById(id);
  }

  /* Strict HTML escaping for every dynamic text node / attribute value. */
  function esc(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(n) {
    return DATA.formatMoney(DATA.round2(n));
  }

  function fmtFixed(n, decimals) {
    var fixed = Math.abs(n).toFixed(decimals);
    var parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return (n < 0 ? '-' : '') + parts.join('.');
  }

  function fmtSignedMoney(n) {
    var v = DATA.round2(n);
    if (v > 0) return '+$' + fmtFixed(v, 2);
    if (v < 0) return '-$' + fmtFixed(v, 2);
    return '$0.00';
  }

  function fmtSignedPct(n) {
    var v = DATA.round2(n);
    if (v > 0) return '+' + v.toFixed(2) + '%';
    if (v < 0) return '-' + Math.abs(v).toFixed(2) + '%';
    return '0.00%';
  }

  function trend(n) {
    return n > 0 ? 'gain' : n < 0 ? 'loss' : 'neutral';
  }

  function trendArrow(n) {
    return n > 0 ? '▲' : n < 0 ? '▼' : '±';
  }

  /* Returns "▲ +2.81%" (gain), "▼ -0.95%" (loss) or "± 0.00%" (flat). */
  function arrowPct(n) {
    return trendArrow(n) + ' ' + fmtSignedPct(n);
  }

  function shortName(name) {
    return String(name).replace(' (Mock)', '');
  }

  function spokenChange(pct) {
    if (pct > 0) return 'up ' + Math.abs(pct).toFixed(2) + ' percent';
    if (pct < 0) return 'down ' + Math.abs(pct).toFixed(2) + ' percent';
    return 'unchanged, 0.00 percent';
  }

  function isTicker(sym) {
    return typeof sym === 'string' && Object.prototype.hasOwnProperty.call(DATA.TICKER_MAP, sym);
  }

  function getChecked(name) {
    var el = document.querySelector('input[name="' + name + '"]:checked');
    return el ? el.value : '';
  }

  function focusQuietly(el) {
    if (el && typeof el.focus === 'function') {
      try {
        el.focus({ preventScroll: true });
      } catch (err) {
        el.focus();
      }
    }
  }

  function debounce(fn, wait) {
    var timer = null;
    return function () {
      if (timer !== null) window.clearTimeout(timer);
      timer = window.setTimeout(function () {
        timer = null;
        fn();
      }, wait);
    };
  }

  /* ------------------------------------------------------------------ *
   * Application state
   * ------------------------------------------------------------------ */

  var state = {
    market: null,
    portfolio: null,
    selected: 'NOVA',
    timeframe: '1D',
    filter: '',
    theme: 'dark',
    tickAuto: false,
    tickTimer: null,
    chartIndex: null,
    chartMode: null,
    chartGeom: null,
    chartWidth: 0,
    equityWidth: 0
  };

  /* ------------------------------------------------------------------ *
   * Persistence (localStorage with explicit failure notices — no silent catches)
   * ------------------------------------------------------------------ */

  function showNotice(message) {
    var box = $('storage-notice');
    if (box) {
      box.textContent = message;
      box.hidden = false;
    }
    if (window.console && typeof window.console.warn === 'function') {
      window.console.warn('SimPulse notice: ' + message);
    }
  }

  function isFiniteNum(v) {
    return typeof v === 'number' && Number.isFinite(v);
  }

  function isQuantized(v) {
    return Math.abs(DATA.round2(v) - v) < 0.005;
  }

  /*
   * Strictly validates a parsed localStorage payload and rebuilds it from
   * scratch (fresh objects only) so corrupted or tampered data can never
   * enter app state. Returns a clean session object or null.
   */
  function sanitizePersisted(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) return null;
    if (data.version !== 1) return null;
    if (data.theme !== 'dark' && data.theme !== 'light') return null;
    if (!isTicker(data.selected)) return null;
    if (TIMEFRAMES.indexOf(data.timeframe) === -1) return null;
    if (!Number.isInteger(data.marketTick) || data.marketTick < DATA.TICKS_PER_DAY || data.marketTick > 5000) return null;

    var p = data.portfolio;
    if (!p || typeof p !== 'object' || Array.isArray(p)) return null;
    if (!isFiniteNum(p.cash) || p.cash < 0 || !isFiniteNum(p.realized)) return null;
    if (!isQuantized(p.cash) || !isQuantized(p.realized)) return null;
    if (!Number.isInteger(p.nextOrderSeq) || p.nextOrderSeq < 1) return null;

    if (!p.positions || typeof p.positions !== 'object' || Array.isArray(p.positions)) return null;
    var positions = {};
    var posKeys = Object.keys(p.positions);
    var i;
    for (i = 0; i < posKeys.length; i++) {
      var sym = posKeys[i];
      if (!isTicker(sym)) return null;
      var rawPos = p.positions[sym];
      if (!rawPos || typeof rawPos !== 'object' || Array.isArray(rawPos)) return null;
      if (!isFiniteNum(rawPos.qty) || rawPos.qty <= 0 || !isFiniteNum(rawPos.totalCost) || rawPos.totalCost < 0) return null;
      if (!isQuantized(rawPos.qty) || !isQuantized(rawPos.totalCost)) return null;
      positions[sym] = { qty: DATA.round2(rawPos.qty), totalCost: DATA.round2(rawPos.totalCost) };
    }

    if (!Array.isArray(p.orders) || p.orders.length > 500) return null;
    var orders = [];
    var seenIds = {};
    var maxSeq = 0;
    for (i = 0; i < p.orders.length; i++) {
      var o = p.orders[i];
      if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
      if (typeof o.id !== 'string' || !/^ORD-\d{4,}$/.test(o.id)) return null;
      if (Object.prototype.hasOwnProperty.call(seenIds, o.id)) return null;
      seenIds[o.id] = true;
      maxSeq = Math.max(maxSeq, parseInt(o.id.slice(4), 10));
      if (!isTicker(o.ticker)) return null;
      if (o.side !== 'BUY' && o.side !== 'SELL') return null;
      if (o.type !== 'LIMIT') return null;
      if (!isFiniteNum(o.qty) || o.qty < 0.01 || !isFiniteNum(o.limitPx) || o.limitPx < 0.01) return null;
      if (!isQuantized(o.qty) || !isQuantized(o.limitPx)) return null;
      if (!Number.isInteger(o.placedTick) || o.placedTick < 0 || o.placedTick > data.marketTick) return null;
      if (typeof o.placedAt !== 'string' || o.placedAt.length > 20) return null;
      orders.push({
        id: o.id,
        orderId: o.id,
        ticker: o.ticker,
        side: o.side,
        type: 'LIMIT',
        qty: DATA.round2(o.qty),
        limitPx: DATA.round2(o.limitPx),
        placedTick: o.placedTick,
        placedAt: o.placedAt
      });
    }

    if (!Array.isArray(p.ledger) || p.ledger.length > 5000) return null;
    var ledger = [];
    for (i = 0; i < p.ledger.length; i++) {
      var e = p.ledger[i];
      if (!e || typeof e !== 'object' || Array.isArray(e)) return null;
      var oid = typeof e.orderId === 'string' ? e.orderId : e.id;
      if (typeof oid !== 'string' || !/^ORD-\d{4,}$/.test(oid)) return null;
      maxSeq = Math.max(maxSeq, parseInt(oid.slice(4), 10));
      if (!isTicker(e.ticker)) return null;
      if (e.side !== 'BUY' && e.side !== 'SELL') return null;
      if (e.type !== 'MARKET' && e.type !== 'LIMIT') return null;
      if (!isFiniteNum(e.qty) || e.qty < 0.01 || !isFiniteNum(e.price) || e.price < 0.01) return null;
      if (!isFiniteNum(e.total) || e.total < 0 || !isFiniteNum(e.realizedDelta)) return null;
      if (!Number.isInteger(e.tick) || e.tick < 0 || typeof e.at !== 'string' || e.at.length > 20) return null;
      ledger.push({
        id: oid,
        orderId: oid,
        at: e.at,
        tick: e.tick,
        ticker: e.ticker,
        side: e.side,
        type: e.type,
        qty: DATA.round2(e.qty),
        price: DATA.round2(e.price),
        total: DATA.round2(e.total),
        realizedDelta: DATA.round2(e.realizedDelta)
      });
    }

    if (!Array.isArray(p.equityCurve) || p.equityCurve.length < 1 || p.equityCurve.length > 400) return null;
    var curve = [];
    for (i = 0; i < p.equityCurve.length; i++) {
      var pt = p.equityCurve[i];
      if (!pt || typeof pt !== 'object' || Array.isArray(pt)) return null;
      if (!isFiniteNum(pt.t) || !isFiniteNum(pt.equity)) return null;
      curve.push({ t: pt.t, equity: DATA.round2(pt.equity) });
    }
    if (curve.length > DATA.EQUITY_CURVE_CAP) curve = curve.slice(curve.length - DATA.EQUITY_CURVE_CAP);

    var nextOrderSeq = Math.max(p.nextOrderSeq, maxSeq + 1);
    var portfolio = {
      cash: DATA.round2(p.cash),
      realized: DATA.round2(p.realized),
      positions: positions,
      orders: orders,
      ledger: ledger,
      equityCurve: curve,
      nextOrderSeq: nextOrderSeq
    };

    // Reserve integrity: open limit orders may never over-commit cash or shares.
    if (DATA.reservedCash(portfolio) > portfolio.cash + 1e-9) return null;
    for (i = 0; i < orders.length; i++) {
      if (orders[i].side === 'SELL') {
        var held = DATA.positionOf(portfolio, orders[i].ticker).qty;
        if (DATA.reservedQty(portfolio, orders[i].ticker) > held + 1e-9) return null;
      }
    }

    return {
      theme: data.theme,
      selected: data.selected,
      timeframe: data.timeframe,
      marketTick: data.marketTick,
      portfolio: portfolio
    };
  }

  function loadPersisted() {
    var raw;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (err) {
      showNotice('Local storage is blocked in this browser, so your paper account will reset when you close this tab. Everything else works normally.');
      return null;
    }
    if (raw === null || raw === undefined) return null;
    var parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      showNotice('Your saved SimPulse session could not be read, so a fresh $100,000.00 paper account was started.');
      return null;
    }
    var clean = sanitizePersisted(parsed);
    if (!clean) {
      showNotice('Your saved SimPulse session was incomplete or invalid, so a fresh $100,000.00 paper account was started.');
      return null;
    }
    return clean;
  }

  function saveState() {
    if (!state.market || !state.portfolio) return false;
    var payload = {
      version: 1,
      savedAt: new Date().toISOString(),
      theme: state.theme,
      selected: state.selected,
      timeframe: state.timeframe,
      marketTick: state.market.tick,
      portfolio: state.portfolio
    };
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
      return true;
    } catch (err) {
      showNotice('Local storage is unavailable or full, so your paper account will reset when you close this tab. Everything else works normally.');
      return false;
    }
  }

  /* ------------------------------------------------------------------ *
   * Theme + simulated tick controls
   * ------------------------------------------------------------------ */

  function applyTheme(theme) {
    state.theme = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', state.theme);
    var next = state.theme === 'dark' ? 'light' : 'dark';
    $('theme-toggle').setAttribute('aria-label', 'Switch to ' + next + ' theme');
    $('theme-toggle-label').textContent = next === 'light' ? 'Light' : 'Dark';
  }

  function prefersReducedMotion() {
    return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  function renderTickControls() {
    var status = $('tick-status');
    status.textContent = 'Tick ' + state.market.tick;
    status.classList.toggle('is-live', state.tickAuto);
    status.title = state.tickAuto
      ? 'Auto ticks running every 2.5 s (simulated)'
      : 'Auto ticks paused — use +1 Tick or Start Ticks (simulated)';
    $('tick-toggle').textContent = state.tickAuto ? 'Pause Ticks' : 'Start Ticks';
  }

  function setTickAuto(running) {
    if (state.tickTimer !== null) {
      window.clearInterval(state.tickTimer);
      state.tickTimer = null;
    }
    state.tickAuto = !!running;
    if (state.tickAuto) {
      state.tickTimer = window.setInterval(function () {
        advanceTick(false);
      }, TICK_MS);
    }
    renderTickControls();
  }

  /* Advances the simulated market by one tick, fills triggered limit orders, records equity. */
  function advanceTick(isManual) {
    if (!state.market || !state.portfolio) return;
    var step = DATA.stepMarket(state.market);
    var fills = DATA.processLimitOrders(state.portfolio, state.market, step.label);
    DATA.recordEquity(state.portfolio, state.market, state.market.tick);
    if (fills.length > 0) {
      setFeedback('success', limitFillsFeedback(fills));
    } else if (isManual) {
      $('chart-sr-summary').textContent = '';
    }
    saveState();
    renderAll();
  }

  /* ------------------------------------------------------------------ *
   * Watchlist
   * ------------------------------------------------------------------ */

  function sparklinePoints(points, width, height) {
    var prices = points.map(function (p) { return p.p; });
    var min = Math.min.apply(null, prices);
    var max = Math.max.apply(null, prices);
    if (max - min < 0.005) {
      min -= 0.01;
      max += 0.01;
    }
    var pad = 2;
    var parts = [];
    for (var i = 0; i < points.length; i++) {
      var x = points.length === 1 ? width / 2 : (i / (points.length - 1)) * width;
      var y = pad + ((max - points[i].p) / (max - min)) * (height - pad * 2);
      parts.push(x.toFixed(1) + ',' + y.toFixed(1));
    }
    return parts.join(' ');
  }

  function spokenTickerLabel(sym) {
    var tk = state.market.tickers[sym];
    return sym + ', ' + shortName(tk.name) + ', price ' + fmtMoney(tk.price) + ', ' + spokenChange(tk.dayChgPct) + ' today';
  }

  function renderWatchlist() {
    var list = $('watchlist');
    var active = document.activeElement;
    var refocusSym = active && active.classList && active.classList.contains('watch-row')
      ? active.getAttribute('data-sym')
      : null;
    var query = state.filter.trim().toLowerCase();
    var matches = [];
    var i;

    for (i = 0; i < DATA.TICKERS.length; i++) {
      var def = DATA.TICKERS[i];
      if (!query ||
          def.sym.toLowerCase().indexOf(query) !== -1 ||
          def.name.toLowerCase().indexOf(query) !== -1 ||
          def.sector.toLowerCase().indexOf(query) !== -1) {
        matches.push(def.sym);
      }
    }

    var html = [];
    for (i = 0; i < matches.length; i++) {
      var sym = matches[i];
      var tk = state.market.tickers[sym];
      var cls = trend(tk.dayChgPct);
      var cls2 = trend(tk.price - tk.openPx);
      var isActive = sym === state.selected;
      var series = tk.series['1D'];
      var pts = sparklinePoints(series.slice(Math.max(0, series.length - 25)), 38, 22);
      html.push(
        '<li>' +
          '<button type="button" class="watch-row' + (isActive ? ' is-active' : '') + '" data-sym="' + esc(sym) + '"' +
            (isActive ? ' aria-current="true"' : '') +
            ' aria-label="' + esc(spokenTickerLabel(sym)) + '">' +
            '<span class="watch-id">' +
              '<span class="watch-sym">' + esc(sym) + '</span>' +
              '<span class="watch-name">' + esc(shortName(tk.name)) + '</span>' +
            '</span>' +
            '<svg class="watch-spark ' + cls2 + '" viewBox="0 0 38 22" preserveAspectRatio="none" aria-hidden="true" focusable="false">' +
              '<polyline points="' + pts + '"></polyline>' +
            '</svg>' +
            '<span class="watch-quote">' +
              '<span class="watch-price num">' + esc(fmtMoney(tk.price)) + '</span>' +
              '<span class="watch-chg ' + cls + '"><span aria-hidden="true">' + trendArrow(tk.dayChgPct) + '</span> ' + esc(fmtSignedPct(tk.dayChgPct)) + '</span>' +
            '</span>' +
          '</button>' +
        '</li>'
      );
    }

    list.innerHTML = html.join('');
    list.hidden = matches.length === 0;
    $('watchlist-empty').hidden = matches.length !== 0;
    $('watchlist-count').textContent = query ? matches.length + ' of ' + DATA.TICKERS.length : DATA.TICKERS.length + ' synthetic';
    if (matches.length === 0) {
      $('watchlist-empty-text').textContent = 'No synthetic tickers match "' + state.filter.trim() + '".';
    }
    if (refocusSym) {
      var again = list.querySelector('.watch-row[data-sym="' + refocusSym + '"]');
      if (again) focusQuietly(again);
    }
  }

  /* ------------------------------------------------------------------ *
   * Price chart (inline SVG + crosshair tooltip)
   * ------------------------------------------------------------------ */

  function f2(v) {
    return (Math.round(v * 100) / 100).toString();
  }

  function niceStep(raw) {
    if (!(raw > 0) || !Number.isFinite(raw)) return 1;
    var exp = Math.floor(Math.log(raw) / Math.LN10);
    var base = Math.pow(10, exp);
    var frac = raw / base;
    var nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 2.5 ? 2.5 : frac <= 5 ? 5 : 10;
    return nice * base;
  }

  function decimalsForStep(step) {
    if (Math.abs(step - Math.round(step)) < 1e-9) return 0;
    if (Math.abs(step * 10 - Math.round(step * 10)) < 1e-9) return 1;
    return 2;
  }

  function pickIndices(n, count) {
    if (n <= count) {
      var all = [];
      for (var a = 0; a < n; a++) all.push(a);
      return all;
    }
    var out = [];
    for (var k = 0; k < count; k++) {
      var idx = Math.round((k * (n - 1)) / (count - 1));
      if (out.indexOf(idx) === -1) out.push(idx);
    }
    return out;
  }

  function shortAxisLabel(tf, label) {
    if (tf === '1Y') {
      var parts = String(label).split(' ');
      if (parts.length >= 3) return parts[0] + ' ' + parts[parts.length - 1];
    }
    return label;
  }

  function renderChartHeader() {
    var sym = state.selected;
    var tk = state.market.tickers[sym];
    var series = tk.series['1D'];
    var high = -Infinity;
    var low = Infinity;
    for (var i = 0; i < series.length; i++) {
      if (series[i].p > high) high = series[i].p;
      if (series[i].p < low) low = series[i].p;
    }
    var chgPct = tk.dayChgPct;
    var chgAbs = DATA.round2(tk.price - tk.openPx);
    var cls = trend(chgPct);

    $('chart-title').textContent = sym;
    $('chart-sector').textContent = tk.sector;
    $('chart-name').textContent = tk.name;
    $('chart-price').textContent = fmtMoney(tk.price);
    $('chart-change').className = 'badge ' + cls;
    $('chart-change').querySelector('.badge-arrow').textContent = trendArrow(chgPct);
    $('chart-change-text').textContent = fmtSignedPct(chgPct);
    $('chart-change-abs').textContent = fmtSignedMoney(chgAbs) + ' today';
    $('chart-change-abs').className = 'muted small num';
    $('stat-open').textContent = fmtMoney(tk.openPx);
    $('stat-high').textContent = fmtMoney(high);
    $('stat-low').textContent = fmtMoney(low);
    $('stat-current').textContent = fmtMoney(tk.price);

    var tf = state.timeframe;
    var pts = tk.series[tf];
    var meta = tf + ' · ' + pts.length + ' simulated points';
    if (tf === '1D') meta += ' · ' + pts[0].t + '–' + pts[pts.length - 1].t;
    $('chart-meta').textContent = meta;
    $('price-chart').setAttribute('aria-label', 'Price chart for ' + sym + ', ' + tf + ' timeframe. Use Left and Right arrow keys to move the crosshair.');
  }

  function renderTabs() {
    var tabs = document.querySelectorAll('.chart-tab');
    for (var i = 0; i < tabs.length; i++) {
      var tf = tabs[i].getAttribute('data-tf');
      var selected = tf === state.timeframe;
      tabs[i].setAttribute('aria-selected', selected ? 'true' : 'false');
      tabs[i].tabIndex = selected ? 0 : -1;
    }
    $('price-chart-panel').setAttribute('aria-labelledby', 'tab-' + state.timeframe);
  }

  function renderPriceChart() {
    var wrap = $('price-chart');
    var svg = $('price-chart-svg');
    var sym = state.selected;
    var tf = state.timeframe;
    var tk = state.market.tickers[sym];
    var pts = tk.series[tf];
    var n = pts.length;
    if (n === 0) return;

    var W = Math.max(280, Math.min(900, Math.floor(wrap.clientWidth || 720)));
    state.chartWidth = W;
    var compact = W < 520;
    var H = compact ? 236 : 320;
    var padL = compact ? 46 : 58;
    var padR = 10;
    var padT = 14;
    var padB = compact ? 28 : 34;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var prices = pts.map(function (p) { return p.p; });
    var min = Math.min.apply(null, prices);
    var max = Math.max.apply(null, prices);
    var rawStep = (max - min) / (compact ? 3 : 4);
    if (!(rawStep > 0)) rawStep = max * 0.01 || 1;
    var step = niceStep(rawStep);
    var lo = Math.floor(min / step + 1e-9) * step;
    var hi = Math.ceil(max / step - 1e-9) * step;
    if (!(hi > lo)) hi = lo + step;
    lo = Math.max(0, lo);
    var decimals = decimalsForStep(step);

    var xs = [];
    var ys = [];
    var i;
    for (i = 0; i < n; i++) {
      xs.push(n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW);
      ys.push(padT + ((hi - pts[i].p) / (hi - lo)) * plotH);
    }

    var parts = [];
    parts.push('<defs><linearGradient id="priceAreaGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" class="grad-top"></stop><stop offset="1" class="grad-bottom"></stop></linearGradient></defs>');

    for (var v = lo; v <= hi + step * 0.001; v += step) {
      var y = padT + ((hi - v) / (hi - lo)) * plotH;
      parts.push('<line class="grid-line" x1="' + f2(padL) + '" y1="' + f2(y) + '" x2="' + f2(W - padR) + '" y2="' + f2(y) + '"></line>');
      parts.push('<text class="axis-label" x="' + f2(padL - 7) + '" y="' + f2(y + 3.5) + '" text-anchor="end">' + esc('$' + fmtFixed(v, decimals)) + '</text>');
    }

    var xIdx = pickIndices(n, compact ? 3 : 5);
    for (i = 0; i < xIdx.length; i++) {
      var idx = xIdx[i];
      var anchor = 'middle';
      var lx = xs[idx];
      if (idx === 0) {
        anchor = 'start';
        lx = Math.max(2, xs[idx] - 2);
      } else if (idx === n - 1) {
        anchor = 'end';
        lx = Math.min(W - 2, xs[idx] + 2);
      }
      parts.push('<text class="axis-label" x="' + f2(lx) + '" y="' + f2(H - (compact ? 8 : 10)) + '" text-anchor="' + anchor + '">' +
        esc(shortAxisLabel(tf, pts[idx].t)) + '</text>');
    }

    var line = [];
    var area = [];
    for (i = 0; i < n; i++) {
      var cmd = (i === 0 ? 'M' : 'L') + f2(xs[i]) + ' ' + f2(ys[i]);
      line.push(cmd);
      area.push(cmd);
    }
    var baseY = padT + plotH;
    area.push('L' + f2(xs[n - 1]) + ' ' + f2(baseY) + ' L' + f2(xs[0]) + ' ' + f2(baseY) + ' Z');
    parts.push('<path class="chart-area" d="' + area.join(' ') + '"></path>');
    parts.push('<path class="chart-line" d="' + line.join(' ') + '"></path>');
    parts.push('<circle class="chart-dot-last" cx="' + f2(xs[n - 1]) + '" cy="' + f2(ys[n - 1]) + '" r="4"></circle>');
    parts.push('<g id="chart-crosshair" hidden>' +
      '<line id="crosshair-v" class="crosshair-line" x1="0" y1="' + f2(padT) + '" x2="0" y2="' + f2(baseY) + '"></line>' +
      '<line id="crosshair-h" class="crosshair-line" x1="' + f2(padL) + '" y1="0" x2="' + f2(padL + plotW) + '" y2="0"></line>' +
      '<circle id="crosshair-dot" class="crosshair-dot" cx="0" cy="0" r="4.5"></circle>' +
      '</g>');

    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.innerHTML = parts.join('');

    state.chartGeom = {
      W: W,
      H: H,
      padL: padL,
      padR: padR,
      padT: padT,
      padB: padB,
      plotW: plotW,
      plotH: plotH,
      xs: xs,
      ys: ys,
      pts: pts,
      lo: lo,
      hi: hi,
      refPx: tf === '1D' ? tk.openPx : pts[0].p
    };
    state.chartIndex = null;
    updateCrosshair();
  }

  function pointChangePct(g, idx) {
    var p = g.pts[idx].p;
    return g.refPx > 0 ? DATA.round2(((p - g.refPx) / g.refPx) * 100) : 0;
  }

  /* Positions the crosshair + tooltip for state.chartIndex (or hides both). */
  function updateCrosshair() {
    var g = state.chartGeom;
    var tip = $('chart-tooltip');
    var grp = $('chart-crosshair');
    var idx = state.chartIndex;
    if (!g || idx === null || idx === undefined || idx < 0 || idx >= g.pts.length) {
      if (grp) grp.setAttribute('hidden', '');
      if (tip) tip.hidden = true;
      return;
    }
    var x = g.xs[idx];
    var y = g.ys[idx];
    var pt = g.pts[idx];
    if (grp) {
      grp.removeAttribute('hidden');
      var vLine = $('crosshair-v');
      var hLine = $('crosshair-h');
      var dot = $('crosshair-dot');
      vLine.setAttribute('x1', f2(x));
      vLine.setAttribute('x2', f2(x));
      hLine.setAttribute('y1', f2(y));
      hLine.setAttribute('y2', f2(y));
      dot.setAttribute('cx', f2(x));
      dot.setAttribute('cy', f2(y));
    }
    var pct = pointChangePct(g, idx);
    var cmp = state.timeframe === '1D' ? ' vs open' : ' vs start';
    if (tip) {
      tip.innerHTML =
        '<span class="tt-label">' + esc(pt.t) + '</span>' +
        '<span class="tt-price">' + esc(fmtMoney(pt.p)) + '</span>' +
        '<span class="tt-chg ' + trend(pct) + '">' + esc(arrowPct(pct) + cmp) + '</span>';
      tip.classList.toggle('below', (y / g.H) < 0.36);
      var leftPct = Math.min(76, Math.max(24, (x / g.W) * 100));
      tip.style.left = leftPct.toFixed(2) + '%';
      tip.style.top = ((y / g.H) * 100).toFixed(2) + '%';
      tip.hidden = false;
    }
  }

  function announceChartPoint() {
    var g = state.chartGeom;
    var idx = state.chartIndex;
    if (!g || idx === null || idx === undefined || idx < 0 || idx >= g.pts.length) return;
    var pt = g.pts[idx];
    var pct = pointChangePct(g, idx);
    var rel = pct > 0 ? 'up ' + Math.abs(pct).toFixed(2) + ' percent' : pct < 0 ? 'down ' + Math.abs(pct).toFixed(2) + ' percent' : 'unchanged, 0.00 percent';
    var cmp = state.timeframe === '1D' ? ' versus open' : ' versus period start';
    $('chart-sr-summary').textContent =
      state.selected + ' ' + state.timeframe + ' chart, point ' + (idx + 1) + ' of ' + g.pts.length + ', ' + pt.t + ', ' + fmtMoney(pt.p) + ', ' + rel + cmp + '.';
  }

  /* ------------------------------------------------------------------ *
   * Equity curve chart (compact inline SVG, 120-point cap)
   * ------------------------------------------------------------------ */

  function renderEquityChart() {
    var box = $('equity-chart');
    var pts = state.portfolio.equityCurve;
    var n = pts.length;
    var W = Math.max(260, Math.min(900, Math.floor((box.clientWidth || 600) - 10)));
    state.equityWidth = W;
    var H = 120;
    var padL = 8;
    var padR = 8;
    var padT = 14;
    var padB = 12;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;

    var values = pts.map(function (p) { return p.equity; });
    var lo = Math.min.apply(null, values.concat([DATA.INITIAL_CASH]));
    var hi = Math.max.apply(null, values.concat([DATA.INITIAL_CASH]));
    if (hi - lo < 1) {
      var mid = (hi + lo) / 2;
      lo = mid - 1;
      hi = mid + 1;
    }
    var pad = (hi - lo) * 0.12;
    lo -= pad;
    hi += pad;

    var xs = [];
    var ys = [];
    for (var i = 0; i < n; i++) {
      xs.push(n === 1 ? padL + plotW / 2 : padL + (i / (n - 1)) * plotW);
      ys.push(padT + ((hi - pts[i].equity) / (hi - lo)) * plotH);
    }
    var baseY = padT + plotH;
    var line = [];
    var area = [];
    for (i = 0; i < n; i++) {
      var cmd = (i === 0 ? 'M' : 'L') + f2(xs[i]) + ' ' + f2(ys[i]);
      line.push(cmd);
      area.push(cmd);
    }
    area.push('L' + f2(xs[n - 1]) + ' ' + f2(baseY) + ' L' + f2(xs[0]) + ' ' + f2(baseY) + ' Z');
    var baseLineY = padT + ((hi - DATA.INITIAL_CASH) / (hi - lo)) * plotH;
    var last = pts[n - 1].equity;
    var label = 'Equity curve, ' + n + ' point' + (n === 1 ? '' : 's') + ', from ' + fmtMoney(pts[0].equity) +
      ' to ' + fmtMoney(last) + ', change ' + fmtSignedMoney(last - DATA.INITIAL_CASH) + '.';

    var svg = '<svg class="equity-svg" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(label) + '">' +
      '<defs><linearGradient id="equityAreaGrad" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" class="grad-top"></stop><stop offset="1" class="grad-bottom"></stop></linearGradient></defs>' +
      '<line class="equity-base" x1="' + f2(padL) + '" y1="' + f2(baseLineY) + '" x2="' + f2(W - padR) + '" y2="' + f2(baseLineY) + '"></line>' +
      '<text class="equity-label" x="' + f2(padL + 2) + '" y="' + f2(Math.max(10, baseLineY - 4)) + '">$100,000 start</text>' +
      '<path class="equity-area" d="' + area.join(' ') + '"></path>' +
      '<path class="equity-line" d="' + line.join(' ') + '"></path>' +
      '<circle class="equity-dot" cx="' + f2(xs[n - 1]) + '" cy="' + f2(ys[n - 1]) + '" r="3"></circle>' +
      '</svg>';
    box.innerHTML = svg;
    $('equity-meta').textContent = n + ' / ' + DATA.EQUITY_CURVE_CAP + ' pts · last ' + fmtMoney(last);
  }

  /* ------------------------------------------------------------------ *
   * Feedback + form error helpers
   * ------------------------------------------------------------------ */

  function setFeedback(kind, html) {
    var box = $('order-feedback');
    box.className = 'feedback ' + (kind === 'success' ? 'is-success' : kind === 'warn' ? 'is-warn' : 'is-info');
    box.innerHTML = html;
  }

  function setFieldError(inputId, errorId, message) {
    var input = $(inputId);
    var err = $(errorId);
    if (message) {
      input.setAttribute('aria-invalid', 'true');
      err.textContent = message;
      err.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      err.textContent = '';
      err.hidden = true;
    }
  }

  function clearFormErrors() {
    setFieldError('qty-input', 'qty-error', '');
    setFieldError('limit-input', 'limit-error', '');
    var fe = $('form-error');
    fe.textContent = '';
    fe.hidden = true;
  }

  function arrowMoney(n) {
    if (n === 0) return '$0.00';
    return trendArrow(n) + ' ' + fmtSignedMoney(n);
  }

  /* Feedback line(s) for limit orders filled by a market tick. */
  function limitFillsFeedback(fills) {
    var parts = [];
    for (var i = 0; i < fills.length; i++) {
      var entry = fills[i].entry;
      var verb = entry.side === 'BUY' ? 'Bought' : 'Sold';
      var left = DATA.positionOf(state.portfolio, entry.ticker).qty;
      var tail = '';
      if (entry.side === 'BUY') {
        tail = left > 0 ? ' Position added to portfolio.' : '';
      } else {
        tail = left === 0
          ? ' Position removed from portfolio. Proceeds updated to cash balance.'
          : ' Position reduced in portfolio. Proceeds updated to cash balance.';
      }
      parts.push(
        '<strong>' + esc(entry.orderId + ' limit filled') + '</strong> · ' +
        esc(verb + ' ' + DATA.formatQty(entry.qty) + ' ' + entry.ticker + ' at ' + fmtMoney(entry.price) + ' (Limit).') + tail
      );
    }
    return parts.join(' ');
  }

  /* ------------------------------------------------------------------ *
   * Portfolio summary + allocation + equity chart
   * ------------------------------------------------------------------ */

  function tickerIndex(sym) {
    for (var i = 0; i < DATA.TICKERS.length; i++) {
      if (DATA.TICKERS[i].sym === sym) return i;
    }
    return 0;
  }

  function renderPortfolio() {
    var s = DATA.computeSummary(state.portfolio, state.market);
    var i;

    $('sum-equity').textContent = fmtMoney(s.equity);
    $('sum-avail-cash').textContent = fmtMoney(s.availCash);
    $('sum-avail-sub').textContent = fmtMoney(s.reservedCash) + ' reserved';

    var tr = $('sum-total-return');
    tr.textContent = fmtSignedMoney(s.totalReturn);
    tr.className = 'num ' + trend(s.totalReturn);
    var trp = $('sum-total-return-pct');
    trp.textContent = arrowPct(s.totalRetPct);
    trp.className = 'summary-sub num ' + trend(s.totalRetPct);

    var rz = $('sum-realized');
    rz.textContent = fmtSignedMoney(s.realized);
    rz.className = 'num ' + trend(s.realized);

    var un = $('sum-unrealized');
    un.textContent = fmtSignedMoney(s.unrealized);
    un.className = 'num ' + trend(s.unrealized);

    var unSub = $('sum-unrealized-sub');
    if (s.rows.length > 0) {
      var costBasis = 0;
      for (i = 0; i < s.rows.length; i++) costBasis = DATA.round2(costBasis + s.rows[i].totalCost);
      var unPct = costBasis > 0 ? DATA.round2((s.unrealized / costBasis) * 100) : 0;
      unSub.textContent = fmtSignedPct(unPct) + ' on ' + s.rows.length + (s.rows.length === 1 ? ' position' : ' positions');
      unSub.className = 'summary-sub num ' + trend(s.unrealized);
    } else {
      unSub.textContent = 'on open positions';
      unSub.className = 'summary-sub num';
    }

    // Allocation bar + legend
    var cashPct = s.equity > 0 ? s.cashPct : 100;
    var segs = [];
    var legend = [];
    var spoken = [];
    if (cashPct > 0 || s.rows.length === 0) {
      segs.push('<span class="alloc-seg alloc-cash" style="width: ' + cashPct.toFixed(2) + '%" aria-hidden="true"></span>');
      spoken.push(cashPct.toFixed(2) + '% cash');
    }
    legend.push('<li><span class="legend-swatch alloc-cash" aria-hidden="true"></span>Cash <span class="legend-val">' + esc(cashPct.toFixed(2)) + '%</span></li>');
    for (i = 0; i < s.rows.length; i++) {
      var r = s.rows[i];
      var cls = 'alloc-c' + tickerIndex(r.sym);
      if (r.allocPct > 0) {
        segs.push('<span class="alloc-seg ' + cls + '" style="width: ' + r.allocPct.toFixed(2) + '%" aria-hidden="true"></span>');
        spoken.push(r.allocPct.toFixed(2) + '% ' + r.sym);
      }
      legend.push('<li><span class="legend-swatch ' + cls + '" aria-hidden="true"></span>' + esc(r.sym) + ' <span class="legend-val">' + esc(r.allocPct.toFixed(2)) + '%</span></li>');
    }
    $('alloc-bar').innerHTML = segs.join('');
    $('alloc-bar').setAttribute('aria-label', 'Portfolio allocation: ' + (spoken.length ? spoken.join(', ') : '100% cash'));
    $('alloc-legend').innerHTML = legend.join('');
    $('alloc-total').textContent = 'Cash ' + cashPct.toFixed(2) + '%';

    renderEquityChart();
  }

  /* ------------------------------------------------------------------ *
   * Holdings table
   * ------------------------------------------------------------------ */

  function renderHoldings() {
    var s = DATA.computeSummary(state.portfolio, state.market);
    var body = $('holdings-body');
    var active = document.activeElement;
    var refocusSym = active && active.classList && active.classList.contains('ticker-link')
      ? active.getAttribute('data-sym')
      : null;
    var rows = s.rows;
    $('holdings-count').textContent = rows.length + (rows.length === 1 ? ' position' : ' positions');

    if (rows.length === 0) {
      body.innerHTML = '<tr class="empty-row"><td colspan="6"><span class="empty-msg">No holdings yet. Start by adding a position to track your simulated portfolio.</span></td></tr>';
      return;
    }

    var html = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var cls = trend(r.unrealized);
      html.push(
        '<tr data-sym="' + esc(r.sym) + '"' + (r.sym === state.selected ? ' class="is-active"' : '') + '>' +
          '<td><button type="button" class="ticker-link" data-sym="' + esc(r.sym) + '" aria-label="View ' + esc(r.sym) + ' chart">' + esc(r.sym) + '</button></td>' +
          '<td class="num num-col">' + esc(DATA.formatQty(r.qty)) + '</td>' +
          '<td class="num num-col">' + esc(fmtMoney(r.avgCost)) + '</td>' +
          '<td class="num num-col">' + esc(fmtMoney(r.mktVal)) + '</td>' +
          '<td class="num num-col ' + cls + '"><span class="cell-main">' + esc(arrowMoney(r.unrealized)) + '</span>' +
            '<span class="cell-sub ' + cls + '">' + esc(fmtSignedPct(r.unrealizedPct)) + '</span></td>' +
          '<td class="num num-col">' + esc(r.allocPct.toFixed(2)) + '%</td>' +
        '</tr>'
      );
    }
    body.innerHTML = html.join('');
    if (refocusSym) {
      var again = body.querySelector('.ticker-link[data-sym="' + refocusSym + '"]');
      if (again) focusQuietly(again);
    }
  }

  /* ------------------------------------------------------------------ *
   * Trade ledger table
   * ------------------------------------------------------------------ */

  function renderLedger() {
    var entries = state.portfolio.ledger.slice().reverse();
    var body = $('ledger-body');
    $('ledger-count').textContent = entries.length + (entries.length === 1 ? ' fill' : ' fills');

    if (entries.length === 0) {
      body.innerHTML = '<tr class="empty-row"><td colspan="9"><span class="empty-msg">No trades yet. Use the buy/sell ticket to enter your first simulated position.</span></td></tr>';
      return;
    }

    var html = [];
    for (var i = 0; i < entries.length; i++) {
      var e = entries[i];
      var sideCls = e.side === 'BUY' ? 'side-buy' : 'side-sell';
      var realized;
      if (e.side === 'BUY' || e.realizedDelta === 0) {
        realized = '<span class="neutral">$0.00</span>';
      } else {
        realized = '<span class="' + trend(e.realizedDelta) + '">' + esc(trendArrow(e.realizedDelta) + ' ' + fmtSignedMoney(e.realizedDelta)) + '</span>';
      }
      html.push(
        '<tr>' +
          '<td class="num cell-main">' + esc(e.orderId) + '</td>' +
          '<td><span class="cell-main">Tick ' + esc(e.tick) + '</span><span class="cell-sub">' + esc(e.at || '—') + '</span></td>' +
          '<td class="cell-main">' + esc(e.ticker) + '</td>' +
          '<td><span class="' + sideCls + '">' + esc(e.side) + '</span></td>' +
          '<td><span class="type-pill">' + esc(e.type) + '</span></td>' +
          '<td class="num num-col">' + esc(DATA.formatQty(e.qty)) + '</td>' +
          '<td class="num num-col">' + esc(fmtMoney(e.price)) + '</td>' +
          '<td class="num num-col">' + esc(fmtMoney(e.total)) + '</td>' +
          '<td class="num num-col">' + realized + '</td>' +
        '</tr>'
      );
    }
    body.innerHTML = html.join('');
  }

  /* ------------------------------------------------------------------ *
   * Open limit orders queue
   * ------------------------------------------------------------------ */

  function renderOrders() {
    var orders = state.portfolio.orders;
    var list = $('orders-list');
    var active = document.activeElement;
    var refocusId = active && active.getAttribute ? active.getAttribute('data-cancel-id') : null;
    $('orders-count').textContent = orders.length + ' open';

    if (orders.length === 0) {
      list.innerHTML = '';
      $('orders-empty').hidden = false;
      if (refocusId) focusQuietly($('orders-title'));
      return;
    }
    $('orders-empty').hidden = true;

    var html = [];
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      var sideCls = o.side === 'BUY' ? 'side-buy' : 'side-sell';
      var reserve = o.side === 'BUY'
        ? 'Reserves ' + fmtMoney(DATA.round2(o.qty * o.limitPx)) + ' cash'
        : 'Reserves ' + DATA.formatQty(o.qty) + ' ' + o.ticker + ' shares';
      var cond = o.side === 'BUY' ? 'fills if ' + o.ticker + ' ≤ ' + fmtMoney(o.limitPx) : 'fills if ' + o.ticker + ' ≥ ' + fmtMoney(o.limitPx);
      var cancelLabel = 'Cancel limit order ' + o.id + ' to ' + (o.side === 'BUY' ? 'buy ' : 'sell ') + DATA.formatQty(o.qty) + ' ' + o.ticker + ' at ' + fmtMoney(o.limitPx);
      html.push(
        '<div class="order-item">' +
          '<div class="order-info">' +
            '<span class="order-title"><span class="' + sideCls + '">' + esc(o.side) + '</span> ' +
              esc(DATA.formatQty(o.qty) + ' ' + o.ticker + ' @ ' + fmtMoney(o.limitPx)) + ' <span class="muted">· ' + esc(o.id) + '</span></span>' +
            '<span class="order-sub">' + esc(reserve + ' · placed Tick ' + o.placedTick + (o.placedAt ? ' (' + o.placedAt + ')' : '') + ' · ' + cond) + '</span>' +
          '</div>' +
          '<button type="button" class="btn btn-ghost btn-sm order-cancel" data-cancel-id="' + esc(o.id) + '" aria-label="' + esc(cancelLabel) + '">Cancel</button>' +
        '</div>'
      );
    }
    list.innerHTML = html.join('');
    if (refocusId) {
      var next = list.querySelector('[data-cancel-id="' + refocusId + '"]');
      if (next) focusQuietly(next);
      else focusQuietly($('orders-title'));
    }
  }

  /* ------------------------------------------------------------------ *
   * Order ticket preview (never overwrites user input values)
   * ------------------------------------------------------------------ */

  function parsedQty() {
    var raw = $('qty-input').value;
    var n = raw.trim() === '' ? NaN : Number(raw.trim());
    if (!Number.isFinite(n) || n <= 0) return null;
    var q = DATA.round2(n);
    return q >= 0.01 ? q : null;
  }

  function parsedLimit(type) {
    if (type !== 'LIMIT') return null;
    var raw = $('limit-input').value;
    var n = raw.trim() === '' ? NaN : Number(raw.trim());
    if (!Number.isFinite(n) || n <= 0) return null;
    var p = DATA.round2(n);
    return p >= 0.01 ? p : null;
  }

  function updateTicketPreview() {
    var sym = state.selected;
    var tk = state.market.tickers[sym];
    var side = getChecked('side');
    var type = getChecked('type');
    var qty = parsedQty();
    var limitPx = parsedLimit(type);
    var availC = DATA.availCash(state.portfolio);
    var availQ = DATA.availQty(state.portfolio, sym);
    var held = DATA.positionOf(state.portfolio, sym).qty;
    var reservedC = DATA.reservedCash(state.portfolio);
    var reservedQ = DATA.reservedQty(state.portfolio, sym);

    $('ticket-ticker').textContent = sym;
    $('ticket-price').textContent = fmtMoney(tk.price);
    $('est-label').textContent = side === 'BUY' ? 'Estimated cost' : 'Estimated proceeds';
    $('ticket-avail-cash').textContent = fmtMoney(availC);
    $('ticket-avail-qty').textContent = DATA.formatQty(availQ) + ' ' + sym;
    $('ticket-avail-qty').title = 'Held ' + DATA.formatQty(held) + ' ' + sym + ', reserved by open limit sells ' + DATA.formatQty(reservedQ) + ' ' + sym;
    $('qty-avail-hint').textContent = 'Available: ' + DATA.formatQty(availQ) + ' ' + sym;

    var qtyText = qty === null ? '' : DATA.formatQty(qty);
    var btn = $('submit-order');
    btn.textContent = (side === 'BUY' ? 'Buy ' : 'Sell ') + (qtyText ? qtyText + ' ' : '') + sym;
    btn.classList.toggle('is-sell', side === 'SELL');

    var pctButtons = document.querySelectorAll('#pct-presets .chip');
    for (var i = 0; i < pctButtons.length; i++) {
      var pctVal = pctButtons[i].getAttribute('data-pct');
      var label = (pctVal === '100' ? 'Max' : pctVal + '%') + ' of available ' + (side === 'BUY' ? 'cash' : 'shares');
      pctButtons[i].title = label;
      pctButtons[i].setAttribute('aria-label', label);
    }

    var notes = [];
    if (reservedC > 0) notes.push('Reserved for open limit buys: ' + fmtMoney(reservedC) + ' (total cash ' + fmtMoney(state.portfolio.cash) + ').');
    if (reservedQ > 0) notes.push('Reserved for open limit sells: ' + DATA.formatQty(reservedQ) + ' ' + sym + ' of ' + DATA.formatQty(held) + ' held.');
    var rn = $('ticket-reserved-note');
    rn.textContent = notes.join(' ');
    rn.hidden = notes.length === 0;

    var estEl = $('est-total');
    var noteEl = $('est-note');
    var px = type === 'MARKET' ? tk.price : limitPx;
    if (qty !== null && px !== null) {
      estEl.textContent = fmtMoney(DATA.round2(qty * px));
      var note = qtyText + ' shares × ' + fmtMoney(px) + (type === 'MARKET' ? ' market price' : ' limit price');
      if (type === 'LIMIT') {
        var marketable = side === 'BUY' ? tk.price <= limitPx : tk.price >= limitPx;
        if (marketable) {
          note += ' · fills now at ' + fmtMoney(tk.price) + ' (marketable limit)';
        } else {
          note += side === 'BUY'
            ? ' · rests until ' + sym + ' trades at or below ' + fmtMoney(limitPx)
            : ' · rests until ' + sym + ' trades at or above ' + fmtMoney(limitPx);
        }
      } else {
        note += ' · zero commissions';
      }
      noteEl.textContent = note + '.';
    } else {
      estEl.textContent = '—';
      noteEl.textContent = type === 'LIMIT'
        ? 'Enter a valid quantity and limit price to preview the estimate.'
        : 'Enter a valid quantity to preview the estimate.';
    }
  }

  function renderTicket() {
    updateTicketPreview();
  }

  function renderAll() {
    renderTickControls();
    renderWatchlist();
    renderChartHeader();
    renderTabs();
    renderPriceChart();
    renderPortfolio();
    renderHoldings();
    renderLedger();
    renderOrders();
    renderTicket();
  }

  /* ------------------------------------------------------------------ *
   * Actions: ticker / timeframe selection
   * ------------------------------------------------------------------ */

  function selectTicker(sym) {
    if (!isTicker(sym) || state.selected === sym) return;
    state.selected = sym;
    state.chartIndex = null;
    state.chartMode = null;
    if (getChecked('type') === 'LIMIT') {
      $('limit-input').value = state.market.tickers[sym].price.toFixed(2);
    }
    clearFormErrors();
    renderAll();
    saveState();
  }

  function selectTimeframe(tf, focusTab) {
    if (TIMEFRAMES.indexOf(tf) === -1) return;
    state.timeframe = tf;
    state.chartIndex = null;
    state.chartMode = null;
    $('chart-sr-summary').textContent = '';
    renderTabs();
    renderChartHeader();
    renderPriceChart();
    saveState();
    if (focusTab) {
      var tab = document.getElementById('tab-' + tf);
      if (tab) tab.focus();
    }
  }

  /* ------------------------------------------------------------------ *
   * Actions: order ticket
   * ------------------------------------------------------------------ */

  function onTypeChange() {
    var field = $('limit-field');
    if (getChecked('type') === 'LIMIT') {
      field.hidden = false;
      $('limit-input').value = state.market.tickers[state.selected].price.toFixed(2);
    } else {
      field.hidden = true;
      $('limit-input').value = '';
    }
    clearFormErrors();
  }

  function setQtyPreset(value) {
    $('qty-input').value = value;
    setFieldError('qty-input', 'qty-error', '');
    updateTicketPreview();
  }

  /* Sizes the order from available cash (BUY) or sellable shares (SELL), flooring to 0.01. */
  function applyPctPreset(pct) {
    if (!(pct > 0)) return;
    var side = getChecked('side');
    var type = getChecked('type');
    var sym = state.selected;
    var qty = 0;
    if (side === 'BUY') {
      var refPx = state.market.tickers[sym].price;
      if (type === 'LIMIT') {
        var lim = parsedLimit('LIMIT');
        if (lim === null) {
          setFieldError('limit-input', 'limit-error', 'Enter a limit price of at least $0.01 to size this order.');
          focusQuietly($('limit-input'));
          return;
        }
        refPx = lim;
      }
      var budget = (DATA.availCash(state.portfolio) * pct) / 100;
      qty = Math.floor((budget / refPx) * 100 + 1e-9) / 100;
    } else {
      var sellable = DATA.availQty(state.portfolio, sym);
      qty = Math.floor((sellable * pct / 100) * 100 + 1e-9) / 100;
    }
    qty = Math.max(0, DATA.round2(qty));
    $('qty-input').value = DATA.formatQty(qty);
    setFieldError('qty-input', 'qty-error', '');
    updateTicketPreview();
  }

  function handleSubmit(e) {
    e.preventDefault();
    clearFormErrors();
    var input = {
      ticker: state.selected,
      side: getChecked('side'),
      type: getChecked('type'),
      qty: $('qty-input').value,
      limit: $('limit-input').value
    };
    var res = DATA.validateOrder(state.portfolio, state.market, input);
    if (!res.ok) {
      if (res.code === 'LIMIT') {
        setFieldError('limit-input', 'limit-error', res.error);
        focusQuietly($('limit-input'));
      } else if (res.code === 'QTY' || res.code === 'CASH' || res.code === 'SELL_QTY' || res.code === 'NO_POSITION') {
        setFieldError('qty-input', 'qty-error', res.error);
        focusQuietly($('qty-input'));
      } else {
        var fe = $('form-error');
        fe.textContent = res.error;
        fe.hidden = false;
      }
      return;
    }

    var at = DATA.timeLabelForTick(state.market.tick);
    var placed = DATA.placeOrder(state.portfolio, state.market, res.order, at);
    if (placed.status === 'FILLED') {
      var entry = placed.entry;
      var kind = entry.type === 'MARKET' ? 'Market' : 'Limit';
      if (entry.side === 'BUY') {
        setFeedback('success',
          '<strong>Order ' + esc(entry.orderId) + ' filled</strong> · ' +
          esc('Bought ' + DATA.formatQty(entry.qty) + ' ' + entry.ticker + ' at ' + fmtMoney(entry.price) + ' (' + kind + ').') +
          ' Position added to portfolio. Price locked at simulated close.');
      } else {
        var left = DATA.positionOf(state.portfolio, entry.ticker).qty;
        var posCopy = left === 0 ? 'Position removed from portfolio.' : 'Position reduced in portfolio.';
        setFeedback('success',
          '<strong>Order ' + esc(entry.orderId) + ' filled</strong> · ' +
          esc('Sold ' + DATA.formatQty(entry.qty) + ' ' + entry.ticker + ' at ' + fmtMoney(entry.price) + ' (' + kind + ').') +
          ' ' + posCopy + ' Proceeds updated to cash balance.');
      }
    } else {
      var o = placed.order;
      var verb = o.side === 'BUY' ? 'Limit buy' : 'Limit sell';
      var reserveText = o.side === 'BUY'
        ? fmtMoney(DATA.round2(o.qty * o.limitPx)) + ' of cash is reserved'
        : DATA.formatQty(o.qty) + ' ' + o.ticker + ' shares are reserved';
      setFeedback('info',
        '<strong>Order ' + esc(o.id) + ' queued</strong> · ' +
        esc(verb + ' ' + DATA.formatQty(o.qty) + ' ' + o.ticker + ' @ ' + fmtMoney(o.limitPx) + '.') +
        ' ' + esc(reserveText) + ' until the order fills or is canceled.');
    }
    saveState();
    renderAll();
  }

  function cancelLimitOrder(id) {
    var removed = DATA.cancelOrder(state.portfolio, id);
    if (!removed) return;
    var released = removed.side === 'BUY'
      ? fmtMoney(DATA.round2(removed.qty * removed.limitPx)) + ' returned to available cash'
      : DATA.formatQty(removed.qty) + ' ' + removed.ticker + ' shares released back to available shares';
    setFeedback('info', '<strong>Order ' + esc(removed.id) + ' canceled</strong> · ' + esc(released) + '.');
    saveState();
    renderAll();
  }

  /* ------------------------------------------------------------------ *
   * Actions: account reset (inline two-step confirm, never window.confirm)
   * ------------------------------------------------------------------ */

  function openResetConfirm() {
    $('reset-confirm').hidden = false;
    $('reset-btn').setAttribute('aria-expanded', 'true');
    focusQuietly($('reset-confirm-cancel'));
  }

  function closeResetConfirm(refocus) {
    $('reset-confirm').hidden = true;
    $('reset-btn').setAttribute('aria-expanded', 'false');
    if (refocus) focusQuietly($('reset-btn'));
  }

  function resetTicketForm() {
    $('side-buy').checked = true;
    $('type-market').checked = true;
    $('qty-input').value = DEFAULT_QTY;
    $('limit-input').value = '';
    $('limit-field').hidden = true;
    clearFormErrors();
  }

  function doReset() {
    state.market = DATA.createMarket();
    state.portfolio = DATA.emptyPortfolio();
    state.selected = 'NOVA';
    state.timeframe = '1D';
    state.filter = '';
    state.chartIndex = null;
    state.chartMode = null;
    $('watchlist-search').value = '';
    $('chart-sr-summary').textContent = '';
    resetTicketForm();
    closeResetConfirm(false);
    setFeedback('info', '<strong>Account reset</strong> · $100,000.00 paper cash restored. Positions, open limit orders, trade ledger, and equity curve cleared; the simulated market restarted at Tick 24.');
    saveState();
    renderAll();
    focusQuietly($('reset-btn'));
  }

  /* ------------------------------------------------------------------ *
   * Chart crosshair input helpers
   * ------------------------------------------------------------------ */

  function chartIndexFromPointer(e) {
    var g = state.chartGeom;
    if (!g) return null;
    var rect = $('price-chart').getBoundingClientRect();
    if (!(rect.width > 0) || !(rect.height > 0)) return null;
    var px = (e.clientX - rect.left) * (g.W / rect.width);
    var ratio = (px - g.padL) / g.plotW;
    var idx = Math.round(ratio * (g.pts.length - 1));
    return Math.max(0, Math.min(g.pts.length - 1, idx));
  }

  /* ------------------------------------------------------------------ *
   * Event wiring
   * ------------------------------------------------------------------ */

  function bindEvents() {
    $('theme-toggle').addEventListener('click', function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      saveState();
    });
    $('tick-toggle').addEventListener('click', function () {
      setTickAuto(!state.tickAuto);
    });
    $('tick-step').addEventListener('click', function () {
      advanceTick(true);
    });

    $('watchlist').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('.watch-row') : null;
      if (btn) selectTicker(btn.getAttribute('data-sym'));
    });
    var search = $('watchlist-search');
    var onSearch = function () {
      state.filter = search.value || '';
      renderWatchlist();
    };
    search.addEventListener('input', onSearch);
    search.addEventListener('search', onSearch);
    $('watchlist-clear').addEventListener('click', function () {
      state.filter = '';
      search.value = '';
      renderWatchlist();
      focusQuietly(search);
    });

    // Chart tabs (roving tabindex, automatic activation)
    var tabs = Array.prototype.slice.call(document.querySelectorAll('.chart-tab'));
    var tablist = document.querySelector('.chart-tabs');
    tablist.addEventListener('click', function (e) {
      var tab = e.target.closest ? e.target.closest('.chart-tab') : null;
      if (tab) selectTimeframe(tab.getAttribute('data-tf'), false);
    });
    tablist.addEventListener('keydown', function (e) {
      var idx = tabs.indexOf(document.activeElement);
      if (idx === -1) return;
      var next = null;
      if (e.key === 'ArrowRight') next = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') next = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = tabs.length - 1;
      else if (e.key === 'Enter' || e.key === ' ') next = idx;
      else return;
      e.preventDefault();
      selectTimeframe(tabs[next].getAttribute('data-tf'), true);
    });

    // Chart crosshair (pointer + keyboard focus)
    var wrap = $('price-chart');
    wrap.addEventListener('pointermove', function (e) {
      if (!state.chartGeom) return;
      var idx = chartIndexFromPointer(e);
      if (idx === null) return;
      state.chartMode = 'pointer';
      if (idx !== state.chartIndex) {
        state.chartIndex = idx;
        updateCrosshair();
      }
    });
    wrap.addEventListener('pointerdown', function (e) {
      if (!state.chartGeom) return;
      var idx = chartIndexFromPointer(e);
      if (idx === null) return;
      state.chartMode = 'pointer';
      state.chartIndex = idx;
      updateCrosshair();
    });
    wrap.addEventListener('pointerleave', function () {
      if (state.chartMode === 'pointer') {
        state.chartIndex = null;
        updateCrosshair();
      }
    });
    wrap.addEventListener('focus', function () {
      if (!state.chartGeom) return;
      if (state.chartMode === 'pointer') return;
      state.chartMode = 'key';
      if (state.chartIndex === null) state.chartIndex = state.chartGeom.pts.length - 1;
      updateCrosshair();
      announceChartPoint();
    });
    wrap.addEventListener('blur', function () {
      state.chartMode = null;
      state.chartIndex = null;
      updateCrosshair();
    });
    wrap.addEventListener('keydown', function (e) {
      var g = state.chartGeom;
      if (!g) return;
      var len = g.pts.length;
      var idx = state.chartIndex;
      if (e.key === 'ArrowLeft') idx = idx === null ? len - 1 : Math.max(0, idx - 1);
      else if (e.key === 'ArrowRight') idx = idx === null ? len - 1 : Math.min(len - 1, idx + 1);
      else if (e.key === 'Home') idx = 0;
      else if (e.key === 'End') idx = len - 1;
      else if (e.key === 'Escape') {
        state.chartIndex = null;
        updateCrosshair();
        return;
      } else {
        return;
      }
      e.preventDefault();
      state.chartMode = 'key';
      state.chartIndex = idx;
      updateCrosshair();
      announceChartPoint();
    });

    // Holdings: click a row or its ticker button to select the ticker
    $('holdings-body').addEventListener('click', function (e) {
      var row = e.target.closest ? e.target.closest('tr[data-sym]') : null;
      if (row) selectTicker(row.getAttribute('data-sym'));
    });

    // Order ticket
    var form = $('order-form');
    form.addEventListener('submit', handleSubmit);
    form.addEventListener('change', function (e) {
      if (e.target.name === 'side') {
        clearFormErrors();
        updateTicketPreview();
      } else if (e.target.name === 'type') {
        onTypeChange();
        updateTicketPreview();
      }
    });
    form.addEventListener('input', function (e) {
      if (e.target.id === 'qty-input') {
        setFieldError('qty-input', 'qty-error', '');
        updateTicketPreview();
      } else if (e.target.id === 'limit-input') {
        setFieldError('limit-input', 'limit-error', '');
        updateTicketPreview();
      }
    });
    form.addEventListener('click', function (e) {
      var chip = e.target.closest ? e.target.closest('button[data-qty], button[data-pct]') : null;
      if (!chip) return;
      if (chip.hasAttribute('data-qty')) setQtyPreset(chip.getAttribute('data-qty'));
      else applyPctPreset(Number(chip.getAttribute('data-pct')));
    });

    // Open limit orders: cancel
    $('orders-list').addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('[data-cancel-id]') : null;
      if (btn) cancelLimitOrder(btn.getAttribute('data-cancel-id'));
    });

    // Reset flow
    $('reset-btn').addEventListener('click', openResetConfirm);
    $('reset-confirm-cancel').addEventListener('click', function () {
      closeResetConfirm(true);
    });
    $('reset-confirm-yes').addEventListener('click', doReset);
    $('reset-confirm').addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeResetConfirm(true);
      }
    });

    // Re-render charts on resize only when the measured width changes
    window.addEventListener('resize', debounce(function () {
      if (!state.market) return;
      var pw = Math.max(280, Math.min(900, Math.floor($('price-chart').clientWidth || 720)));
      if (pw !== state.chartWidth) renderPriceChart();
      var ew = Math.max(260, Math.min(900, Math.floor(($('equity-chart').clientWidth || 600) - 10)));
      if (ew !== state.equityWidth) renderEquityChart();
    }, 120));

    window.addEventListener('pagehide', function () {
      saveState();
    });
  }

  /* ------------------------------------------------------------------ *
   * Startup
   * ------------------------------------------------------------------ */

  function init() {
    var saved = loadPersisted();
    state.theme = saved ? saved.theme : 'dark';
    applyTheme(state.theme);

    state.market = DATA.createMarket();
    state.portfolio = DATA.emptyPortfolio();
    state.selected = 'NOVA';
    state.timeframe = '1D';

    if (saved) {
      for (var t = DATA.TICKS_PER_DAY; t < saved.marketTick; t++) DATA.stepMarket(state.market);
      var summary = DATA.computeSummary(saved.portfolio, state.market);
      if (summary.drift === 0) {
        state.portfolio = saved.portfolio;
        state.selected = saved.selected;
        state.timeframe = saved.timeframe;
      } else {
        showNotice('Your saved session failed its P&L consistency check (drift ' + fmtSignedMoney(summary.drift) + '), so a fresh $100,000.00 paper account was started.');
      }
    }

    bindEvents();
    renderAll();
    saveState();

    if (prefersReducedMotion()) {
      setTickAuto(false);
      $('tick-status').title = 'Auto ticks paused for reduced motion — use +1 Tick or Start Ticks (simulated)';
    } else {
      setTickAuto(true);
    }
  }

  try {
    if (!DATA || typeof DATA.createMarket !== 'function' || typeof DATA.validateOrder !== 'function') {
      showNotice('SimPulse could not load its simulated market engine (mock-data.js). Reload the page to try again.');
    } else {
      init();
    }
  } catch (err) {
    showNotice('SimPulse hit an unexpected startup error, so the simulated market is unavailable. Reload the page to try again.');
    if (window.console && typeof window.console.error === 'function') window.console.error('SimPulse startup error:', err);
  }
})();
