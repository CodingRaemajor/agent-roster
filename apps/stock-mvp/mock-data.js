/*
 * SimPulse — mock-data.js
 * Deterministic, zero-dependency synthetic market engine + paper-trading math.
 *
 * Implements runs/2026-12-29-stock-mvp/01-analyst.md:
 *   - INITIAL_CASH = 100000.00, SEED = 20261229, round2(), mulberry32()
 *   - 8 synthetic tickers; shared PRNG stepped 24 ticks per ticker in table order
 *   - Average cost basis, zero-drift P&L, availCash/availQty limit-order reserves
 *   - 120-point equity curve cap; deterministic 1D/1W/1M/1Y series
 *
 * Browser: exposes window.SIMPULSE_DATA (plain <script src="mock-data.js">).
 * Node:    module.exports = ... (for unit checks; never touches the DOM).
 */
(function () {
  'use strict';

  /* ------------------------------------------------------------------ *
   * Constants
   * ------------------------------------------------------------------ */

  var INITIAL_CASH = 100000.0;
  var SEED = 20261229;
  var TICKS_PER_DAY = 24;
  var EQUITY_CURVE_CAP = 120;
  var SESSION_DATE = '2026-12-29';
  var MIN_PRICE = 0.01;
  var MIN_QTY = 0.01;

  /* Synthetic universe — names, sectors, start prices and daily vol (%) from 01-analyst.md. */
  var TICKERS = [
    { sym: 'NOVA', name: 'NovaGrid Cloud Corp (Mock)', sector: 'Cloud', startPx: 184.5, volPct: 2.4 },
    { sym: 'AERO', name: 'AeroLift Transit Inc (Mock)', sector: 'Aerospace', startPx: 142.2, volPct: 2.1 },
    { sym: 'GRID', name: 'GridSpan Power Co (Mock)', sector: 'Utilities', startPx: 68.4, volPct: 1.2 },
    { sym: 'KAI', name: 'KaiGenix Bio Ltd (Mock)', sector: 'Biotech', startPx: 96.8, volPct: 3.5 },
    { sym: 'LUNA', name: 'LunaLink Relay Inc (Mock)', sector: 'Comms', startPx: 54.1, volPct: 2.8 },
    { sym: 'MINT', name: 'MintFlow Pay Corp (Mock)', sector: 'FinTech', startPx: 118.6, volPct: 1.9 },
    { sym: 'SOLR', name: 'SolrArray Storage Co (Mock)', sector: 'CleanTech', startPx: 43.75, volPct: 3.1 },
    { sym: 'VECT', name: 'VectMotion Robotics (Mock)', sector: 'Robotics', startPx: 248.0, volPct: 2.6 }
  ];

  var TICKER_MAP = {};
  TICKERS.forEach(function (def) {
    TICKER_MAP[def.sym] = def;
  });

  /* ------------------------------------------------------------------ *
   * Numeric primitives (exact spec formulas)
   * ------------------------------------------------------------------ */

  /* round2(x) = (sign(x) * round((|x| + 1e-12) * 100) / 100) || 0 — never returns -0 or NaN. */
  function round2(x) {
    return (Math.sign(x) * Math.round((Math.abs(x) + 1e-12) * 100) / 100) || 0;
  }

  /* Deterministic 32-bit PRNG returning floats in [0, 1). */
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function pctChange(cur, ref) {
    if (!(ref > 0)) return 0;
    return round2(((cur - ref) / ref) * 100);
  }

  /* One seeded tick step: z = (u1 + u2 - 1) * sqrt(6), P' = max(0.01, round2(P * (1 + vol/sqrt(24) * z))). */
  function nextPrice(price, volPct, rng) {
    var u1 = rng();
    var u2 = rng();
    var z = (u1 + u2 - 1) * Math.sqrt(6);
    var factor = 1 + (volPct / 100 / Math.sqrt(TICKS_PER_DAY)) * z;
    return Math.max(MIN_PRICE, round2(price * factor));
  }

  /* ------------------------------------------------------------------ *
   * Formatting helpers (shared with the UI for consistent money text)
   * ------------------------------------------------------------------ */

  function formatMoney(n) {
    if (!Number.isFinite(n)) return '$0.00';
    var sign = n < 0 ? '-' : '';
    var fixed = Math.abs(n).toFixed(2);
    var parts = fixed.split('.');
    return sign + '$' + parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',') + '.' + parts[1];
  }

  function formatQty(n) {
    if (!Number.isFinite(n)) return '0';
    var fixed = round2(n).toFixed(2);
    return fixed.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
  }

  /* Synthetic order IDs: ORD-0001, ORD-0002, ... shared by open orders and ledger fills. */
  function formatOrderId(seq) {
    return 'ORD-' + String(seq).padStart(4, '0');
  }

  /* ------------------------------------------------------------------ *
   * Deterministic historical series (1W / 1M / 1Y) anchored at today's open
   * ------------------------------------------------------------------ */

  var DAY_MS = 86400000;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function utcDate(y, m, d) {
    return new Date(Date.UTC(y, m, d));
  }

  function addDays(date, n) {
    return new Date(date.getTime() + n * DAY_MS);
  }

  function isWeekend(date) {
    var wd = date.getUTCDay();
    return wd === 0 || wd === 6;
  }

  function parseIsoDate(iso) {
    var parts = iso.split('-').map(Number);
    return utcDate(parts[0], parts[1] - 1, parts[2]);
  }

  function fmtMonthDay(date) {
    return MONTHS[date.getUTCMonth()] + ' ' + date.getUTCDate();
  }

  function fmtMonthDayYear(date) {
    var yy = String(date.getUTCFullYear()).slice(-2);
    return MONTHS[date.getUTCMonth()] + ' ' + date.getUTCDate() + " '" + yy;
  }

  /* `count` business days strictly before `anchor`, returned oldest -> newest. */
  function businessDaysBefore(anchor, count) {
    var out = [];
    var d = addDays(anchor, -1);
    while (out.length < count) {
      if (!isWeekend(d)) out.push(d);
      d = addDays(d, -1);
    }
    return out.reverse();
  }

  /* Build the label sets once (identical dates for every ticker). */
  function buildLabelSets() {
    var anchor = parseIsoDate(SESSION_DATE);

    var weekDates = businessDaysBefore(anchor, 5);
    weekDates.push(anchor);

    var monthDates = businessDaysBefore(anchor, 22);
    monthDates.push(anchor);

    var yearDates = [];
    for (var k = 52; k >= 1; k--) yearDates.push(addDays(anchor, -7 * k));
    yearDates.push(anchor);

    return {
      '1W': weekDates.map(fmtMonthDay),
      '1M': monthDates.map(fmtMonthDay),
      '1Y': yearDates.map(fmtMonthDayYear)
    };
  }

  var LABEL_SETS = buildLabelSets();

  function seedFor(tickerIndex, salt) {
    return (SEED ^ Math.imul(tickerIndex + 1, 0x9E3779B9) ^ Math.imul(salt, 0x85EBCA6B)) >>> 0;
  }

  /*
   * Backward random walk anchored on `anchorPx` (today's open):
   * prices[n] = anchorPx; prices[k] = round2(prices[k+1] / (1 + sigma * z)).
   * Labels must have the anchor as their last element.
   */
  function buildHistoricalSeries(anchorPx, labels, sigmaPerStep, rng) {
    var n = labels.length - 1;
    var prices = new Array(n + 1);
    var p = round2(anchorPx);
    prices[n] = p;
    for (var k = n - 1; k >= 0; k--) {
      var z = (rng() + rng() - 1) * Math.sqrt(6);
      var factor = Math.max(0.25, 1 + sigmaPerStep * z);
      p = Math.max(MIN_PRICE, round2(p / factor));
      prices[k] = p;
    }
    var out = new Array(n + 1);
    for (var i = 0; i <= n; i++) out[i] = { t: labels[i], p: prices[i] };
    return out;
  }

  function buildHistoriesForTicker(def, tickerIndex) {
    var daily = def.volPct / 100;
    var weekly = daily * Math.sqrt(5);
    return {
      '1W': buildHistoricalSeries(def.startPx, LABEL_SETS['1W'], daily, mulberry32(seedFor(tickerIndex, 1))),
      '1M': buildHistoricalSeries(def.startPx, LABEL_SETS['1M'], daily, mulberry32(seedFor(tickerIndex, 2))),
      '1Y': buildHistoricalSeries(def.startPx, LABEL_SETS['1Y'], weekly, mulberry32(seedFor(tickerIndex, 3)))
    };
  }

  /* ------------------------------------------------------------------ *
   * Session clock labels (1D)
   * ------------------------------------------------------------------ */

  function fmtClock(totalMinutes) {
    var m = ((totalMinutes % 1440) + 1440) % 1440;
    var hh = Math.floor(m / 60);
    var mm = m % 60;
    return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
  }

  /* Ticks 0..24 map 09:30 -> 16:00 (390 market minutes). Later ticks are 16-minute after-hours steps. */
  function timeLabelForTick(i) {
    if (i <= TICKS_PER_DAY) {
      var minutes = 570 + Math.round((i * 390) / TICKS_PER_DAY);
      return fmtClock(Math.min(minutes, 960));
    }
    return fmtClock(960 + (i - TICKS_PER_DAY) * 16);
  }

  /* ------------------------------------------------------------------ *
   * Market state
   * ------------------------------------------------------------------ */

  /*
   * Creates the opening market: one shared mulberry32(SEED) stream, each ticker
   * stepped 24 ticks in table order from its start price (P_0 = openPx) to P_24.
   */
  function createMarket() {
    var rng = mulberry32(SEED);
    var tickers = {};
    var order = [];

    for (var idx = 0; idx < TICKERS.length; idx++) {
      var def = TICKERS[idx];
      var p = round2(def.startPx);
      var series1D = [{ t: timeLabelForTick(0), p: p }];
      for (var i = 1; i <= TICKS_PER_DAY; i++) {
        p = nextPrice(p, def.volPct, rng);
        series1D.push({ t: timeLabelForTick(i), p: p });
      }
      var hist = buildHistoriesForTicker(def, idx);
      tickers[def.sym] = {
        sym: def.sym,
        name: def.name,
        sector: def.sector,
        volPct: def.volPct,
        startPx: round2(def.startPx),
        openPx: round2(def.startPx),
        price: p,
        dayChgPct: pctChange(p, def.startPx),
        series: {
          '1D': series1D,
          '1W': hist['1W'],
          '1M': hist['1M'],
          '1Y': hist['1Y']
        }
      };
      order.push(def.sym);
    }

    return { tick: TICKS_PER_DAY, rng: rng, order: order, tickers: tickers };
  }

  /*
   * Advances the simulated market by one tick (mutates `market`).
   * Draws two PRNG values per ticker in table order, appends to each 1D series.
   */
  function stepMarket(market) {
    market.tick += 1;
    var label = timeLabelForTick(market.tick);
    var changes = {};
    for (var i = 0; i < market.order.length; i++) {
      var sym = market.order[i];
      var tk = market.tickers[sym];
      var next = nextPrice(tk.price, tk.volPct, market.rng);
      tk.price = next;
      tk.dayChgPct = pctChange(next, tk.openPx);
      tk.series['1D'].push({ t: label, p: next });
      changes[sym] = { price: next, dayChgPct: tk.dayChgPct };
    }
    return { tick: market.tick, label: label, changes: changes };
  }

  /* Returns a timeframe's point array for a ticker: tf in '1D' | '1W' | '1M' | '1Y'. */
  function getSeries(market, sym, tf) {
    var tk = market.tickers[sym];
    if (!tk || !Object.prototype.hasOwnProperty.call(tk.series, tf)) return [];
    return tk.series[tf];
  }

  /* ------------------------------------------------------------------ *
   * Portfolio state & pure accounting helpers
   * ------------------------------------------------------------------ */

  function emptyPortfolio() {
    return {
      cash: INITIAL_CASH,
      realized: 0,
      positions: {},
      orders: [],
      ledger: [],
      equityCurve: [{ t: 0, equity: INITIAL_CASH }],
      nextOrderSeq: 1
    };
  }

  function positionOf(portfolio, sym) {
    var pos = portfolio.positions[sym];
    if (!pos || !(pos.qty > 0)) return { qty: 0, totalCost: 0 };
    return { qty: pos.qty, totalCost: pos.totalCost };
  }

  /* Cash reserved by OPEN limit buys: sum(round2(qty * limitPx)). */
  function reservedCash(portfolio) {
    var total = 0;
    for (var i = 0; i < portfolio.orders.length; i++) {
      var o = portfolio.orders[i];
      if (o.side === 'BUY') total = round2(total + round2(o.qty * o.limitPx));
    }
    return total;
  }

  /* Shares reserved by OPEN limit sells of `sym`. */
  function reservedQty(portfolio, sym) {
    var total = 0;
    for (var i = 0; i < portfolio.orders.length; i++) {
      var o = portfolio.orders[i];
      if (o.side === 'SELL' && o.ticker === sym) total = round2(total + o.qty);
    }
    return total;
  }

  function availCash(portfolio) {
    return round2(portfolio.cash - reservedCash(portfolio));
  }

  function availQty(portfolio, sym) {
    return round2(positionOf(portfolio, sym).qty - reservedQty(portfolio, sym));
  }

  function marketValue(portfolio, market) {
    var total = 0;
    for (var i = 0; i < TICKERS.length; i++) {
      var sym = TICKERS[i].sym;
      var pos = portfolio.positions[sym];
      if (pos && pos.qty > 0 && market.tickers[sym]) {
        total = round2(total + round2(pos.qty * market.tickers[sym].price));
      }
    }
    return total;
  }

  function computeEquity(portfolio, market) {
    return round2(portfolio.cash + marketValue(portfolio, market));
  }

  /* Appends {t, equity} to the equity curve, capping history at EQUITY_CURVE_CAP points. */
  function recordEquity(portfolio, market, tick) {
    var point = { t: tick, equity: computeEquity(portfolio, market) };
    portfolio.equityCurve.push(point);
    while (portfolio.equityCurve.length > EQUITY_CURVE_CAP) portfolio.equityCurve.shift();
    return point;
  }

  /* ------------------------------------------------------------------ *
   * Order validation
   * ------------------------------------------------------------------ */

  function parsePositive(raw) {
    if (typeof raw === 'number') return raw;
    if (typeof raw === 'string' && raw.trim() !== '') return Number(raw.trim());
    return NaN;
  }

  /*
   * Validates an order ticket before any state change.
   * input: { ticker, side: 'BUY'|'SELL', type: 'MARKET'|'LIMIT', qty, limit }
   * Returns { ok: true, order } or { ok: false, code, error }.
   */
  function validateOrder(portfolio, market, input) {
    var raw = input && typeof input === 'object' ? input : {};

    var sym = typeof raw.ticker === 'string' ? raw.ticker.trim().toUpperCase() : '';
    if (!Object.prototype.hasOwnProperty.call(TICKER_MAP, sym) || !market.tickers[sym]) {
      return { ok: false, code: 'TICKER', error: 'Select a valid synthetic ticker.' };
    }

    var side = typeof raw.side === 'string' ? raw.side.trim().toUpperCase() : '';
    if (side !== 'BUY' && side !== 'SELL') {
      return { ok: false, code: 'SIDE', error: 'Choose Buy or Sell.' };
    }

    var type = typeof raw.type === 'string' ? raw.type.trim().toUpperCase() : '';
    if (type !== 'MARKET' && type !== 'LIMIT') {
      return { ok: false, code: 'TYPE', error: 'Choose Market or Limit.' };
    }

    var nQty = parsePositive(raw.qty);
    if (!Number.isFinite(nQty) || nQty <= 0) {
      return { ok: false, code: 'QTY', error: 'Enter a share quantity greater than 0 (minimum 0.01 shares).' };
    }
    var qty = round2(nQty);
    if (!Number.isFinite(qty) || qty < MIN_QTY) {
      return { ok: false, code: 'QTY', error: 'Quantity is too small. The minimum order is 0.01 shares.' };
    }

    var limitPx = null;
    if (type === 'LIMIT') {
      var nLim = parsePositive(raw.limit);
      if (!Number.isFinite(nLim) || nLim <= 0) {
        return { ok: false, code: 'LIMIT', error: 'Enter a limit price greater than 0 (minimum $0.01).' };
      }
      limitPx = round2(nLim);
      if (!Number.isFinite(limitPx) || limitPx < MIN_PRICE) {
        return { ok: false, code: 'LIMIT', error: 'Limit price is too small. The minimum is $0.01.' };
      }
    }

    var tk = market.tickers[sym];
    var curPx = tk.price;
    var refPx = type === 'MARKET' ? curPx : limitPx;
    var estTotal = round2(qty * refPx);

    if (side === 'BUY') {
      var available = availCash(portfolio);
      if (!Number.isFinite(estTotal)) {
        return { ok: false, code: 'CASH', error: 'Order total is too large to process. Reduce the quantity.' };
      }
      if (estTotal > available) {
        return {
          ok: false,
          code: 'CASH',
          error: 'Insufficient available cash. This order needs ' + formatMoney(estTotal) + ' but only ' + formatMoney(available) + ' is available.',
          need: estTotal,
          available: available
        };
      }
    } else {
      var pos = positionOf(portfolio, sym);
      var sellable = availQty(portfolio, sym);
      if (!(pos.qty > 0)) {
        return { ok: false, code: 'NO_POSITION', error: 'You do not own any ' + sym + ' shares to sell. Short selling is disabled.' };
      }
      if (qty > sellable) {
        var extra = sellable < pos.qty ? ' Open limit sells reserve the rest.' : '';
        return {
          ok: false,
          code: 'SELL_QTY',
          error: 'You can sell at most ' + formatQty(sellable) + ' ' + sym + ' shares.' + extra,
          available: sellable
        };
      }
    }

    return {
      ok: true,
      order: {
        ticker: sym,
        side: side,
        type: type,
        qty: qty,
        limitPx: limitPx,
        curPx: curPx,
        estTotal: estTotal
      }
    };
  }

  /* ------------------------------------------------------------------ *
   * Fills, limit queue, equity curve
   * ------------------------------------------------------------------ */

  /*
   * Executes a fill immediately at `price` (average-cost basis, zero-drift):
   *   BUY : cost = round2(q*px); totalCost += cost; cash -= cost
   *   SELL: proceeds = round2(q*px); costSold = q===qty ? totalCost : round2(totalCost*q/qty);
   *         realizedDelta = round2(proceeds - costSold); cash += proceeds
   * Appends a ledger entry and an equity-curve point.
   */
  function executeFill(portfolio, market, fill) {
    var sym = fill.ticker;
    var side = fill.side;
    var qty = round2(fill.qty);
    var price = round2(fill.price);
    var tick = fill.tick === undefined ? market.tick : fill.tick;
    var pos = positionOf(portfolio, sym);
    var total = round2(qty * price);
    var realizedDelta = 0;

    if (side === 'BUY') {
      if (!Number.isFinite(total) || total > portfolio.cash + 1e-9) {
        throw new Error('BUY fill exceeds available cash');
      }
      var nextQty = round2(pos.qty + qty);
      var nextCost = round2(pos.totalCost + total);
      portfolio.cash = round2(portfolio.cash - total);
      portfolio.positions[sym] = { qty: nextQty, totalCost: nextCost };
    } else if (side === 'SELL') {
      if (!(pos.qty > 0) || qty > pos.qty) {
        throw new Error('SELL fill exceeds held quantity');
      }
      var costSold = qty === pos.qty ? pos.totalCost : round2(pos.totalCost * (qty / pos.qty));
      realizedDelta = round2(total - costSold);
      portfolio.realized = round2(portfolio.realized + realizedDelta);
      var remainingQty = round2(pos.qty - qty);
      portfolio.cash = round2(portfolio.cash + total);
      if (remainingQty === 0) {
        delete portfolio.positions[sym];
      } else {
        portfolio.positions[sym] = { qty: remainingQty, totalCost: round2(pos.totalCost - costSold) };
      }
    } else {
      throw new Error('Unknown fill side: ' + String(side));
    }

    var orderId = fill.orderId || formatOrderId(portfolio.nextOrderSeq++);
    var entry = {
      id: orderId,
      orderId: orderId,
      at: fill.at || '',
      tick: tick,
      ticker: sym,
      side: side,
      type: fill.type,
      qty: qty,
      price: price,
      total: total,
      realizedDelta: realizedDelta
    };
    portfolio.ledger.push(entry);
    recordEquity(portfolio, market, tick);
    return entry;
  }

  /*
   * Places a validated order:
   *   MARKET      -> fills immediately at curPx.
   *   LIMIT BUY   -> fills at curPx if curPx <= limitPx, else rests OPEN.
   *   LIMIT SELL  -> fills at curPx if curPx >= limitPx, else rests OPEN.
   * Returns { status: 'FILLED', entry } or { status: 'OPEN', order }.
   */
  function placeOrder(portfolio, market, order, atLabel) {
    var curPx = market.tickers[order.ticker].price;
    var orderId = formatOrderId(portfolio.nextOrderSeq++);
    if (order.type === 'MARKET') {
      var entry = executeFill(portfolio, market, {
        orderId: orderId,
        ticker: order.ticker,
        side: order.side,
        type: 'MARKET',
        qty: order.qty,
        price: curPx,
        at: atLabel || ''
      });
      return { status: 'FILLED', entry: entry };
    }

    var crosses = order.side === 'BUY' ? curPx <= order.limitPx : curPx >= order.limitPx;
    if (crosses) {
      var fill = executeFill(portfolio, market, {
        orderId: orderId,
        ticker: order.ticker,
        side: order.side,
        type: 'LIMIT',
        qty: order.qty,
        price: curPx,
        at: atLabel || ''
      });
      return { status: 'FILLED', entry: fill };
    }

    var openOrder = {
      id: orderId,
      orderId: orderId,
      ticker: order.ticker,
      side: order.side,
      type: 'LIMIT',
      qty: order.qty,
      limitPx: order.limitPx,
      placedTick: market.tick,
      placedAt: atLabel || ''
    };
    portfolio.orders.push(openOrder);
    return { status: 'OPEN', order: openOrder };
  }

  /*
   * After a market tick, fills every OPEN limit order whose limit is crossed at the
   * current price and keeps the rest queued. Returns [{ order, entry }, ...].
   */
  function processLimitOrders(portfolio, market, atLabel) {
    var fills = [];
    var remaining = [];
    for (var i = 0; i < portfolio.orders.length; i++) {
      var o = portfolio.orders[i];
      var px = market.tickers[o.ticker].price;
      var triggered = o.side === 'BUY' ? px <= o.limitPx : px >= o.limitPx;
      if (triggered) {
        var entry = executeFill(portfolio, market, {
          orderId: o.orderId || o.id,
          ticker: o.ticker,
          side: o.side,
          type: 'LIMIT',
          qty: o.qty,
          price: px,
          at: atLabel || o.placedAt || ''
        });
        fills.push({ order: o, entry: entry });
      } else {
        remaining.push(o);
      }
    }
    portfolio.orders = remaining;
    return fills;
  }

  /* Cancels an OPEN limit order (releases its availCash / availQty reserve). Returns it or null. */
  function cancelOrder(portfolio, id) {
    for (var i = 0; i < portfolio.orders.length; i++) {
      var o = portfolio.orders[i];
      if (o.id === id || o.orderId === id) {
        return portfolio.orders.splice(i, 1)[0];
      }
    }
    return null;
  }

  /* ------------------------------------------------------------------ *
   * Portfolio summary (rows, P&L, allocation %, conservation drift)
   * ------------------------------------------------------------------ */

  function computeSummary(portfolio, market) {
    var rows = [];
    var invested = 0;
    var unrealizedTotal = 0;
    var allocPositions = 0;

    for (var i = 0; i < TICKERS.length; i++) {
      var sym = TICKERS[i].sym;
      var pos = positionOf(portfolio, sym);
      if (!(pos.qty > 0)) continue;
      var tk = market.tickers[sym];
      var price = tk.price;
      var mktVal = round2(pos.qty * price);
      var unrealized = round2(mktVal - pos.totalCost);
      var unrealizedPct = pos.totalCost > 0 ? round2((unrealized / pos.totalCost) * 100) : 0;
      var avgCost = round2(pos.totalCost / pos.qty);
      invested = round2(invested + mktVal);
      unrealizedTotal = round2(unrealizedTotal + unrealized);
      rows.push({
        sym: sym,
        name: tk.name,
        sector: tk.sector,
        qty: pos.qty,
        avgCost: avgCost,
        totalCost: pos.totalCost,
        price: price,
        dayChgPct: tk.dayChgPct,
        mktVal: mktVal,
        unrealized: unrealized,
        unrealizedPct: unrealizedPct,
        allocPct: 0
      });
    }

    var equity = round2(portfolio.cash + invested);
    for (var j = 0; j < rows.length; j++) {
      rows[j].allocPct = equity > 0 ? round2((rows[j].mktVal / equity) * 100) : 0;
      allocPositions = round2(allocPositions + rows[j].allocPct);
    }

    var cashPct = equity > 0 ? round2((portfolio.cash / equity) * 100) : 0;
    var totalReturn = round2(equity - INITIAL_CASH);
    var totalRetPct = round2(((equity - INITIAL_CASH) / INITIAL_CASH) * 100);
    var drift = round2(totalReturn - round2(portfolio.realized + unrealizedTotal));

    return {
      equity: equity,
      invested: invested,
      cash: portfolio.cash,
      reservedCash: reservedCash(portfolio),
      availCash: availCash(portfolio),
      realized: portfolio.realized,
      unrealized: unrealizedTotal,
      totalReturn: totalReturn,
      totalRetPct: totalRetPct,
      drift: drift,
      cashPct: cashPct,
      allocSum: round2(cashPct + allocPositions),
      rows: rows
    };
  }

  /* ------------------------------------------------------------------ *
   * Export (browser global + CommonJS)
   * ------------------------------------------------------------------ */

  var api = {
    INITIAL_CASH: INITIAL_CASH,
    SEED: SEED,
    TICKS_PER_DAY: TICKS_PER_DAY,
    EQUITY_CURVE_CAP: EQUITY_CURVE_CAP,
    SESSION_DATE: SESSION_DATE,
    TICKERS: TICKERS,
    TICKER_MAP: TICKER_MAP,

    round2: round2,
    mulberry32: mulberry32,
    nextPrice: nextPrice,
    createMarket: createMarket,
    stepMarket: stepMarket,
    getSeries: getSeries,
    timeLabelForTick: timeLabelForTick,
    formatOrderId: formatOrderId,

    emptyPortfolio: emptyPortfolio,
    positionOf: positionOf,
    reservedCash: reservedCash,
    reservedQty: reservedQty,
    availCash: availCash,
    availQty: availQty,
    marketValue: marketValue,
    computeEquity: computeEquity,
    recordEquity: recordEquity,
    validateOrder: validateOrder,
    executeFill: executeFill,
    placeOrder: placeOrder,
    processLimitOrders: processLimitOrders,
    cancelOrder: cancelOrder,
    computeSummary: computeSummary,

    formatMoney: formatMoney,
    formatQty: formatQty
  };

  if (typeof module === 'object' && module && module.exports) {
    module.exports = api;
  }
  if (typeof window !== 'undefined') {
    window.SIMPULSE_DATA = api;
  }
})();
