const SUITS = ["S", "H", "D", "C"];
const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const SYMBOL = { S: "♠", H: "♥", D: "♦", C: "♣", NT: "NT" };
const RED = /* @__PURE__ */ new Set(["H", "D"]);
const isRed = (suit) => RED.has(suit);
const suitRuns = (text) => String(text ?? "").split(/([♥♦]+)/).filter(Boolean).map((t) => ({ text: t, red: /^[♥♦]/.test(t) }));
const rankLabel = (r) => r === "T" ? "10" : r;
function parseHand(text) {
  const parts = text.trim().split(".");
  if (parts.length !== 4) throw new Error(`bad hand: ${text}`);
  const hand = {};
  SUITS.forEach((s, i) => {
    hand[s] = parts[i].toUpperCase().replace(/10/g, "T").split("").filter(Boolean).sort((a, b) => RANKS.indexOf(a) - RANKS.indexOf(b));
  });
  return hand;
}
function parseDeal(pbn) {
  const m = /^([NESW]):(.+)$/.exec(pbn.trim());
  if (!m) throw new Error(`bad deal: ${pbn}`);
  const order = ["N", "E", "S", "W"];
  const start = order.indexOf(m[1]);
  const hands = m[2].trim().split(/\s+/);
  if (hands.length !== 4) throw new Error(`deal needs four hands: ${pbn}`);
  const deal = {};
  hands.forEach((h, i) => {
    deal[order[(start + i) % 4]] = parseHand(h);
  });
  return deal;
}
function withoutCards(hand, cards) {
  const gone = new Set(cards);
  const out = {};
  for (const s of SUITS) out[s] = hand[s].filter((r) => !gone.has(s + r));
  return out;
}
function suitOrder(hand, trump = null) {
  const present = ["S", "H", "C", "D"].filter((s) => hand[s].length);
  const perms = (a) => a.length < 2 ? [a] : a.flatMap((x, i) => perms(a.filter((_, j) => j !== i)).map((p) => [x, ...p]));
  let best = present;
  let bestScore = Infinity;
  for (const p of perms(present)) {
    if (trump && trump !== "NT" && present.includes(trump) && p[0] !== trump) continue;
    let clash = 0;
    for (let i = 1; i < p.length; i++) if (isRed(p[i]) === isRed(p[i - 1])) clash++;
    const tie = p.reduce((t, s, i) => t + "SHCD".indexOf(s) * 4 ** (3 - i), 0);
    const score = clash * 1e3 + tie;
    if (score < bestScore) {
      bestScore = score;
      best = p;
    }
  }
  return best;
}
function hcp(hand) {
  const v = { A: 4, K: 3, Q: 2, J: 1 };
  return SUITS.reduce((n, s) => n + hand[s].reduce((m, r) => m + (v[r] || 0), 0), 0);
}
const SEATS = ["N", "E", "S", "W"];
const SEAT_NAME = { N: "North", E: "East", S: "South", W: "West" };
const nextSeat = (s, k = 1) => SEATS[(SEATS.indexOf(s) + k + 4 * 8) % 4];
const partnerOf = (s) => nextSeat(s, 2);
const lhoOf = (s) => nextSeat(s, 1);
const rhoOf = (s) => nextSeat(s, 3);
const sideOf = (s) => s === "N" || s === "S" ? "ns" : "ew";
const anchorSeat = (viewer, orientation) => orientation === "viewer" ? viewer || "S" : "S";
function screenSeats(viewer, orientation) {
  const b = anchorSeat(viewer, orientation);
  return { bottom: b, left: lhoOf(b), top: partnerOf(b), right: rhoOf(b) };
}
function relation(viewer, seat) {
  if (!viewer) return null;
  if (seat === viewer) return "You";
  if (seat === partnerOf(viewer)) return "Partner";
  if (seat === lhoOf(viewer)) return "LHO";
  return "RHO";
}
function parseCall(call) {
  const c = String(call).toUpperCase().replace(/^PASS$/, "P").replace(/^DBL$/, "X").replace(/^RDBL$/, "XX");
  if (c === "P") return { call: "P", kind: "pass" };
  if (c === "X") return { call: "X", kind: "double" };
  if (c === "XX") return { call: "XX", kind: "redouble" };
  const m = /^([1-7])(C|D|H|S|NT|N)$/.exec(c);
  if (!m) throw new Error(`bad call: ${call}`);
  const strain = m[2] === "N" ? "NT" : m[2];
  return { call: m[1] + strain, kind: "bid", level: Number(m[1]), strain };
}
function seatedCalls(auction, dealer) {
  return auction.map((call, i) => ({ ...parseCall(call), seat: nextSeat(dealer, i), index: i }));
}
function isComplete(auction) {
  if (auction.length < 4) return false;
  const last3 = auction.slice(-3).map((c) => parseCall(c).kind);
  return last3.every((k) => k === "pass") && auction.length >= 4;
}
function finalContract(auction, dealer) {
  const calls = seatedCalls(auction, dealer);
  let lastBid = null;
  let doubled = 0;
  for (const c of calls) {
    if (c.kind === "bid") {
      lastBid = c;
      doubled = 0;
    } else if (c.kind === "double") doubled = 1;
    else if (c.kind === "redouble") doubled = 2;
  }
  if (!lastBid) return null;
  const side = sideOf(lastBid.seat);
  const declarer = calls.find((c) => c.kind === "bid" && c.strain === lastBid.strain && sideOf(c.seat) === side).seat;
  return { level: lastBid.level, strain: lastBid.strain, declarer, doubled };
}
function stacksBySeat(auction, dealer) {
  const out = Object.fromEntries(SEATS.map((s) => [s, []]));
  const calls = seatedCalls(auction, dealer);
  calls.forEach((c, i) => out[c.seat].push({ ...c, first: i === 0, latest: i === calls.length - 1 }));
  return out;
}
function auctionRows(auction, dealer, firstColumn = "W") {
  const cols = [firstColumn, nextSeat(firstColumn), nextSeat(firstColumn, 2), nextSeat(firstColumn, 3)];
  const lead = cols.indexOf(dealer);
  const cells = [...Array(lead).fill(null), ...seatedCalls(auction, dealer)];
  const rows = [];
  for (let i = 0; i < cells.length; i += 4) rows.push(cells.slice(i, i + 4));
  return { columns: cols, rows };
}
const beats = (a, b, led, trump) => {
  const [as, ar] = [a[0], a.slice(1)];
  const [bs, br] = [b[0], b.slice(1)];
  if (as === bs) return RANKS.indexOf(ar) < RANKS.indexOf(br);
  if (trump && trump !== "NT" && as === trump) return true;
  return false;
};
function replay(contract, played = []) {
  const trump = contract.strain;
  let leader = lhoOf(contract.declarer);
  const tricks = { ns: 0, ew: 0 };
  const completed = [];
  let current = { leader, plays: [] };
  const bySeat = { N: [], E: [], S: [], W: [] };
  for (const card of played) {
    const seat = nextSeat(current.leader, current.plays.length);
    current.plays.push({ seat, card });
    bySeat[seat].push(card);
    if (current.plays.length === 4) {
      const led = current.plays[0].card[0];
      let win = current.plays[0];
      for (const p of current.plays.slice(1)) if (beats(p.card, win.card, led, trump)) win = p;
      tricks[sideOf(win.seat)]++;
      completed.push({ ...current, winner: win.seat });
      current = { leader: win.seat, plays: [] };
    }
  }
  const next = nextSeat(current.leader, current.plays.length);
  return { tricks, completed, current, next, bySeat };
}
function remainingHands(deal, bySeat) {
  const out = {};
  for (const s of Object.keys(deal)) out[s] = withoutCards(deal[s], bySeat[s] || []);
  return out;
}
function targets(contract) {
  const make = contract.level + 6;
  const declarerSide = sideOf(contract.declarer);
  return {
    declarerSide,
    need: { [declarerSide]: make, [declarerSide === "ns" ? "ew" : "ns"]: 14 - make }
  };
}
function counterState(contract, tricks, viewerSide = "ns") {
  const { need } = targets(contract);
  const arm = (side) => ({ side, count: tricks[side], need: need[side], reached: tricks[side] >= need[side] });
  const them = viewerSide === "ns" ? "ew" : "ns";
  return { us: arm(viewerSide), them: arm(them) };
}
function resultText(contract, tricks, totalPlayed) {
  const { declarerSide, need } = targets(contract);
  const got = tricks[declarerSide];
  if (totalPlayed < 52) {
    if (got >= need[declarerSide]) return "Made";
    const other = declarerSide === "ns" ? "ew" : "ns";
    if (tricks[other] >= need[other]) return "Set";
    return null;
  }
  const diff = got - need[declarerSide];
  return diff >= 0 ? diff === 0 ? "Made" : `Made +${diff}` : `Down ${-diff}`;
}
function legalCards(hand, current) {
  const all = [];
  for (const s of ["S", "H", "D", "C"]) for (const r of hand[s]) all.push(s + r);
  if (!current || !current.plays.length || current.plays.length === 4) return all;
  const led = current.plays[0].card[0];
  const follow = all.filter((c) => c[0] === led);
  return follow.length ? follow : all;
}
function trickRows(contract, played = []) {
  const p = replay(contract, played);
  const run = { ns: 0, ew: 0 };
  const rows = p.completed.map((t, i) => {
    run[sideOf(t.winner)]++;
    return { n: i + 1, leader: t.leader, winner: t.winner, plays: t.plays, ns: run.ns, ew: run.ew };
  });
  if (p.current.plays.length) rows.push({ n: rows.length + 1, leader: p.current.leader, winner: null, plays: p.current.plays, ns: run.ns, ew: run.ew });
  return rows;
}
const LAYOUTS = {
  wide: { label: "Wide 16:9", w: 1600, h: 900, side: "right", panel: { compact: 420, reading: 600 } },
  standard: { label: "Standard 3:2", w: 1500, h: 1e3, side: "right", panel: { compact: 400, reading: 560 } },
  tall: { label: "Tall 3:4", w: 900, h: 1200, side: "bottom", panel: { compact: 320, reading: 480 } }
};
const CHROME_ROW_H = { wide: 60, standard: 64, tall: 96 };
function canvasFor(key, { panel = "compact", chrome = 0, tableRows = 0 } = {}) {
  const L = LAYOUTS[key];
  if (!L) throw new Error(`unknown layout: ${key}`);
  const top = (Number(chrome) || 0) * CHROME_ROW_H[key];
  const H2 = L.h - top;
  const base = { label: L.label, w: L.w, h: L.h, chrome: top ? { x: 0, y: 0, w: L.w, h: top, rowH: CHROME_ROW_H[key] } : null };
  if (panel === "none" || panel === false) return { ...base, table: { x: 0, y: top, w: L.w, h: H2 }, panel: null, corners: "table" };
  const size = L.panel[panel] ?? L.panel.compact;
  if (L.side === "right") {
    const ptop = top - (Number(tableRows) || 0) * CHROME_ROW_H[key];
    return { ...base, table: { x: 0, y: top, w: L.w - size, h: H2 }, panel: { x: L.w - size, y: ptop, w: size, h: L.h - ptop }, corners: "table" };
  }
  return { ...base, table: { x: 0, y: top, w: L.w, h: H2 - size }, panel: { x: 0, y: L.h - size, w: L.w, h: size }, corners: "panel" };
}
function fitScale(canvas, boxW, boxH = Infinity) {
  return Math.min(boxW / canvas.w, boxH / canvas.h);
}
function rectCanvas(w, h) {
  return { label: "tile", w, h, chrome: null, table: { x: 0, y: 0, w, h }, panel: null, corners: "table" };
}
function callFace(c) {
  if (c.kind === "pass") return { kind: "pass", lines: ["PASS"], vertical: true };
  if (c.kind === "double") return { kind: "double", lines: ["X"] };
  if (c.kind === "redouble") return { kind: "redouble", lines: ["X", "X"] };
  return { kind: "bid", lines: [String(c.level), SYMBOL[c.strain]], red: isRed(c.strain), nt: c.strain === "NT" };
}
function chipText(contract) {
  return { level: String(contract.level), strain: SYMBOL[contract.strain], red: isRed(contract.strain), nt: contract.strain === "NT", declarer: contract.declarer, doubled: ["", "X", "XX"][contract.doubled] };
}
function biddingBoxState(auction, dealer, chosen) {
  const calls = seatedCalls(auction, dealer);
  const lastBid = [...calls].reverse().find((c) => c.kind === "bid");
  const minLevel = lastBid ? lastBid.level + (lastBid.strain === "NT" ? 1 : 0) : 1;
  const level = chosen && chosen >= minLevel ? chosen : Math.min(7, minLevel);
  const order = ["C", "D", "H", "S", "NT"];
  const strains = order.map((s) => ({
    s,
    call: `${level}${s}`,
    symbol: SYMBOL[s],
    red: isRed(s),
    nt: s === "NT",
    level,
    off: lastBid && level === lastBid.level && order.indexOf(s) <= order.indexOf(lastBid.strain)
  }));
  const lastNonPass = [...calls].reverse().find((c) => c.kind !== "pass");
  const nextSeat2 = SEATS[(SEATS.indexOf(dealer) + calls.length) % 4];
  const canDouble = (lastNonPass == null ? void 0 : lastNonPass.kind) === "bid" && sideOf(lastNonPass.seat) !== sideOf(nextSeat2);
  const canRedouble = (lastNonPass == null ? void 0 : lastNonPass.kind) === "double" && sideOf(lastNonPass.seat) !== sideOf(nextSeat2);
  return { minLevel, level, levels: [1, 2, 3, 4, 5, 6, 7], strains, canDouble, canRedouble };
}
function ddTable(ddtricks, contract = null, par = null) {
  if (!ddtricks || ddtricks.length < 20) return null;
  const STR = ["NT", "S", "H", "D", "C"];
  const COLS = ["C", "D", "H", "S", "NT"];
  const at = (seat, strain) => parseInt(ddtricks[["N", "S", "E", "W"].indexOf(seat) * 5 + STR.indexOf(strain)], 16);
  const row = (seat) => COLS.map((s) => at(seat, s));
  const rows = [];
  for (const [a, b, pair] of [["N", "S", "NS"], ["E", "W", "EW"]]) {
    const ra = row(a);
    const rb = row(b);
    if (ra.every((v, i) => v === rb[i])) rows.push({ seat: pair, cells: ra });
    else rows.push({ seat: a, cells: ra }, { seat: b, cells: rb });
  }
  const mark = contract ? { strain: contract.strain, seat: contract.declarer } : null;
  return {
    columns: COLS.map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s) })),
    rows: rows.map((r) => ({ ...r, cells: r.cells.map((v, i) => ({ v, hit: !!mark && COLS[i] === mark.strain && r.seat.includes(mark.seat) })) })),
    par: parFace(par)
  };
}
function parFace(par) {
  if (!par || !Array.isArray(par.contracts)) return null;
  const signed = (n) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0";
  const items = par.contracts.map((c) => ({
    level: String(c.level),
    symbol: SYMBOL[c.strain],
    red: isRed(c.strain),
    x: c.doubled ? "X" : "",
    by: `by ${c.declarer}`,
    result: c.result === 0 ? "=" : signed(c.result)
  }));
  const first = par.contracts[0];
  const score = first ? `${first.side} ${signed(first.side === "NS" ? par.score_ns : -par.score_ns)}` : "Passed out";
  return { items, score };
}
const SUMMARY_MIN_W = 330;
const SUMMARY_H = 172;
const HEAD_H = { "4up": 40, summary: 30 };
const DENSITY = { "4-up": "4up", "4up": "4up", cards: "4up", summary: "summary", text: "summary" };
function buildConsolePlan(scene, opts) {
  var _a;
  const chromeList = scene.chrome ? scene.chrome.rows || [scene.chrome] : [];
  const lines = (r) => r.lines && r.lines[opts.layout] || 1;
  const units = chromeList.reduce((n, r) => n + lines(r), 0);
  const canvas = canvasFor(opts.layout, { panel: scene.panel === false ? "none" : ((_a = scene.panel) == null ? void 0 : _a.mode) || "compact", chrome: units });
  const ui = opts.ui || {};
  const items = [];
  let cy = 0;
  for (const r of chromeList) {
    const hh = lines(r) * canvas.chrome.rowH;
    items.push({ type: "chrome", x: 0, y: cy, w: canvas.w, h: hh, layout: opts.layout, kind: r.kind || "bar", left: r.left || [], right: r.right || [] });
    cy += hh;
  }
  const T = canvas.table;
  const density = DENSITY[ui.density || scene.density || (scene.tables.length > 4 ? "summary" : "4up")];
  const gap = 12;
  const bar = 14;
  let cols, tw, th;
  if (density === "4up") {
    cols = 2;
    tw = Math.floor((T.w - gap * 3 - bar) / 2);
    th = Math.max(320, Math.floor((T.h - gap * 3) / 2));
  } else {
    cols = Math.max(1, Math.floor((T.w - gap - bar) / (SUMMARY_MIN_W + gap)));
    tw = Math.floor((T.w - gap * (cols + 1) - bar) / cols);
    th = SUMMARY_H;
  }
  const rows = Math.ceil(scene.tables.length / cols);
  const contentH = gap + rows * (th + gap);
  items.push({ type: "desk", x: T.x, y: T.y, w: T.w, h: T.h, contentH, density });
  let deskScroll = null;
  scene.tables.forEach((t, i) => {
    const x = gap + i % cols * (tw + gap);
    const y = gap + Math.floor(i / cols) * (th + gap);
    const jumped = ui.jumpTo === t.name;
    if (jumped) deskScroll = Math.max(0, y - gap);
    for (const it of buildTile({ ...t, sameBoard: t.board === scene.board, jumped }, tw, th, density, ui, scene)) items.push({ ...shift(it, x, y), inDesk: true });
  });
  let panel = null;
  if (canvas.panel) {
    const P = canvas.panel;
    const pc = scene.panel || {};
    const blocks = [];
    if (pc.status !== false) blocks.push({ type: "status", cells: scene.tables.map((t) => statusCell(t, ui)) });
    const tabs = pc.tabs || null;
    if (tabs) {
      const want = ui.panelTab || pc.tab;
      const active = tabs.find((x) => x.id === want) ? want : tabs[0].id;
      blocks.push({ type: "tabs", items: tabs.map((x) => ({ id: x.id, label: x.label, count: x.count || 0, planned: !!x.planned })), active });
      const tab = tabs.find((x) => x.id === active);
      if (tab.title) blocks.push({ type: "title", text: tab.title });
      if (tab.narrative) blocks.push({ type: "text", paragraphs: String(tab.narrative).split(/\n\s*\n/) });
      if (tab.lines) blocks.push({ type: "list", lines: tab.lines });
      if (tab.ask) blocks.push({ type: "answerbox", ...tab.ask });
      if (tab.tally) blocks.push(tab.tally);
      if (tab.options) blocks.push({ type: "options", act: tab.act || "option", items: tab.options });
      if (tab.buttons) blocks.push({ type: "buttons", items: tab.buttons });
      for (const g of tab.groups || []) blocks.push({ type: "options", act: g.act || "option", head: g.head, note: g.note, items: g.options, planned: !!g.planned });
      if (tab.dd) {
        const dd = ddTable(tab.dd, tab.ddContract ? finalContract(tab.ddContract.auction, tab.ddContract.dealer) : null, tab.ddPar);
        if (dd) blocks.push({ type: "dd", ...dd });
      }
    }
    if (pc.title) blocks.push({ type: "title", text: pc.title });
    if (pc.narrative) blocks.push({ type: "text", paragraphs: String(pc.narrative).split(/\n\s*\n/) });
    if (pc.lines) blocks.push({ type: "list", lines: pc.lines });
    panel = { x: P.x, y: P.y, w: P.w, h: P.h, side: canvas.corners === "panel" ? "bottom" : "right", blocks };
  }
  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage: "console", density, cols, deskScroll } };
}
function shift(it, dx, dy) {
  const o = { ...it, x: it.x + dx, y: it.y + dy };
  if (it.cards) o.cards = it.cards.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
  return o;
}
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
function playTags(play, sourcePlayed) {
  const tags = {};
  let k = 0;
  const tricks = [...play.completed, ...play.current.plays.length ? [{ ...play.current, winner: null }] : []];
  tricks.forEach((tr, ti) => {
    tr.plays.forEach((p, pi) => {
      const src = sourcePlayed ? sourcePlayed[k] : null;
      tags[p.card] = { trick: ti + 1, lead: pi === 0, win: tr.winner === p.seat, diverged: !!src && src !== p.card, current: tr.winner === null };
      k++;
    });
  });
  return tags;
}
function buildTile(t, w, h, density, ui, scene) {
  const out = [];
  const dealer = t.dealer || "N";
  const deal = parseDeal(t.deal);
  const auction = t.auction || [];
  const complete = isComplete(auction);
  const contract = complete ? finalContract(auction, dealer) : null;
  const stage = t.stage === "review" ? "review" : contract ? "play" : complete ? "review" : "bidding";
  const play = contract ? replay(contract, t.played || []) : null;
  const tags = play ? playTags(play, t.sourcePlayed) : {};
  const toAct = stage === "bidding" ? nextSeat(dealer, auction.length) : stage === "play" ? play.next : null;
  const remaining = play ? remainingHands(deal, play.bySeat) : deal;
  const legal = stage === "play" && toAct ? new Set(legalCards(remaining[toAct], play.current)) : /* @__PURE__ */ new Set();
  const names = t.names || {};
  const bidOpen = ui.tileBid === t.name && stage === "bidding";
  const planned = new Set((scene == null ? void 0 : scene.plannedIds) || []);
  const focus = ui.focus && ui.focus.table === t.name ? ui.focus.n : null;
  const cardState = (tag) => tag ? { n: tag.trick, lead: tag.lead, win: tag.win, diverged: tag.diverged, current: tag.current, focus: tag.trick === focus } : null;
  const headH = HEAD_H[density];
  const waiting = toAct && (t.waitingSec || 0) >= 30 ? { seat: toAct, text: clock(t.waitingSec), level: t.waitingSec >= 120 ? "red" : t.waitingSec >= 60 ? "amber" : "calm" } : null;
  out.push({
    // every table plays the same board, so no board number; tricks are an L in the tile, not text here
    type: "tilehead",
    x: 0,
    y: 0,
    w,
    h: headH,
    name: t.name,
    status: contract && stage === "play" ? null : stage === "review" ? "done" : stage,
    contract: contract ? chipText(contract) : null,
    watched: !!t.watched,
    waiting,
    compact: density === "summary",
    canBid: stage === "bidding",
    canClaim: stage === "play",
    bidOpen,
    diverged: divergedCount(auction, t.sourceAuction, t.played, t.sourcePlayed),
    help: t.help ? { seat: t.help, name: names[t.help] || t.help } : null,
    takenOver: !!t.takenOver,
    menuOpen: ui.tileMenu === t.name,
    jumped: !!t.jumped,
    // controls that are designed but not built yet, by id (scene.plannedIds): marked so
    planned: Object.fromEntries(["bid", "claim", "restart", "undo", "help"].map((k) => [k, planned.has(k)]))
  });
  if (ui.tileMenu === t.name) {
    const entries = [
      { id: "watch", label: "Watch full size" },
      t.takenOver ? { id: "release", label: "Release this table" } : { id: "take-over", label: "Take over this table" },
      ...t.takenOver ? [{ id: "sync-here", label: "Sync all tables to here" }] : [],
      { id: "restart", label: "Restart this deal" }
    ].map((x) => ({ ...x, planned: planned.has(x.id) }));
    out.push({ type: "menu", x: w - 220, y: headH - 4, w: 214, entries, table: t.name });
  }
  const bodyY = headH;
  const bodyH = h - headH;
  out.push({ type: "tilebody", x: 0, y: bodyY, w, h: bodyH, table: t.name });
  const pad = density === "summary" ? 5 : 8;
  const labelH = density === "summary" ? 18 : 24;
  const labelFont = density === "summary" ? 11 : 14;
  const label = (seat, x, y, right = false) => ({
    type: "label",
    seat,
    name: names[seat] && !["Bot", "BBA"].includes(names[seat]) ? names[seat] : "",
    bot: ["Bot", "BBA"].includes(names[seat]),
    sub: density === "summary" ? "" : contract && stage !== "bidding" ? seat === contract.declarer ? "Declarer" : seat === partnerOf(contract.declarer) ? "Dummy" : "" : "",
    dealer: seat === dealer,
    vul: false,
    active: seat === toAct,
    font: labelFont,
    x,
    y,
    h: labelH,
    alignRight: right === true,
    alignCenter: right === "center",
    help: t.help === seat,
    table: t.name,
    // a person's nameplate can be dragged to another seat or the lobby (drag.js)
    drag: !!(scene == null ? void 0 : scene.seating) && !!names[seat] && !["Bot", "BBA"].includes(names[seat])
  });
  const textHand = (seat, x, y, width, lh, right, inline = false) => {
    const lines = SUITS.map((s) => ({
      symbol: SYMBOL[s],
      red: isRed(s),
      ranks: deal[seat][s].map((r) => {
        const tag = tags[s + r];
        return { rank: rankLabel(r), code: s + r, ...tag ? { played: true, trick: tag.trick, lead: tag.lead, win: tag.win, diverged: tag.diverged, current: tag.current, focus: tag.trick === focus } : {}, playable: seat === toAct && legal.has(s + r) };
      })
    }));
    const font = Math.max(7, Math.min(Math.round(lh * 0.78), Math.floor(width / handEm(lines, inline))));
    return { type: "texthand", seat, x, y, w: width, h: inline ? lh : lh * 4, font, lh, alignRight: right, lines, table: t.name, rich: true, inline };
  };
  if (density === "4up") {
    const ch = Math.round(Math.min(bodyH * 0.21, 92));
    const cw = Math.round(ch * 0.68);
    const gapS = 5;
    const row = (seat, y) => {
      const hand = deal[seat];
      const order = ["S", "H", "C", "D"].filter((s) => hand[s].length);
      const step = Math.min(cw + 3, Math.floor((w - 2 * pad - cw - 3 * gapS) / 12));
      const n = order.reduce((k, s) => k + hand[s].length, 0);
      let x = (w - (cw + (n - 1) * step + (order.length - 1) * gapS)) / 2;
      const cards = [];
      order.forEach((s, si) => {
        if (si) x += gapS;
        for (const r of hand[s]) {
          const tag = tags[s + r];
          cards.push({
            suit: s,
            rank: rankLabel(r),
            red: isRed(s),
            symbol: SYMBOL[s],
            code: s + r,
            seat,
            table: t.name,
            x,
            y,
            w: cw,
            h: ch,
            iw: Math.min(step, cw),
            font: Math.round(cw * 0.6),
            playable: seat === toAct && legal.has(s + r),
            dim: !!tag && !tag.current && tag.trick !== focus,
            tag: cardState(tag)
          });
          x += step;
        }
      });
      return { type: "row", seat, cards };
    };
    const nY = bodyY + pad;
    const sY = h - pad - ch;
    out.push(row("N", nY));
    out.push(label("N", w / 2, nY + ch + 4, "center"));
    out.push(row("S", sY));
    out.push(label("S", w / 2, sY - labelH - 4, "center"));
    const bandY = nY + ch + labelH + 10;
    const bandH = sY - labelH - 10 - bandY;
    const lh = Math.max(14, Math.min(24, Math.floor((bandH - labelH - 4) / 4)));
    const sideW = Math.round(w * 0.24);
    out.push(label("W", pad, bandY));
    out.push(textHand("W", pad, bandY + labelH + 4, sideW, lh, false));
    out.push(label("E", w - pad, bandY, true));
    out.push(textHand("E", w - pad - sideW, bandY + labelH + 4, sideW, lh, true));
    centre(out, { x: pad + sideW + 8, y: bandY, w: w - 2 * (pad + sideW + 8), h: bandH }, { stage, auction, dealer, t, play, contract, cw, ch, names, bidOpen, density });
  } else {
    const lh = 15;
    const nY = bodyY + pad;
    const lw = 70;
    out.push(label("N", pad, nY - 1));
    out.push(textHand("N", pad + lw, nY, w - 2 * pad - lw, lh, false, true));
    const sY = h - pad - lh;
    out.push(label("S", pad, sY - 1));
    out.push(textHand("S", pad + lw, sY, w - 2 * pad - lw, lh, false, true));
    const midY = nY + lh + 5;
    const midH = sY - 5 - midY;
    const sideW = Math.round(w * 0.3);
    out.push(label("W", pad, midY));
    out.push(textHand("W", pad, midY + labelH + 1, sideW, lh, false));
    out.push(label("E", w - pad, midY, true));
    out.push(textHand("E", w - pad - sideW, midY + labelH + 1, sideW, lh, true));
    centre(out, { x: pad + sideW + 4, y: midY, w: w - 2 * (pad + sideW + 4), h: midH }, { stage, auction, dealer, t, play, contract, cw: 22, ch: 32, names, bidOpen, density });
  }
  return out;
}
function handEm(lines, inline) {
  const lineEm = (l, symbol, gap) => symbol + l.ranks.reduce((k, r) => k + (r.rank === "10" ? 1.34 : 0.86) + gap + (r.played ? 0.46 * String(r.trick).length : 0), 0);
  return inline ? lines.reduce((k, l) => k + lineEm(l, 0.95, 0.16), 0) + 0.55 * (lines.length - 1) : Math.max(...lines.map((l) => lineEm(l, 1.1, 0.32)));
}
function divergedCount(auction, srcA, played, srcP) {
  let n = 0;
  if (srcA) auction.forEach((c, i) => {
    if (srcA[i] && parseCall(srcA[i]).call !== parseCall(c).call) n++;
  });
  if (srcP) (played || []).forEach((c, i) => {
    if (srcP[i] && srcP[i] !== c) n++;
  });
  return n;
}
function centre(out, box2, { stage, auction, dealer, t, play, contract, cw, ch, names, bidOpen, density }) {
  const tiny = density === "summary";
  if (stage === "bidding" || stage === "review") {
    const g = auctionRows(auction, dealer, "W");
    const src = t.sourceAuction;
    let k = 0;
    const rows = g.rows.map((r) => r.map((c, i) => {
      if (!c) return { kind: "empty", side: sideOf(g.columns[i]) === "ns" ? "us" : "them" };
      const idx = k++;
      const srcCall = src && src[idx] ? parseCall(src[idx]) : null;
      const diverged = !!srcCall && srcCall.call !== c.call;
      return { ...callFace(c), side: sideOf(c.seat) === "ns" ? "us" : "them", diverged, source: diverged ? srcLabel(srcCall) : null };
    }));
    if (stage === "bidding") {
      const last = rows[rows.length - 1];
      const nextCol = (g.columns.indexOf(dealer) + auction.length) % 4;
      if (!last || last.length === 4 || nextCol === 0) rows.push([]);
      const lr = rows[rows.length - 1];
      while (lr.length < nextCol) lr.push({ kind: "empty", side: sideOf(g.columns[lr.length]) === "ns" ? "us" : "them" });
      lr.push({ kind: "next", side: sideOf(g.columns[nextCol]) === "ns" ? "us" : "them" });
    }
    const columns = g.columns.map((s) => ({ seat: s, side: sideOf(s) === "ns" ? "us" : "them", name: names[s] || "" }));
    const colW = tiny ? 26 : 46;
    const rowH = tiny ? 15 : 27;
    const gHead = tiny ? 16 : 30;
    const fit = Math.max(2, Math.floor((box2.h - gHead) / rowH));
    const visibleRows = rows.slice(-Math.min(4, fit));
    const gw = colW * 4 + 6;
    out.push({ type: "grid", x: box2.x + (box2.w - gw) / 2, y: box2.y + 2, w: gw, h: gHead + visibleRows.length * rowH + 4, grid: { columns: tiny ? columns.map((c) => ({ ...c, name: "" })) : columns, rows: visibleRows }, compact: true, tiny, table: t.name });
    if (bidOpen) {
      const b = biddingBoxState(auction, dealer, null);
      const scale = tiny ? 0.5 : 0.72;
      const bw = 372 * scale;
      const bh = 190 * scale;
      out.push({ type: "bbox", x: box2.x + box2.w / 2 - bw / 2, y: box2.y + box2.h - bh, w: bw, h: bh, scale, table: t.name, ...b, waiting: false });
    }
  } else if (stage === "play" && play) {
    const tr = play.current.plays.length ? play.current : play.completed[play.completed.length - 1];
    if (!tr) return;
    const th = Math.round(Math.min(ch * 0.95, box2.h / 2 - 2));
    const tw = Math.round(th * 0.68);
    const reserve = Math.round(168 * (tiny ? 0.3 : 0.48)) + 6;
    const mx = box2.x + reserve + (box2.w - reserve) / 2;
    const my = box2.y + box2.h / 2;
    const spot = { N: [mx - tw / 2, box2.y], S: [mx - tw / 2, box2.y + box2.h - th], W: [mx - tw * 1.65, my - th / 2], E: [mx + tw * 0.65, my - th / 2] };
    tr.plays.forEach((p, i) => {
      const s = p.card[0];
      out.push({ type: "trick", x: spot[p.seat][0], y: spot[p.seat][1], w: tw, h: th, font: Math.round(tw * 0.6), suit: s, rank: rankLabel(p.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, z: 5 + i });
    });
  }
  if (play && contract && stage === "play") {
    const k = tiny ? 0.3 : 0.48;
    const cw2 = Math.round(168 * k);
    const ch2 = Math.round(124 * k);
    const cs = counterState(contract, play.tricks, "ns");
    const usW = Math.round(cw2 * 0.39);
    const themX = Math.round(cw2 * 0.31);
    const themY = Math.round(ch2 * 0.4);
    out.push({
      type: "counter",
      x: box2.x,
      y: box2.y + box2.h - ch2,
      w: cw2,
      h: ch2,
      font: Math.round(16 * k),
      us: { ...cs.us, x: 0, y: 0, w: usW, h: ch2, padBottom: Math.round(6 * k) },
      them: { ...cs.them, x: themX, y: themY, w: cw2 - themX, h: ch2 - themY, padBottom: Math.round(6 * k), padLeft: usW - themX }
    });
  }
}
function statusCell(t, ui = {}) {
  const dealer = t.dealer || "N";
  const auction = t.auction || [];
  const complete = isComplete(auction);
  const contract = complete ? finalContract(auction, dealer) : null;
  const n = (t.name.match(/\d+/) || [t.name])[0];
  const base = { table: t.name, n, slow: (t.waitingSec || 0) >= 60, help: !!t.help, sel: ui.jumpTo === t.name };
  const who = (s) => {
    const nm = (t.names || {})[s];
    return nm ? `${SEAT_LONG[s]} (${nm})` : SEAT_LONG[s];
  };
  if (complete && !contract) return { ...base, kind: "done", code: "P/O", tip: `${t.name}: passed out` };
  if (!contract) {
    const s = nextSeat(dealer, auction.length);
    return { ...base, kind: "bid", code: `A-${s}`, tip: `${t.name}: ${who(s)} to bid` };
  }
  const play = replay(contract, t.played || []);
  const done = t.stage === "review" || (t.played || []).length >= 52;
  if (done) {
    const r = t.result || "";
    const down = /down\s*(\d+)/i.exec(r);
    const over = /made\s*\+\s*(\d+)/i.exec(r);
    const diff = down ? -Number(down[1]) : over ? Number(over[1]) : /made/i.test(r) ? 0 : play.tricks[sideOf(contract.declarer)] - (contract.level + 6);
    const ct = `${contract.level}${contract.strain === "NT" ? "NT" : SYMBOL[contract.strain]} by ${who(contract.declarer)}`;
    return { ...base, kind: diff >= 0 ? "made" : "down", code: diff === 0 ? "=" : diff > 0 ? `+${diff}` : `${diff}`, tip: `${t.name}: ${ct}, ${diff === 0 ? "made exactly" : diff > 0 ? `made with ${diff} over` : `down ${-diff}`}` };
  }
  const tn = play.completed.length + 1;
  return { ...base, kind: "play", code: `T${tn}-${play.next}`, tip: `${t.name}: ${who(play.next)} to play to trick ${tn}${base.slow ? " (thinking a while)" : ""}${base.help ? " — asked for help" : ""}` };
}
const SEAT_LONG = { N: "North", E: "East", S: "South", W: "West" };
const srcLabel = (c) => c.kind === "pass" ? "Pass" : c.kind === "bid" ? `${c.level}${SYMBOL[c.strain]}` : c.call;
const POLL_QUESTION = {
  bid: "What would you bid?",
  card: "What card would you play?",
  text: "Type your answer",
  plan: "Plan the play"
};
function planWords(contract) {
  const nt = !contract || contract.strain === "NT";
  return nt ? { nt, goalPre: "Goal: at least", goalPost: "winners", count: "Count Sure Winners", develop: "Decide How to Develop Winners", techniques: ["Promotion", "Length", "Finesse", "End Play"], goals: [7, 8, 9, 10, 11, 12, 13] } : { nt, goalPre: "Goal: at most", goalPost: "losers", count: "Count Fast and Slow Losers", develop: "Decide How to Reduce Losers", techniques: ["Ruffs", "Finesse", "Pitch", "Length"], goals: [0, 1, 2, 3, 4, 5, 6] };
}
const emptyPlan = () => ({ goal: null, counts: { S: null, H: null, D: null, C: null }, tech: {}, trumps: null, notes: "" });
function defaultGoal(contract) {
  const w = planWords(contract);
  const lvl = Number(contract == null ? void 0 : contract.level);
  if (lvl >= 1 && lvl <= 7) return w.nt ? lvl + 6 : 7 - lvl;
  return w.nt ? 9 : 3;
}
function planStart(poll) {
  return { ...emptyPlan(), goal: defaultGoal(poll == null ? void 0 : poll.contract) };
}
function planTotal(p) {
  const vals = SUITS.map((s) => {
    var _a;
    return (_a = p == null ? void 0 : p.counts) == null ? void 0 : _a[s];
  }).filter((n) => n != null);
  return vals.length ? vals.reduce((a, b) => a + b, 0) : null;
}
function answerText(kind, a) {
  if (a == null) return "";
  if (kind === "bid") {
    const c = parseCall(a);
    return c.kind === "pass" ? "Pass" : c.kind === "bid" ? `${c.level}${SYMBOL[c.strain]}` : c.call;
  }
  if (kind === "card") return `${SYMBOL[a[0]]}${rankLabel(a.slice(1))}`;
  if (kind === "plan") {
    const t = planTotal(a);
    return t == null ? "a plan" : `${t} in all`;
  }
  return String(a);
}
const answerRed = (kind, a) => kind === "bid" ? (() => {
  const c = parseCall(a);
  return c.kind === "bid" && isRed(c.strain);
})() : kind === "card" ? isRed(a[0]) : false;
function tallyBlock(poll, t, { head = null } = {}) {
  const q = poll.question || POLL_QUESTION[poll.kind];
  const sub = `${t.answered} of ${t.of} answered`;
  const none = t.answered ? "" : "No answers yet.";
  if (t.kind === "plan") return { type: "plantally", head: head || q, sub, none, waiting: t.waiting.join(", "), ...t.plan };
  return { type: "tally", head: head || q, sub, none, rows: t.rows, waiting: t.waiting.join(", ") };
}
function pollBlocks(poll, { level = null, shape = "card" } = {}) {
  var _a;
  const blocks = [];
  const kind = poll.kind;
  const sent = poll.answer != null && !poll.editing;
  const strip = shape === "strip";
  blocks.push({ type: "pollq", label: "Your teacher asks", text: poll.question || POLL_QUESTION[kind], compact: kind === "plan" });
  if (sent) {
    blocks.push({ type: "answered", label: "Your answer", text: kind === "plan" ? "Sent" : answerText(kind, poll.answer), red: answerRed(kind, poll.answer), change: poll.results ? null : "Change" });
    if (kind === "plan") blocks.push(planForm(poll, poll.answer, true, strip));
  } else if (kind === "bid") {
    const auction = poll.auction || [];
    const b = biddingBoxState(auction, poll.dealer || "N", level);
    if (!auction.length) Object.assign(b, { canDouble: true, canRedouble: true });
    blocks.push({ type: "biddingbox", ...b, waiting: false });
  } else if (kind === "card") {
    blocks.push(cardPick(poll));
  } else if (kind === "text") {
    blocks.push({ type: "answerbox", value: poll.answer || "", reset: String(poll.id ?? ""), placeholder: "Your answer", max: 200, buttons: [{ id: "poll-send", label: "Send", style: "primary" }] });
  } else if (kind === "plan") {
    blocks.push(planForm(poll, poll.draft || planStart(poll), false, strip));
    blocks.push({ type: "answerbox", name: "notes", value: ((_a = poll.draft) == null ? void 0 : _a.notes) || "", reset: `${poll.id ?? ""}:${poll.editing ? "edit" : "new"}`, placeholder: "Notes (optional)", max: 200, buttons: [{ id: "poll-send", label: "Send my plan", style: "primary" }] });
  }
  if (poll.results) blocks.push(tallyBlock(poll, poll.results, { head: "The class answered" }));
  return blocks;
}
function cardPick(poll) {
  const hand = poll.hand ? parseHand(poll.hand) : null;
  return {
    type: "cardpick",
    hand: !!hand,
    rows: SUITS.map((s) => ({
      s,
      symbol: SYMBOL[s],
      red: isRed(s),
      cards: (hand ? hand[s] : RANKS).map((r) => ({ code: s + r, rank: rankLabel(r) }))
    })).filter((r) => r.cards.length)
  };
}
function planForm(poll, value, done, strip = false) {
  const w = planWords(poll.contract);
  const p = value || emptyPlan();
  const pre = w.goalPre.replace(/^Goal: /, "");
  return {
    type: "planform",
    done,
    strip,
    goalHead: "Goal",
    goalPre: pre,
    goalPost: w.goalPost,
    goal: p.goal == null ? "–" : String(p.goal),
    count: w.nt ? "Count your sure winners" : "Count your losers",
    develop: w.nt ? "How will you make more?" : "How will you lose fewer?",
    hint: done ? "" : "tap all you plan to use",
    cols: SUITS.map((s) => {
      var _a;
      return { s, symbol: SYMBOL[s], red: isRed(s), n: ((_a = p.counts) == null ? void 0 : _a[s]) == null ? "–" : String(p.counts[s]) };
    }),
    total: planTotal(p) == null ? "–" : String(planTotal(p)),
    techs: w.techniques.map((t) => ({ name: t, suits: SUITS.map((s) => {
      var _a;
      return { s, symbol: SYMBOL[s], red: isRed(s), on: (((_a = p.tech) == null ? void 0 : _a[t]) || []).includes(s) };
    }) })),
    // a suit contract asks whether to draw trumps first
    trumps: w.nt ? null : [{ v: "yes", label: "Yes", on: p.trumps === true }, { v: "no", label: "No", on: p.trumps === false }],
    notes: done ? String(p.notes || "") : ""
  };
}
const CARD_W = 460;
const STRIP_W = 860;
const H = { pad: 44, gap: 18, biddingbox: 190, cardpick: 4 * 52 + 3 * 8, answerbox: 54, answered: 64, buttons: 40 };
function estimate(b, w = CARD_W) {
  if (b.type === "pollq" && b.compact) return 26 + 25 * Math.max(1, Math.ceil(b.text.length / ((w - 70) / 11)));
  if (b.type === "pollq") return 40 + 31 * Math.max(1, Math.ceil(b.text.length / 28));
  if (b.type === "cardpick") return b.rows.length * (b.hand ? 64 : 52) + (b.rows.length - 1) * 8;
  if (b.type === "planform" && b.strip) return Math.max(54 + 8 + 168 + (b.trumps ? 56 : 0), 190) + (b.notes ? 38 : 0);
  if (b.type === "planform") return 54 + 168 + 190 + (b.trumps ? 56 : 0) + 3 * 8 + (b.notes ? 38 : 0);
  if (b.type === "tally") return 60 + b.rows.length * 46 + (b.waiting ? 26 : 0);
  if (b.type === "plantally") return 300 + b.tech.length * 30 + (b.trumps && b.trumps.length ? 34 : 0) + (b.notes.length ? 40 + b.notes.length * 30 : 0);
  return H[b.type] || 40;
}
function buildPollPlan(scene, opts = {}) {
  var _a;
  const ui = opts.ui || {};
  const L = opts.layout ? LAYOUTS[opts.layout] : null;
  const tall = !!L && L.h > L.w;
  const shape = ((_a = scene.poll) == null ? void 0 : _a.kind) === "plan" ? opts.shape || scene.shape || (scene.backdrop && tall ? "strip" : "card") : "card";
  const W = shape === "strip" ? STRIP_W : CARD_W;
  const dock = shape === "strip" ? "bottom" : "right";
  const blocks = pollBlocks(scene.poll, { level: ui.level, shape });
  const h = Math.min(900, H.pad + blocks.reduce((k, b) => k + estimate(b, W), 0) + H.gap * (blocks.length - 1));
  if (!scene.backdrop || !L) {
    return { canvas: { w: W, h }, items: [], panel: { x: 0, y: 0, w: W, h, side: "card", floating: true, blocks }, meta: { stage: "poll", shape, dock } };
  }
  const items = [];
  const m = 24;
  const pageH = tall ? L.h - h - 3 * m : L.h - 2 * m;
  const pageW = tall ? L.w - 2 * m : Math.min(L.w - W - 3 * m, Math.round(pageH * 1.33));
  items.push({ type: "page", x: 0, y: 0, w: L.w, h: L.h, sheet: { x: m, y: m, w: pageW, h: pageH }, title: scene.backdrop.title || "", lines: scene.backdrop.lines || [] });
  const px = tall ? Math.round((L.w - W) / 2) : L.w - W - m;
  const py = tall ? L.h - h - m : Math.max(m, L.h - h - m);
  return { canvas: { w: L.w, h: L.h }, items, panel: { x: px, y: py, w: W, h: Math.min(h, L.h - 2 * m), side: "card", floating: true, blocks }, meta: { stage: "poll", shape, dock } };
}
const VUL_SIDES = { None: [], NS: ["ns"], EW: ["ew"], All: ["ns", "ew"], Both: ["ns", "ew"] };
const isVul = (vul, seat) => (VUL_SIDES[vul] || []).includes(sideOf(seat));
const BOT_NAMES = /* @__PURE__ */ new Set(["Bot", "BBA", "Rusty", "BEN", "Rulebot"]);
function callNotes(scene, index) {
  var _a, _b;
  const n = (_a = scene.notes) == null ? void 0 : _a[index];
  const bba = (_b = scene.diverged) == null ? void 0 : _b[index];
  const out = {};
  if (n && n.text) Object.assign(out, { tip: n.text, alert: !!n.alert, info: index });
  if (bba) {
    const f = callFace(parseCall(bba));
    out.bba = f.lines.join("");
    out.tip = [out.tip, `BBA would bid ${f.kind === "pass" ? "Pass" : out.bba}`].filter(Boolean).join(" · ");
    out.info = index;
  }
  return out;
}
function visibleSeats(scene, viewer, contract, leadMade) {
  const out = /* @__PURE__ */ new Set();
  for (const t of scene.show || ["you"]) {
    if (t === "all") SEATS.forEach((s) => out.add(s));
    else if (t === "you") viewer && out.add(viewer);
    else if (t === "partner") viewer && out.add(partnerOf(viewer));
    else if (t === "declarer") contract && out.add(contract.declarer);
    else if (t === "dummy") contract && leadMade && out.add(partnerOf(contract.declarer));
    else if (SEATS.includes(t)) out.add(t);
  }
  return out;
}
function tableGeometry(rect, corners, { mini = false } = {}) {
  const { w, h } = rect;
  const pad = Math.round(Math.min(w, h) * 0.022);
  const cornerW = corners === "table" ? mini ? 0 : 200 : 0;
  const labelH = mini ? 26 : 40;
  const rowAvail = w - 2 * pad - cornerW;
  const suitGap = mini ? 6 : 10;
  const minCh = mini ? 48 : 90;
  let ch = Math.max(minCh, Math.min(175, Math.round(h * (mini ? 0.16 : 0.17))));
  let cw, step;
  for (; ; ) {
    cw = Math.round(ch * 0.68);
    step = Math.min(cw + 5, Math.floor((rowAvail - cw - 3 * suitGap) / 12));
    if (step >= cw * 0.5 || ch <= minCh) break;
    ch -= 3;
  }
  const topY = pad;
  const botY = h - pad - ch;
  const y0 = topY + ch + labelH + 10;
  const y1 = botY - labelH - 10;
  const sideW = Math.round(w * 0.27);
  const band = y1 - y0 - labelH - 6;
  const mh = Math.round(Math.min(ch, band / 3.34));
  const mw = Math.round(mh * 0.68);
  const rowStep = Math.round(mh * 0.78);
  return { w, h, pad, cornerW, labelH, rowAvail, suitGap, ch, cw, step, topY, botY, y0, y1, sideW, mh, mw, rowStep, mini };
}
function buildPlan(scene, opts = {}) {
  var _a;
  if (scene.kind === "console") return buildConsolePlan(scene, opts);
  if (scene.kind === "poll") return buildPollPlan(scene, opts);
  const orientation = opts.orientation || scene.orientation || "compass";
  const viewer = opts.viewer || scene.viewer || null;
  const panelMode = opts.panel || (scene.panel === false ? "none" : ((_a = scene.panel) == null ? void 0 : _a.mode) || "compact");
  const chromeList = scene.chrome && opts.chrome !== false ? scene.chrome.rows || [scene.chrome] : [];
  const canvas = opts.rect ? rectCanvas(opts.rect.w, opts.rect.h) : canvasFor(opts.layout, { panel: panelMode, chrome: chromeList.length, tableRows: chromeList.filter((r) => r.span === "table").length });
  const mini = !!opts.rect;
  const T = canvas.table;
  const G = tableGeometry(T, canvas.corners, { mini });
  const items = [];
  const add = (it) => {
    items.push(it);
    return it;
  };
  const deal = parseDeal(scene.deal);
  const auction = scene.auction || [];
  const dealer = scene.dealer || "N";
  const complete = isComplete(auction);
  const contract = complete ? finalContract(auction, dealer) : null;
  const stage = scene.stage || (contract ? "play" : "bidding");
  const play = contract ? replay(contract, scene.played || []) : null;
  const ui = opts.ui || {};
  const reviewDealt = stage === "review" && !!play && (scene.played || []).length > 0 && scene.reviewDealt !== false;
  const tags = reviewDealt ? reviewTags(contract, scene.played, ui.focus && ui.focus.table == null ? ui.focus.n : null) : null;
  const tagOf = (code) => tags && tags[code] || void 0;
  const hands = play && !reviewDealt ? remainingHands(deal, play.bySeat) : deal;
  const leadMade = !!(play && (scene.played || []).length) || stage === "review";
  const shown = stage === "review" ? new Set(SEATS) : visibleSeats(scene, viewer, contract, leadMade);
  const trump = contract ? contract.strain : null;
  const pos = screenSeats(viewer, orientation);
  const at = (p) => ({ x: T.x + p.x, y: T.y + p.y });
  const toAct = stage === "bidding" ? complete ? null : SEATS[(SEATS.indexOf(dealer) + auction.length) % 4] : stage === "play" && play ? play.next : null;
  const cardFont = Math.round(G.cw * 0.6);
  const humans = new Set(opts.humanSeats || scene.humanSeats || (viewer ? [viewer] : []));
  const controls = (seat) => humans.has(seat) || !!contract && humans.has(contract.declarer) && seat === partnerOf(contract.declarer);
  const legal = stage === "play" && play && toAct && (scene.playable || opts.interactive) && controls(toAct) ? new Set(legalCards(hands[toAct], play.current)) : /* @__PURE__ */ new Set();
  const canPlay = (seat, s, r) => seat === toAct && legal.has(s + r);
  if (canvas.chrome) {
    chromeList.forEach((r, i) => add({ type: "chrome", x: 0, y: i * canvas.chrome.rowH, w: r.span === "table" ? T.w : canvas.w, h: canvas.chrome.rowH, layout: opts.layout, kind: r.kind || "bar", left: r.left || [], right: r.right || [] }));
  }
  add({ type: "felt", ...at({ x: 0, y: 0 }), w: T.w, h: T.h });
  const labelFont = mini ? 14 : 21;
  const labelFor = (seat) => {
    var _a2;
    const names = scene.names || {};
    const raw = names[seat] || "";
    const name = scene.aliases ? ((_a2 = scene.aliasNames) == null ? void 0 : _a2[seat]) || SEAT_NAME[seat] : raw;
    const bot = !scene.aliases && (BOT_NAMES.has(raw) || (scene.bots || []).includes(seat));
    const rel = orientation === "viewer" ? relation(viewer, seat) : null;
    const role = contract && stage !== "bidding" ? seat === contract.declarer ? "Declarer" : seat === partnerOf(contract.declarer) ? "Dummy" : null : null;
    const thinking = scene.thinking === seat;
    return {
      seat,
      name: bot ? "" : name || rel || "",
      bot,
      sub: [name && rel && !bot ? rel : bot ? rel : null, role, thinking ? "thinking…" : null].filter(Boolean).join(" · "),
      thinking,
      hcp: scene.showHcp && shown.has(seat) ? hcp(deal[seat]) : null,
      dealer: seat === dealer,
      vul: isVul(scene.vul, seat),
      active: seat === toAct,
      font: labelFont
    };
  };
  for (const p of ["top", "bottom"]) {
    const seat = pos[p];
    const rowY = p === "top" ? G.topY : G.botY;
    const labY = p === "top" ? rowY + G.ch + 5 : rowY - G.labelH - 5;
    if (shown.has(seat)) {
      const hand = hands[seat];
      const order = suitOrder(hand, trump);
      const n = order.reduce((k2, s) => k2 + hand[s].length, 0);
      const width = n ? G.cw + (n - 1) * G.step + (order.length - 1) * G.suitGap : 0;
      let x = Math.max(G.pad + G.cornerW, (G.w - width) / 2);
      const cards = [];
      const myTurn = seat === toAct && legal.size > 0;
      order.forEach((s, si) => {
        if (si) x += G.suitGap;
        hand[s].forEach((r) => {
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y: rowY }), w: G.cw, h: G.ch, iw: Math.min(G.step, G.cw), font: cardFont, code: s + r, playable: canPlay(seat, s, r), dim: myTurn && !canPlay(seat, s, r), seat, tag: tagOf(s + r) });
          x += G.step;
        });
      });
      add({ type: "row", seat, cards });
      const lx = cards.length ? cards[0].x - T.x : G.pad + G.cornerW;
      add({ type: "label", ...labelFor(seat), ...at({ x: lx, y: labY }), h: G.labelH });
    } else if (scene.counts && scene.counts[seat] === 0) {
      add({ type: "label", ...labelFor(seat), ...at({ x: (G.w - G.cw * 2.4) / 2, y: p === "top" ? rowY : rowY + G.ch - G.labelH }), h: G.labelH });
    } else {
      const bw = Math.round(G.cw * 2.4);
      const bh = Math.round(G.ch * 0.8);
      const bx = (G.w - bw) / 2;
      const by = p === "top" ? rowY : rowY + G.ch - bh;
      add({ type: "backs", ...at({ x: bx, y: by }), w: bw, h: bh });
      add({ type: "label", ...labelFor(seat), ...at({ x: bx + bw + 14, y: by + bh / 2 - G.labelH / 2 }), h: G.labelH });
    }
  }
  const sideEdge = { left: G.pad, right: G.pad };
  for (const p of ["left", "right"]) {
    const seat = pos[p];
    const right = p === "right";
    if (shown.has(seat) && mini) {
      const lines = suitOrder(hands[seat], trump).map((s) => ({ symbol: SYMBOL[s], red: isRed(s), ranks: hands[seat][s].map(rankLabel).join(" ") }));
      const lh = Math.round(Math.min(26, (G.y1 - G.y0 - G.labelH - 4) / 4));
      add({ type: "texthand", seat, ...at({ x: right ? G.w - G.pad - G.sideW : G.pad, y: G.y0 + G.labelH + 4 }), w: G.sideW, h: lh * 4, font: Math.round(lh * 0.8), lh, alignRight: right, lines });
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right });
      sideEdge[p] = G.pad + Math.round(G.sideW * 0.8);
    } else if (shown.has(seat)) {
      const hand = hands[seat];
      const cards = [];
      let y = G.y0 + G.labelH + 6;
      const base = Math.round(G.mw * 0.6);
      for (const s of suitOrder(hand, trump)) {
        const list = hand[s];
        const step = list.length > 1 ? Math.min(Math.round(G.mw * 0.6), Math.floor((G.sideW - G.mw) / (list.length - 1))) : G.mw;
        const tagH = 20;
        const font = Math.min(base, Math.floor(step / 0.95), tags ? Math.floor((G.rowStep - tagH - 4) / 1.85) : Infinity);
        const width = G.mw + (list.length - 1) * step;
        let x = right ? G.w - G.pad - width : G.pad;
        for (const r of list) {
          const tag = tagOf(s + r);
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y }), w: G.mw, h: G.mh, iw: Math.min(step, G.mw), font, code: s + r, playable: canPlay(seat, s, r), dim: seat === toAct && legal.size > 0 && !canPlay(seat, s, r), seat, tag: tag && { ...tag, top: G.rowStep - tagH - 1 } });
          x += step;
        }
        y += G.rowStep;
      }
      add({ type: "side", seat, cards });
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right });
      sideEdge[p] = G.pad + G.sideW;
    } else if (scene.counts && scene.counts[seat] === 0) {
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: (G.y0 + G.y1) / 2 - G.labelH / 2 }), h: G.labelH, alignRight: right });
      sideEdge[p] = G.pad + Math.round(G.cw * 0.85);
    } else {
      const bw = Math.round(G.cw * 0.85);
      const bh = Math.round((G.y1 - G.y0) * 0.5);
      const bx = right ? G.w - G.pad - bw : G.pad;
      const by = (G.y0 + G.y1) / 2 - bh / 2;
      add({ type: "backs", ...at({ x: bx, y: by }), w: bw, h: bh });
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: by - G.labelH - 6 }), h: G.labelH, alignRight: right });
      sideEdge[p] = G.pad + bw;
    }
  }
  const cx0 = sideEdge.left + 16;
  const cx1 = G.w - sideEdge.right - 16;
  const mx = (cx0 + cx1) / 2;
  const my = (G.y0 + G.y1) / 2;
  if (stage === "bidding") {
    if (scene.auctionFrame !== false && !mini) {
      add({ type: "frame", ...at({ x: cx0 - 6, y: G.y0 - 6 }), w: cx1 - cx0 + 12, h: G.y1 - G.y0 + 12 });
    }
    const stacks = stacksBySeat(auction, dealer);
    const sz = 1;
    const bw = Math.round(G.cw * sz);
    const bh = Math.round(G.ch * 0.8 * sz);
    const font = Math.round(cardFont * sz);
    const maxSpan = (cx1 - cx0) / 2 - 10;
    for (const p of ["top", "right", "bottom", "left"]) {
      const calls = stacks[pos[p]];
      const n = calls.length;
      if (!n) continue;
      const reveal = n > 1 ? Math.min(Math.round(font * 1.2), (maxSpan - bw) / (n - 1)) : 0;
      const total = bw + (n - 1) * reveal;
      let right, y;
      if (p === "bottom") {
        right = mx + total / 2;
        y = G.y1 - bh - 8;
      }
      if (p === "top") {
        right = mx + total / 2;
        y = G.y0 + 8;
      }
      if (p === "left") {
        right = cx0 + 8 + total;
        y = my - bh / 2;
      }
      if (p === "right") {
        right = cx1 - 8;
        y = my - bh / 2;
      }
      calls.forEach((c, j) => {
        add({ type: "bid", ...at({ x: right - bw - j * reveal, y }), w: bw, h: bh, font, z: 10 + j, face: callFace(c), first: c.first, latest: c.latest, seat: c.seat, ...callNotes(scene, c.index) });
      });
    }
  } else if (stage === "play" && play) {
    const tw = G.cw;
    const th = G.ch;
    const spots = {
      top: { x: mx - tw / 2, y: G.y0 + 4 },
      bottom: { x: mx - tw / 2, y: G.y1 - th - 4 },
      left: { x: mx - tw / 2 - tw * 1.25, y: my - th / 2 },
      right: { x: mx - tw / 2 + tw * 1.25, y: my - th / 2 }
    };
    const last = play.completed[play.completed.length - 1] || null;
    const showLast = !!last && lastTrickOn(ui, scene);
    const shownTrick = showLast ? last : play.current.plays.length ? play.current : scene.lastTrick === false ? null : last;
    if (shownTrick) {
      const posOf = Object.fromEntries(Object.entries(pos).map(([k2, s]) => [s, k2]));
      shownTrick.plays.forEach((pl, i) => {
        const sp = spots[posOf[pl.seat]];
        const s = pl.card[0];
        const win = !!shownTrick.winner && shownTrick.winner === pl.seat;
        add({ type: "trick", ...at(sp), w: tw, h: th, font: Math.round(tw * 0.6), suit: s, rank: rankLabel(pl.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, win, z: 5 + i });
      });
    }
    if (showLast) {
      const font = Math.max(14, Math.min(20, Math.round(tw * 0.17)));
      const lw = Math.max(0, Math.min(Math.round(font * 11), spots.top.x - 12 - cx0));
      const lh = Math.round(font * 3.1);
      const who = (seat) => orientation === "viewer" && viewer ? seat === viewer ? "You" : relation(viewer, seat) : SEAT_NAME[seat];
      add({ type: "lastlabel", ...at({ x: cx0, y: G.y0 + 4 }), w: lw, h: lh, font, title: `Trick ${play.completed.length}: ${who(last.winner)} won`, sub: "Tap to go back", value: String((scene.played || []).length), z: 12 });
    }
  } else if (stage === "review" && contract) {
    const tricks = play ? play.tricks : { ns: 0, ew: 0 };
    const text = scene.result || resultText(contract, tricks, (scene.played || []).length) || "";
    add({ type: "result", ...at({ x: cx0, y: my - 70 }), w: cx1 - cx0, h: 140, font: mini ? 26 : 60, contract: chipText(contract), text });
  }
  const k = mini ? 0.55 : Math.min(1.08, G.ch / 135);
  const bs = Math.round(96 * Math.max(0.5, k));
  const counterW = Math.round(168 * k);
  const counterH = Math.round(124 * k);
  const chipH = Math.round(54 * k);
  let boardAt, counterAt;
  if (canvas.corners === "table") {
    boardAt = at({ x: G.pad, y: G.pad });
    counterAt = at({ x: G.pad, y: G.h - G.pad - counterH - 10 - chipH });
  } else {
    const P = canvas.panel;
    boardAt = { x: P.x + 20, y: P.y + 20 };
    counterAt = { x: P.x + 20 + bs + 24, y: P.y + 20 };
  }
  if (!mini) add({ type: "board", ...boardAt, w: bs, h: bs, font: Math.round(bs * 0.3), number: scene.board || 1, ...boardBars(scene, pos) });
  const viewerSide = sideOf(orientation === "viewer" && viewer ? viewer : "S");
  if (contract && stage === "play" && !mini) {
    const cs = counterState(contract, play.tricks, viewerSide);
    const usW = Math.round(counterW * 0.39);
    const themX = Math.round(counterW * 0.31);
    const themY = Math.round(counterH * 0.4);
    const canLast = play.completed.length > 0 && scene.lastTrick !== false;
    const lastOn = canLast && lastTrickOn(ui, scene);
    add({
      type: "counter",
      ...counterAt,
      w: counterW,
      h: counterH,
      font: Math.round(16 * k),
      us: { ...cs.us, x: 0, y: 0, w: usW, h: counterH, padBottom: Math.round(8 * k) },
      them: { ...cs.them, x: themX, y: themY, w: counterW - themX, h: counterH - themY, padBottom: Math.round(8 * k), padLeft: usW - themX },
      ...canLast ? {
        last: { x: usW + Math.round(6 * k), y: 0, w: counterW - usW - Math.round(6 * k), h: themY - Math.round(6 * k), font: Math.round(14 * k), text: lastOn ? "Back to play" : "Last trick", on: lastOn },
        value: String((scene.played || []).length)
      } : {}
    });
    const chipAt = { x: counterAt.x, y: counterAt.y + counterH + 10 };
    add({ type: "chip", ...chipAt, h: chipH, font: Math.round(chipH * 0.72), open: !!ui.auctionOpen && !scene.hideAuction, ...chipText(contract) });
    if (!scene.hideAuction && (scene.auctionPopup || ui.auctionOpen)) {
      const grid = auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide);
      const pw = 480;
      const ph = 64 + (grid.rows.length + 1) * 47;
      add({ type: "popup", ...at({ x: mx - pw / 2, y: my - ph / 2 }), w: pw, h: ph, grid });
    }
  }
  let panel = null;
  if (canvas.panel) {
    const P = canvas.panel;
    const inset = canvas.corners === "panel" ? 20 + bs + 24 + (contract && stage === "play" ? counterW + 24 : 0) : 0;
    const blocks = [];
    const pc = scene.panel || {};
    if (pc.callout) blocks.push({ type: "callout", text: pc.callout });
    if (pc.title) blocks.push({ type: "title", text: pc.title });
    for (const n of pc.notices || []) blocks.push({ type: "notice", text: n.text, tone: n.tone || "info" });
    if (pc.narrative) blocks.push({ type: "text", paragraphs: String(pc.narrative).split(/\n\s*\n/) });
    if (pc.lines) blocks.push({ type: "list", lines: pc.lines });
    if (pc.claim && stage === "play") blocks.push(claimBlock(pc.claim));
    if (pc.poll) blocks.push(...pollBlocks(pc.poll, { level: ui.level }));
    if (stage === "bidding" && pc.biddingBox) blocks.push({ type: "biddingbox", ...biddingBoxState(auction, dealer, ui.level), waiting: !!toAct && humans.size > 0 && !humans.has(toAct) });
    if (stage !== "bidding" && auction.length && pc.auction !== false && !(scene.hideAuction && stage === "play")) blocks.push({ type: "auction", ...auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide) });
    if (stage === "review" && reviewDealt && pc.tricks !== false) blocks.push(trickListBlock(contract, scene.played, viewer, orientation, ui));
    const dd = stage === "review" && pc.dd ? ddTable(pc.dd, contract, pc.ddPar) : null;
    if (dd) blocks.push({ type: "dd", ...dd });
    if (pc.buttons) blocks.push({ type: "buttons", items: pc.buttons });
    panel = { x: P.x + inset, y: P.y, w: P.w - inset, h: P.h, side: canvas.corners === "panel" ? "bottom" : "right", blocks };
  }
  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage, contract, orientation, viewer, panelMode } };
}
const lastTrickOn = (ui, scene) => ui.lastTrick != null && ui.lastTrick === (scene.played || []).length;
function reviewTags(contract, played, focus) {
  const tags = {};
  for (const t of trickRows(contract, played)) {
    t.plays.forEach((p, i) => {
      tags[p.card] = { n: t.n, lead: i === 0, win: t.winner === p.seat, focus: t.n === focus, at: "idx" };
    });
  }
  return tags;
}
function trickListBlock(contract, played, viewer, orientation, ui) {
  const focus = ui.focus && ui.focus.table == null ? ui.focus.n : null;
  const rel = (seat) => orientation === "viewer" && viewer ? relation(viewer, seat) : SEAT_NAME[seat];
  const rows = trickRows(contract, played).map((t) => ({
    n: String(t.n),
    focus: t.n === focus,
    ns: String(t.ns),
    ew: String(t.ew),
    cards: [0, 1, 2, 3].map((i) => {
      const p = t.plays[i];
      return p ? { seat: p.seat, symbol: SYMBOL[p.card[0]], rank: rankLabel(p.card.slice(1)), red: isRed(p.card[0]), lead: i === 0, win: t.winner === p.seat } : { seat: "", symbol: "", rank: "", red: false, lead: false, win: false };
    }),
    tip: `Trick ${t.n}: ${rel(t.leader)} led${t.winner ? `, ${rel(t.winner)} won` : ""}`
  }));
  return { type: "tricklist", head: "The play, trick by trick", sub: "Tap a trick to find it in the hands", cols: ["#", "Led", "", "", "", "NS", "EW"], rows };
}
function claimBlock(c) {
  const max = Math.max(0, c.max | 0);
  const chosen = c.chosen == null ? max : Math.min(max, Math.max(0, c.chosen | 0));
  return {
    type: "claim",
    max,
    chosen,
    checking: !!c.checking,
    error: c.error || "",
    question: `How many of the last ${max} tricks will your side take?`,
    options: Array.from({ length: max + 1 }, (_, k) => ({ value: String(k), on: k === chosen })),
    send: c.checking ? "Checking…" : `Claim ${chosen}`
  };
}
function auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide) {
  const first = orientation === "viewer" && viewer ? lhoOf(viewer) : "W";
  const g = auctionRows(auction, dealer, first);
  const names = scene.names || {};
  return {
    columns: g.columns.map((s) => ({
      seat: s,
      side: sideOf(s) === viewerSide ? "us" : "them",
      // label the viewer's partner as well as the viewer: who bid what is the point of the grid
      name: scene.aliases ? SEAT_NAME[s] : viewer ? relation(viewer, s) : names[s] || SEAT_NAME[s]
    })),
    rows: g.rows.map((r) => r.map((c, i) => {
      if (!c) return { kind: "empty", side: sideOf(g.columns[i]) === viewerSide ? "us" : "them" };
      const notes = callNotes(scene, c.index);
      return { ...callFace(c), side: sideOf(c.seat) === viewerSide ? "us" : "them", ...notes, diverged: !!notes.bba };
    }))
  };
}
function boardBars(scene, pos) {
  const bars = {};
  for (const [p, seat] of Object.entries(pos)) bars[p] = isVul(scene.vul, seat);
  const dealer = scene.dealer || "N";
  const dealerPos = Object.entries(pos).find(([, s]) => s === dealer)[0];
  return { bars, dealerPos };
}
const DEALER_SPOT = {
  top: { left: "35%", top: "-6%" },
  bottom: { left: "35%", bottom: "-6%" },
  left: { left: "-6%", top: "35%" },
  right: { right: "-6%", top: "35%" }
};
const box = (it, extra = {}) => ({
  left: `${it.x}px`,
  top: `${it.y}px`,
  ...it.w != null ? { width: `${it.w}px` } : {},
  ...it.h != null ? { height: `${it.h}px` } : {},
  ...extra
});
function eventFrom(target, root) {
  const ev = baseEvent(target, root);
  if (!ev) return null;
  for (let n = target; n && n !== root && n.nodeType === 1; n = n.parentElement) {
    if (n.dataset && n.dataset.table) {
      ev.table = n.dataset.table;
      break;
    }
  }
  return ev;
}
function baseEvent(target, root) {
  for (let n = target; n && n !== root && n.nodeType === 1; n = n.parentElement) {
    const d = n.dataset;
    if (!d || !d.act) continue;
    switch (d.act) {
      case "card":
        return { type: "card", card: d.card, seat: d.seat };
      case "call":
        return { type: "call", call: d.call };
      case "level":
        return { type: "level", level: Number(d.level) };
      case "trick":
        return { type: "trick", n: Number(d.n) };
      case "board":
        return { type: "board", n: Number(d.n) };
      case "action":
        return { type: "action", id: d.id };
      case "mode":
        return { type: "mode", mode: d.mode };
      case "watch":
        return { type: "watch" };
      case "seat":
        return { type: "seat", seat: d.seat };
      case "send": {
        const box2 = n.closest(".answerbox");
        const input = box2 ? box2.querySelector("input") : null;
        return { type: "send", id: d.id, text: input ? input.value : "" };
      }
      default:
        return d.value != null ? { type: d.act, value: d.value } : { type: d.act };
    }
  }
  return null;
}
const actionId = (p) => p.id || String(p.text).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
function uiReduce(ui, ev) {
  if (ev.type === "level") return { ...ui, level: ev.level };
  if (ev.type === "contract") return { ...ui, auctionOpen: !ui.auctionOpen };
  if (ev.type === "lasttrick") {
    const n = Number(ev.value);
    return { ...ui, lastTrick: ui.lastTrick === n ? null : n };
  }
  if (ev.type === "tilebid") return { ...ui, tileBid: ui.tileBid === ev.table ? null : ev.table };
  if (ev.type === "density") return { ...ui, density: ev.value };
  if (ev.type === "tilemenu") return { ...ui, tileMenu: ui.tileMenu === ev.table ? null : ev.table };
  if (ev.type === "tab") return { ...ui, panelTab: ev.value };
  if (ev.type === "jump") return { ...ui, jumpTo: ev.table };
  if (ev.type === "trick") {
    const same = ui.focus && ui.focus.table === ev.table && ui.focus.n === ev.n;
    return { ...ui, focus: same ? null : { table: ev.table ?? null, n: ev.n } };
  }
  return null;
}
const uiAfter = (ui) => ui.tileMenu ? { ...ui, tileMenu: null } : ui;
const START = 6;
const EDGE = 48;
function dropAt(root, x, y, from) {
  const hit = document.elementFromPoint(x, y);
  if (!hit || !root.contains(hit)) return null;
  if (hit.closest(".bg-panel")) return from.lobby ? null : { to: { lobby: true }, el: hit.closest(".bg-panel") };
  if (!hit.closest(".bg-desk")) return null;
  let label = hit.closest(".bg-label");
  if (!label) {
    const inside = (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    const tile = [...root.querySelectorAll(".bg-tilebody")].find((t) => inside(t.getBoundingClientRect()));
    if (!tile) return null;
    let best = Infinity;
    for (const l of root.querySelectorAll(".bg-desk .bg-label")) {
      if (l.dataset.table !== tile.dataset.table) continue;
      const r = l.getBoundingClientRect();
      const d = Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y);
      if (d < best) {
        best = d;
        label = l;
      }
    }
  }
  if (!label) return null;
  const to = { table: label.dataset.table, seat: label.dataset.seat };
  return to.table === from.table && to.seat === from.seat ? null : { to, el: label };
}
function seatDrag(root, emit) {
  let drag = null;
  let eatClick = false;
  const light = (el2) => {
    if (drag.lit && drag.lit !== el2) drag.lit.classList.remove("drop");
    if (el2) el2.classList.add("drop");
    drag.lit = el2;
  };
  const end = () => {
    if (!drag) return;
    if (drag.ghost) {
      light(null);
      drag.ghost.remove();
      clearInterval(drag.timer);
      window.removeEventListener("keydown", onKey, true);
    }
    drag = null;
  };
  const over = () => {
    const hit = dropAt(root, drag.x, drag.y, drag.from);
    light(hit ? hit.el : null);
    drag.ghost.classList.toggle("ok", !!hit);
    return hit;
  };
  const lift = () => {
    drag.ghost = document.createElement("div");
    drag.ghost.className = "bg-ghost";
    drag.ghost.textContent = drag.name;
    document.body.append(drag.ghost);
    try {
      root.setPointerCapture(drag.id);
    } catch {
    }
    window.addEventListener("keydown", onKey, true);
    drag.timer = setInterval(() => {
      const desk = root.querySelector(".bg-desk");
      if (!desk) return;
      const r = desk.getBoundingClientRect();
      if (drag.x < r.left || drag.x > r.right) return;
      const step = drag.y < r.top + EDGE ? -14 : drag.y > r.bottom - EDGE ? 14 : 0;
      if (step) {
        desk.scrollTop += step;
        over();
      }
    }, 30);
  };
  const onDown = (e) => {
    var _a, _b;
    eatClick = false;
    if (drag || e.button > 0 || e.isPrimary === false) return;
    const el2 = (_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, "[data-drag]");
    if (!el2) return;
    const d = el2.dataset;
    const from = d.drag === "lobby" ? { lobby: d.sub } : { table: d.table, seat: d.seat };
    drag = { id: e.pointerId, from, name: d.name || "", x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, ghost: null, lit: null };
  };
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.x = e.clientX;
    drag.y = e.clientY;
    if (!drag.ghost) {
      if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < START) return;
      lift();
    }
    e.preventDefault();
    drag.ghost.style.left = `${drag.x}px`;
    drag.ghost.style.top = `${drag.y}px`;
    over();
  };
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const hit = drag.ghost ? over() : null;
    eatClick = !!drag.ghost;
    const { from } = drag;
    end();
    if (hit) emit({ type: "seatmove", from, to: hit.to });
  };
  const onCancel = (e) => {
    if (drag && e.pointerId === drag.id) end();
  };
  const onKey = (e) => {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      end();
      eatClick = true;
    }
  };
  const onClick = (e) => {
    if (eatClick) {
      eatClick = false;
      e.stopPropagation();
      e.preventDefault();
    }
  };
  root.addEventListener("pointerdown", onDown);
  root.addEventListener("pointermove", onMove);
  root.addEventListener("pointerup", onUp);
  root.addEventListener("pointercancel", onCancel);
  root.addEventListener("click", onClick, true);
  return () => {
    end();
    root.removeEventListener("pointerdown", onDown);
    root.removeEventListener("pointermove", onMove);
    root.removeEventListener("pointerup", onUp);
    root.removeEventListener("pointercancel", onCancel);
    root.removeEventListener("click", onClick, true);
  };
}
function suitText(e, text) {
  for (const r of suitRuns(text)) e.append(r.red ? el("span", "rs", null, r.text) : r.text);
  return e;
}
function el(tag, cls, style, text, data) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) Object.assign(e.style, style);
  if (text != null) e.textContent = text;
  if (data) {
    for (const [k, v] of Object.entries(data)) if (v != null) e.dataset[k] = v;
  }
  return e;
}
const cx = (...parts) => parts.filter(Boolean).join(" ");
const tip = (e, text) => {
  e.dataset.tip = text;
  e.setAttribute("aria-label", text);
};
function renderCard(c, cls = "bg-card") {
  var _a, _b;
  const data = c.playable ? { act: "card", card: c.code, seat: c.seat, table: c.table } : c.tag ? { act: "trick", n: c.tag.n, table: c.table } : null;
  const e = el("div", cx(cls, "bg-abs", c.red && "red", c.playable && "playable", c.dim && "dim", ((_a = c.tag) == null ? void 0 : _a.current) && "cur", ((_b = c.tag) == null ? void 0 : _b.focus) && "focus"), box(c), null, data);
  const idx = el("div", "bg-idx", { width: `${c.iw}px`, fontSize: `${c.font}px` });
  idx.append(el("span", "r", null, c.rank), el("span", "s", null, c.symbol));
  e.append(idx);
  if (c.tag) e.append(el("span", cx("tag", c.tag.lead && "lead", c.tag.win && "win", c.tag.diverged && "div", c.tag.at), c.tag.top != null ? { top: `${c.tag.top}px`, bottom: "auto" } : null, String(c.tag.n)));
  return e;
}
function renderLabel(it) {
  const e = el("div", cx("bg-label", "bg-abs", it.vul && "vul", it.active && "active", it.thinking && "thinking", it.alignRight && "right", it.alignCenter && "center", it.help && "help", it.drag && "drag"), box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` }), null, { act: "seat", seat: it.seat, table: it.table, ...it.drag ? { drag: "seat", name: it.name } : {} });
  e.append(el("span", "seat", null, it.seat));
  if (it.name) e.append(el("span", "name", null, it.name));
  if (it.bot) e.append(el("span", "bot", null, "BOT"));
  if (it.sub) e.append(el("span", "sub", null, it.sub));
  if (it.hcp != null) e.append(el("span", "hcp", null, `${it.hcp} HCP`));
  if (it.dealer) e.append(el("span", "dlr", null, "D"));
  return e;
}
function renderBid(it) {
  const f = it.face;
  const e = el("div", cx("bg-bid", "bg-abs", f.kind, f.red && "red", it.first && "first", it.latest && "latest", it.alert && "alert", it.info != null && "info"), box(it, { fontSize: `${it.font}px`, zIndex: it.z }), null, it.info != null ? { act: "callinfo", value: it.info } : null);
  if (it.tip) tip(e, it.tip);
  const face = el("div", "face");
  f.lines.forEach((line, i) => face.append(el("span", i === 1 && f.nt ? "nt" : null, null, line)));
  e.append(face);
  return e;
}
function renderTrick(it) {
  const e = el("div", cx("bg-trick", "bg-abs", it.red && "red", it.lead && "lead", it.win && "win"), box(it, { fontSize: `${it.font}px`, zIndex: it.z }));
  e.append(el("span", "r", null, it.rank), el("span", "s", null, it.symbol));
  return e;
}
function renderBoard(it) {
  const e = el("div", "bg-board", box(it, { fontSize: `${it.font}px` }));
  for (const p of ["top", "right", "bottom", "left"]) e.append(el("div", cx("bar", p, it.bars[p] && "vul")));
  e.append(el("div", "num", null, String(it.number)));
  e.append(el("div", "d", { ...DEALER_SPOT[it.dealerPos], fontSize: `${Math.round(it.font * 0.6)}px` }, "D"));
  return e;
}
function renderCounter(it) {
  var _a;
  const e = el("div", cx("bg-counter", "bg-abs", it.last && "tap", ((_a = it.last) == null ? void 0 : _a.on) && "on"), box(it, { fontSize: `${it.font}px` }), null, it.last ? { act: "lasttrick", value: it.value } : null);
  for (const key of ["them", "us"]) {
    const a = it[key];
    const arm = el("div", cx("arm", key, a.reached && "reached"), box(a, { paddingBottom: `${a.padBottom}px`, ...a.padLeft ? { paddingLeft: `${a.padLeft}px` } : {} }));
    arm.append(el("span", "n", null, String(a.count)), el("span", "of", null, `of ${a.need}`));
    e.append(arm);
  }
  if (it.last) e.append(el("span", cx("lt", it.last.on && "on"), box(it.last, { fontSize: `${it.last.font}px` }), it.last.text));
  return e;
}
function chipParts(e, c) {
  e.append(el("span", "level", null, c.level), el("span", cx("strain", c.red && "red", c.nt && "nt"), null, c.strain));
  if (c.doubled) e.append(el("span", "dbl", null, c.doubled));
  e.append(el("span", "decl", null, c.declarer));
}
function renderChip(it) {
  const e = el("div", cx("bg-chip", "bg-abs", it.open && "open"), box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` }), null, { act: "contract" });
  chipParts(e, it);
  return e;
}
function renderResult(it) {
  const e = el("div", "bg-result bg-abs", box(it, { fontSize: `${it.font}px` }));
  const c = el("div", "c");
  c.append(document.createTextNode(it.contract.level), el("span", it.contract.red ? "red" : null, null, it.contract.strain), document.createTextNode(` ${it.contract.declarer}`));
  e.append(c, el("div", "t", null, it.text));
  return e;
}
function renderAuctionGrid(g, compact = false, tiny = false) {
  const t = el("table", cx("auction", compact && "compact", tiny && "tiny"));
  const body = el("tbody");
  t.append(body);
  const hr = el("tr");
  for (const c of g.columns) {
    const th = el("th", c.side);
    th.append(el("span", "seat", null, c.seat), el("span", "nm", null, c.name));
    hr.append(th);
  }
  body.append(hr);
  for (const row of g.rows) {
    const tr = el("tr");
    for (let i = 0; i < 4; i++) {
      const c = row[i] || { kind: "empty", side: g.columns[i].side };
      const td = el("td", cx(c.side, c.kind === "empty" && "empty", c.kind === "pass" && "pass", c.kind === "double" && "dbl", c.kind === "redouble" && "rdbl", c.red && "red", c.diverged && "div", c.kind === "next" && "next", c.alert && "alert", c.info != null && "info"), null, null, c.info != null ? { act: "callinfo", value: c.info } : null);
      if (c.tip) tip(td, c.tip);
      td.textContent = c.kind === "empty" ? "" : c.kind === "next" ? "?" : c.kind === "pass" ? "Pass" : c.lines.join("");
      if (c.source) td.append(el("span", "src", null, c.source));
      if (c.bba) td.append(el("span", "bba", null, `BBA ${c.bba}`));
      tr.append(td);
    }
    body.append(tr);
  }
  return t;
}
function renderBiddingBox(b) {
  const live = !b.waiting;
  const w = el("div", cx("bg-bbox", b.waiting && "waiting"));
  const lv = el("div", "rowb levels");
  b.levels.forEach((l) => lv.append(el("span", cx(l < b.minLevel && "off", l === b.level && "on"), null, String(l), live && l >= b.minLevel ? { act: "level", level: l } : null)));
  const st = el("div", "rowb strains");
  b.strains.forEach((s) => {
    const sp = el("span", cx(s.red && "red", s.off && "off"), null, null, live && !s.off ? { act: "call", call: s.call } : null);
    sp.append(el("span", s.nt ? "nt" : null, null, s.symbol));
    st.append(sp);
  });
  const calls = el("div", "rowb calls");
  calls.append(
    el("span", "pass", null, "PASS", live ? { act: "call", call: "P" } : null),
    el("span", cx("double", !b.canDouble && "off"), null, "X", live && b.canDouble ? { act: "call", call: "X" } : null),
    el("span", cx("redouble", !b.canRedouble && "off"), null, "XX", live && b.canRedouble ? { act: "call", call: "XX" } : null)
  );
  w.append(lv, st, calls);
  return w;
}
const POLL_BLOCKS = /* @__PURE__ */ new Set(["pollq", "answered", "cardpick", "answerbox", "planform", "tally", "plantally"]);
function renderTallyRow(r) {
  const d = el("div", cx("trow", r.top && "top"));
  const bar = el("span", "tbar");
  bar.append(el("span", "tfill", { width: `${r.pct}%` }));
  d.append(el("span", cx("tlabel", r.red && "red"), null, r.label), bar, el("span", "tcount", null, String(r.count)));
  if (r.names) d.append(el("span", "tnames", null, r.names));
  return d;
}
const tallyHead = (b) => {
  const h = el("div", "thead");
  h.append(el("b", null, null, b.head), el("span", "tsub", null, b.sub));
  return h;
};
const tallyValue = (v) => {
  const e = el("span", cx("ptv", v.top && "top"), null, v.n);
  e.append(el("i", null, null, `×${v.count}`));
  return e;
};
function renderPollBlock(b) {
  if (b.type === "pollq") {
    const d = el("div", cx("pollq", b.compact && "compact"));
    d.append(el("div", "plabel", null, b.label), el("div", "ptext", null, b.text));
    return d;
  }
  if (b.type === "answered") {
    const d = el("div", "answered");
    d.append(el("span", "alabel", null, b.label), el("span", cx("avalue", b.red && "red"), null, b.text));
    if (b.change) d.append(el("span", "btn plain", null, b.change, { act: "action", id: "poll-change" }));
    return d;
  }
  if (b.type === "cardpick") {
    const d = el("div", cx("cardpick", b.hand && "hand"));
    for (const r of b.rows) {
      const row = el("div", "cprow");
      row.append(el("span", cx("cpsuit", r.red && "red"), null, r.symbol));
      r.cards.forEach((c) => row.append(el("span", cx("cpc", r.red && "red"), null, c.rank, { act: "card", card: c.code })));
      d.append(row);
    }
    return d;
  }
  if (b.type === "answerbox") {
    const d = el("div", cx("answerbox", b.stack && "stack"));
    const input = el("input", "abinput", null, null, { key: b.name || "answer", reset: b.reset || "" });
    input.type = "text";
    input.placeholder = b.placeholder || "";
    input.maxLength = b.max || 200;
    input.value = b.value || "";
    d.append(input);
    b.buttons.forEach((x) => d.append(el("span", `btn ${x.style || "plain"}`, null, x.label, { act: "send", id: x.id })));
    return d;
  }
  if (b.type === "planform") {
    const live = (v) => b.done ? null : { act: "plan", value: v };
    const stepper = (minus, value, plus, names) => {
      const st = el("span", "stepper");
      const m = el("span", "sbtn", null, "−", live(minus));
      const p = el("span", "sbtn", null, "+", live(plus));
      if (names) {
        m.setAttribute("aria-label", names[0]);
        p.setAttribute("aria-label", names[1]);
      }
      st.append(m, el("span", "sval", null, value), p);
      return st;
    };
    const head = (n, text, hint) => {
      const h = el("div", "ph");
      h.append(el("span", "pnum", null, n), el("span", "phx", null, text));
      if (hint) h.append(el("span", "phint", null, hint));
      return h;
    };
    const d = el("div", cx("planform", b.done && "done", b.strip && "strip"));
    const goal = el("div", "psec pgoal");
    goal.append(el("span", "pnum", null, "1"), el("span", "plbl", null, `${b.goalHead}: ${b.goalPre}`), stepper("goal-", b.goal, "goal+", ["Lower the goal", "Raise the goal"]), el("span", "plbl", null, b.goalPost));
    const counts = el("div", "psec pcounts");
    const grid = el("div", "pgrid");
    for (const c of b.cols) {
      const cell = el("div", "pcell");
      cell.append(el("span", cx("psym", c.red && "red"), null, c.symbol), stepper(`${c.s}-`, c.n, `${c.s}+`));
      grid.append(cell);
    }
    const total = el("div", "ptotal");
    total.append(document.createTextNode("Total "), el("b", null, null, b.total));
    counts.append(head("2", b.count), grid, total);
    const techs = el("div", "psec ptechs");
    const tg = el("div", "ptgrid");
    for (const t of b.techs) {
      tg.append(el("span", "tname", null, t.name));
      t.suits.forEach((x) => tg.append(el("span", cx("tsuit", x.red && "red", x.on && "on"), null, x.symbol, live(`tech:${t.name}:${x.s}`))));
    }
    techs.append(head("3", b.develop, b.hint), tg);
    d.append(goal, counts, techs);
    if (b.trumps) {
      const tr = el("div", "psec ptrumps");
      tr.append(el("span", "pnum", null, "4"), el("span", "tq", null, "Draw trumps first?"));
      b.trumps.forEach((t) => tr.append(el("span", cx("gopt", t.on && "on"), null, t.label, live(`trumps:${t.v}`))));
      d.append(tr);
    }
    if (b.notes) d.append(el("div", "pnotes", null, b.notes));
    return d;
  }
  if (b.type === "tally") {
    const d = el("div", "tally");
    d.append(tallyHead(b));
    if (b.none) d.append(el("div", "tnone", null, b.none));
    b.rows.forEach((r) => d.append(renderTallyRow(r)));
    if (b.waiting) d.append(el("div", "twait", null, `Not yet: ${b.waiting}`));
    return d;
  }
  if (b.type === "plantally") {
    const d = el("div", "tally plantally");
    d.append(tallyHead(b));
    if (b.none) d.append(el("div", "tnone", null, b.none));
    const goal = el("div", "ptgoal");
    goal.append(el("span", "ptl", null, `${b.goalPre} … ${b.goalPost}`));
    b.goal.forEach((v) => goal.append(tallyValue(v)));
    const cols = el("div", "ptcols");
    for (const c of b.cols) {
      const col = el("div", "ptcol");
      col.append(el("span", cx("psym", c.red && "red"), null, c.symbol));
      c.values.forEach((v) => col.append(tallyValue(v)));
      cols.append(col);
    }
    const tot = el("div", "ptcol total");
    tot.append(el("span", "psym", null, "Total"));
    b.total.forEach((v) => tot.append(tallyValue(v)));
    cols.append(tot);
    d.append(goal, el("div", "phead count", null, b.count), cols, el("div", "phead develop", null, b.develop));
    b.tech.forEach((r) => d.append(renderTallyRow(r)));
    if (b.trumps && b.trumps.length) {
      const tr = el("div", "ptgoal");
      tr.append(el("span", "ptl", null, "Draw trumps first?"));
      b.trumps.forEach((v) => tr.append(tallyValue(v)));
      d.append(tr);
    }
    if (b.notes.length) d.append(el("div", "phead notes", null, "Notes"));
    for (const r of b.notes) {
      const n = el("div", "ptnote");
      n.append(el("span", "ntext", null, r.text));
      if (r.names) n.append(el("span", "tnames", null, r.names));
      d.append(n);
    }
    if (b.waiting) d.append(el("div", "twait", null, `Not yet: ${b.waiting}`));
    return d;
  }
  return el("div");
}
function renderPanelBlock(b) {
  if (POLL_BLOCKS.has(b.type)) return renderPollBlock(b);
  if (b.type === "title") return el("h3", null, null, b.text);
  if (b.type === "callout") return el("div", "callout", null, b.text);
  if (b.type === "text") {
    const d = el("div", "text");
    b.paragraphs.forEach((para) => d.append(suitText(el("p"), para)));
    return d;
  }
  if (b.type === "notice") return el("div", `notice ${b.tone}`, null, b.text);
  if (b.type === "claim") {
    const d = el("div", "claimbox");
    d.append(el("div", "cq", null, b.question));
    const o = el("div", "options");
    b.options.forEach((x) => o.append(el("span", cx("opt", x.on && "on"), null, x.value, { act: "claimtricks", value: x.value })));
    const bt = el("div", "pbuttons");
    bt.append(el("span", "btn primary", null, b.send, { act: "action", id: "claim-send" }), el("span", "btn plain", null, "Cancel", { act: "action", id: "claim-cancel" }));
    d.append(o, bt);
    if (b.error) d.append(el("div", "notice error", null, b.error));
    return d;
  }
  if (b.type === "list") {
    const d = el("div", "list");
    b.lines.forEach((line) => d.append(suitText(el("div", cx("li", line.lobby && "drag"), null, null, line.lobby ? { drag: "lobby", sub: line.lobby, name: line.name } : null), line.text ?? line)));
    return d;
  }
  if (b.type === "auction") return renderAuctionGrid(b);
  if (b.type === "biddingbox") return renderBiddingBox(b);
  if (b.type === "tabs") {
    const d = el("div", "ptabs");
    b.items.forEach((x) => {
      const tab = el("span", cx("ptab", x.id === b.active && "on", x.planned && "planned"), null, x.label, { act: "tab", value: x.id });
      if (x.count) tab.append(el("span", "count", null, String(x.count)));
      d.append(tab);
    });
    return d;
  }
  if (b.type === "status") {
    const d = el("div", "statusgrid");
    for (const c of b.cells) {
      const s = el("span", cx("st", c.kind, c.slow && "slow", c.help && "help", c.sel && "sel"), null, null, { act: "jump", table: c.table });
      tip(s, c.tip);
      s.append(el("span", "n", null, c.n), el("span", "c", null, c.code));
      d.append(s);
    }
    return d;
  }
  if (b.type === "dd") {
    const tb = el("table", "ddt");
    const body = el("tbody");
    tb.append(body);
    const hr = el("tr");
    hr.append(el("th"));
    b.columns.forEach((c) => hr.append(el("th", c.red ? "red" : null, null, c.symbol)));
    body.append(hr);
    for (const r of b.rows) {
      const tr = el("tr");
      tr.append(el("th", "seat", null, r.seat));
      r.cells.forEach((c) => tr.append(el("td", c.hit ? "hit" : null, null, String(c.v))));
      body.append(tr);
    }
    const wrap = el("div", "ddwrap");
    wrap.append(el("div", "ddcap", null, "Double dummy"), tb);
    if (b.par) {
      const pl = el("div", "ddpar");
      pl.append(el("span", "pk", null, "Par"));
      for (const p of b.par.items) {
        const it = el("span", "pitem");
        it.append(el("span", "plev", null, p.level), el("span", p.red ? "psym red" : "psym", null, p.symbol));
        if (p.x) it.append(el("span", "px", null, p.x));
        it.append(el("span", "pby", null, p.by), el("span", "pres", null, p.result));
        pl.append(it);
      }
      pl.append(el("span", "pscore", null, b.par.score));
      wrap.append(pl);
    }
    return wrap;
  }
  if (b.type === "tricklist") {
    const d = el("div", "tricklist");
    const h = el("div", "tlhead");
    h.append(el("b", null, null, b.head), el("span", "tlsub", null, b.sub));
    const rows = el("div", "tlrows");
    const th = el("div", "tlrow th");
    b.cols.forEach((c, ci) => th.append(el("span", ci === 0 ? "tln" : ci > 4 ? "tlt" : "tlc", null, c)));
    rows.append(th);
    for (const r of b.rows) {
      const row = el("div", cx("tlrow", r.focus && "focus"), null, null, { act: "trick", n: r.n });
      row.setAttribute("aria-label", r.tip);
      row.append(el("span", "tln", null, r.n));
      for (const c of r.cards) {
        const cell = el("span", cx("tlc", c.red && "red", c.lead && "lead", c.win && "win"));
        if (c.seat) cell.append(el("i", null, null, c.seat));
        cell.append(document.createTextNode(c.symbol + c.rank));
        row.append(cell);
      }
      row.append(el("span", "tlt", null, r.ns), el("span", "tlt", null, r.ew));
      rows.append(row);
    }
    d.append(h, rows);
    return d;
  }
  if (b.type === "options") {
    const d = el("div", cx("options", b.planned && "planned"));
    if (b.head) d.append(el("div", "ohead", null, b.head));
    b.items.forEach((x) => d.append(el("span", cx("opt", x.on && "on"), null, x.label, { act: b.act, value: x.value || x.label })));
    if (b.note) d.append(el("div", "onote", null, b.note));
    return d;
  }
  if (b.type === "buttons") {
    const d = el("div", "pbuttons");
    b.items.forEach((x) => d.append(el("span", `btn ${x.style || "plain"}`, null, x.label, { act: "action", id: x.id })));
    return d;
  }
  return el("div");
}
function renderPiece(p) {
  var _a;
  switch (p.t) {
    case "brand":
      return el("span", "brand", null, p.text);
    case "heading":
      return el("span", "heading", null, p.text);
    case "title": {
      const e = el("span", "title");
      e.append(el("b", null, null, p.text));
      if (p.sub) e.append(el("span", "sub", null, p.sub));
      return e;
    }
    case "boards": {
      const e = el("span", "boards");
      if (p.intro) e.append(el("span", "intro", null, "Intro"));
      for (let n = 1; n <= p.count; n++) e.append(el("i", cx("num", (_a = p.marks) == null ? void 0 : _a[n], n === p.current && "current"), null, String(n), { act: "board", n }));
      return e;
    }
    case "circles": {
      const e = el("span", "circles");
      if (p.label) e.append(el("span", "clabel", null, p.label));
      p.marks.forEach((m) => e.append(el("i", `dot ${m}`)));
      return e;
    }
    case "button": {
      const b = el("span", `btn ${p.style || "plain"}`, null, p.text, { act: "action", id: actionId(p) });
      if (p.title) {
        b.dataset.tip = p.title;
        b.setAttribute("aria-label", p.title);
      }
      return b;
    }
    case "source": {
      const e = el("span", "source");
      e.append(el("b", null, null, p.text), el("span", "sub", null, p.sub));
      return e;
    }
    case "pill":
      return el("span", `pill ${p.tone || "grey"}`, null, p.text, { act: "action", id: actionId(p) });
    case "badge":
      return el("span", `badge ${p.tone || "info"}`, null, p.text);
    case "url":
      return el("span", "url", null, p.text);
    case "avatar":
      return el("span", "avatar", null, p.text);
    case "seg": {
      const e = el("span", "tabs");
      p.items.forEach((x) => e.append(el("span", x === p.active ? "tab on" : "tab", null, x, { act: p.act, value: x.toLowerCase() })));
      return e;
    }
    case "tabs": {
      const e = el("span", "tabs");
      p.items.forEach((x) => e.append(el("span", x === p.active ? "tab on" : "tab", null, x, { act: "mode", mode: x })));
      return e;
    }
    default:
      return el("span");
  }
}
function renderChrome(it) {
  const e = el("div", cx("bg-chrome", "bg-abs", it.layout, it.kind), box(it));
  for (const side of ["left", "right"]) {
    const g = el("div", `grp ${side}`);
    it[side].forEach((p) => {
      const n = renderPiece(p);
      if (p.planned) n.classList.add("planned");
      g.append(n);
    });
    e.append(g);
  }
  return e;
}
function renderTextHand(it) {
  const e = el("div", cx("bg-texthand", "bg-abs", it.alignRight && "right", it.rich && "rich", it.inline && "inline"), box(it, { fontSize: `${it.font}px`, lineHeight: `${it.lh}px` }));
  for (const l of it.lines) {
    const ln = el("div", "ln");
    ln.append(el("span", cx("s", l.red && "red"), null, l.symbol));
    if (typeof l.ranks === "string") ln.append(el("span", "rk", null, l.ranks));
    else {
      for (const r of l.ranks) {
        const sp = el(
          "span",
          cx("rk", r.played && "played", r.playable && "playable", r.diverged && "div", r.current && "cur", r.focus && "focus"),
          null,
          r.rank,
          r.playable ? { act: "card", card: r.code, seat: it.seat, table: it.table } : r.played ? { act: "trick", n: r.trick, table: it.table } : null
        );
        if (r.played) sp.append(el("sup", cx(r.lead && "lead", r.win && "win"), null, String(r.trick)));
        ln.append(sp);
      }
    }
    e.append(ln);
  }
  return e;
}
function renderTileHead(it) {
  var _a, _b, _c, _d, _e;
  const e = el("div", cx("bg-tilehead", "bg-abs", it.watched && "watched", it.compact && "compact", it.help && "help", it.takenOver && "taken", it.jumped && "jumped"), box(it), null, { table: it.name });
  const l = el("span", "lhs");
  l.append(el("b", null, null, it.name));
  if (it.status) l.append(el("span", cx("tchip", it.status), null, it.status));
  if (it.contract) {
    const c = el("span", "tchip contract");
    chipParts(c, it.contract);
    l.append(c);
  }
  if (it.takenOver && !it.compact) l.append(el("span", "tchip taken", null, "You"));
  if (it.help) l.append(el("span", cx("helpme", ((_a = it.planned) == null ? void 0 : _a.help) && "planned"), null, it.compact ? "Help!" : `Help: ${it.help.name}`));
  if (it.waiting) l.append(el("span", cx("wait", it.waiting.level), null, `${it.waiting.seat} ${it.waiting.text}`));
  if (it.diverged) l.append(el("span", "tchip div", null, `⚑ ${it.diverged}`));
  const r = el("span", "rhs");
  if (it.canBid) r.append(el("span", cx("tbtn", it.bidOpen && "on", ((_b = it.planned) == null ? void 0 : _b.bid) && "planned"), null, "Bid…", { act: "tilebid" }));
  if (it.canClaim) r.append(el("span", cx("tbtn", ((_c = it.planned) == null ? void 0 : _c.claim) && "planned"), null, "Claim", { act: "claim" }));
  const rs = el("span", cx("tbtn", "icon", ((_d = it.planned) == null ? void 0 : _d.restart) && "planned"), null, "↺", { act: "action", id: "restart" });
  tip(rs, "Restart this deal");
  const u = el("span", cx("tbtn", "icon", ((_e = it.planned) == null ? void 0 : _e.undo) && "planned"), null, "↶", { act: "action", id: "undo" });
  tip(u, "Undo the last call or card");
  const m = el("span", cx("tbtn", "icon", it.menuOpen && "on"), null, "⋯", { act: "tilemenu" });
  tip(m, "More for this table");
  r.append(rs, u, m);
  e.append(l, r);
  return e;
}
function renderMenu(it) {
  const e = el("div", "bg-menu bg-abs", box({ x: it.x, y: it.y, w: it.w }), null, { table: it.table });
  it.entries.forEach((x) => e.append(el("span", cx("mi", x.planned && "planned"), null, x.label, { act: "action", id: x.id })));
  return e;
}
function renderPopup(it) {
  const e = el("div", "bg-popup bg-abs", box(it));
  e.append(el("div", "ptitle", null, "Auction"), renderAuctionGrid(it.grid));
  return e;
}
const ITEM = {
  chrome: renderChrome,
  tilebody: (it) => el("div", "bg-tilebody bg-abs", box(it), null, { table: it.table }),
  grid: (it) => {
    const e = el("div", "bg-gridbox bg-abs", box(it), null, { table: it.table });
    e.append(renderAuctionGrid(it.grid, true, it.tiny));
    return e;
  },
  bbox: (it) => {
    const e = el("div", "bg-abs", box({ x: it.x, y: it.y }, { zIndex: 45, transform: `scale(${it.scale ?? 1})`, transformOrigin: "0 0" }), null, { table: it.table });
    e.append(renderBiddingBox(it));
    return e;
  },
  tilehead: renderTileHead,
  menu: renderMenu,
  felt: (it) => el("div", "bg-felt bg-abs", box(it)),
  frame: (it) => el("div", "bg-frame bg-abs", box(it)),
  row: (it) => it.cards.map((c) => renderCard(c)),
  side: (it) => it.cards.map((c) => renderCard(c, "bg-mini")),
  backs: (it) => el("div", "bg-backs bg-abs", box(it)),
  texthand: renderTextHand,
  label: renderLabel,
  bid: renderBid,
  trick: renderTrick,
  lastlabel: (it) => {
    const e = el("div", "bg-lastlabel bg-abs", box(it, { fontSize: `${it.font}px`, zIndex: it.z }), null, { act: "lasttrick", value: it.value });
    e.append(el("b", null, null, it.title), el("span", null, null, it.sub));
    return e;
  },
  board: renderBoard,
  counter: renderCounter,
  chip: renderChip,
  result: renderResult,
  popup: renderPopup,
  page: renderPage
};
function renderPage(it) {
  const bg = el("div", "bg-pagebg bg-abs", box(it));
  const sheet = el("div", "bg-page bg-abs", box(it.sheet));
  sheet.append(el("h2", null, null, it.title));
  it.lines.forEach((l) => sheet.append(el("p", null, null, l)));
  bg.append(sheet);
  return bg;
}
function renderPlan(container, plan, { width, height } = {}) {
  var _a, _b;
  const scale = width ? fitScale(plan.canvas, width, height ?? Infinity) : 1;
  const outer = el("div", "bg-outer", { width: `${plan.canvas.w * scale}px`, height: `${plan.canvas.h * scale}px`, overflow: "hidden" });
  const stage = el("div", cx("bg-stage", ((_a = plan.panel) == null ? void 0 : _a.side) === "bottom" && "panel-bottom"), { width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, transform: `scale(${scale})` });
  let desk = null;
  for (const it of plan.items) {
    if (it.type === "desk") {
      const d = el("div", "bg-desk bg-abs", box(it));
      desk = el("div", "bg-desk-inner", { height: `${it.contentH}px` });
      d.append(desk);
      stage.append(d);
      continue;
    }
    const out = ITEM[it.type] ? ITEM[it.type](it) : null;
    const host = it.inDesk && desk ? desk : stage;
    if (Array.isArray(out)) host.append(...out);
    else if (out) host.append(out);
  }
  if (plan.panel) {
    const p = el("div", cx("bg-panel bg-abs", plan.panel.floating && "floating"), box(plan.panel));
    plan.panel.blocks.forEach((b) => p.append(renderPanelBlock(b)));
    stage.append(p);
  }
  outer.append(stage);
  const typed = /* @__PURE__ */ new Map();
  let focused = null;
  for (const i of container.querySelectorAll("input[data-key]")) {
    typed.set(`${i.dataset.key}|${i.dataset.reset}`, i.value);
    if (i === document.activeElement) focused = { k: `${i.dataset.key}|${i.dataset.reset}`, a: i.selectionStart, b: i.selectionEnd };
  }
  container.replaceChildren(outer);
  for (const i of outer.querySelectorAll("input[data-key]")) {
    const k = `${i.dataset.key}|${i.dataset.reset}`;
    if (typed.has(k)) i.value = typed.get(k);
    if (focused && focused.k === k) {
      i.focus();
      i.setSelectionRange(focused.a, focused.b);
    }
  }
  if (desk && ((_b = plan.meta) == null ? void 0 : _b.deskScroll) != null) desk.parentElement.scrollTop = plan.meta.deskScroll;
  return outer;
}
function renderScene(container, scene, opts) {
  return renderPlan(container, buildPlan(scene, opts), opts);
}
function createTable(container, scene, opts = {}) {
  let current = scene;
  let ui = {};
  let size = { width: opts.width, height: opts.height };
  const draw = () => renderPlan(container, buildPlan(current, { ...opts, ui, interactive: opts.interactive ?? true }), size);
  const onClick = (e) => {
    var _a;
    const ev = eventFrom(e.target, container);
    if (!ev) return;
    const next = uiReduce(ui, ev);
    if (next) {
      ui = next;
      draw();
      return;
    }
    const after = uiAfter(ui);
    if (after !== ui) {
      ui = after;
      draw();
    }
    (_a = opts.on) == null ? void 0 : _a.call(opts, ev);
  };
  const onKey = (e) => {
    var _a, _b;
    if (e.key !== "Enter" || !((_b = (_a = e.target).closest) == null ? void 0 : _b.call(_a, ".answerbox"))) return;
    const btn = e.target.closest(".answerbox").querySelector('[data-act="send"]');
    if (btn) {
      e.preventDefault();
      onClick({ target: btn });
    }
  };
  container.addEventListener("click", onClick);
  container.addEventListener("keydown", onKey);
  const stopDrag = seatDrag(container, (ev) => {
    var _a;
    return (_a = opts.on) == null ? void 0 : _a.call(opts, ev);
  });
  draw();
  return {
    update(next) {
      current = next;
      ui = { ...ui, level: null };
      draw();
    },
    resize(width, height) {
      size = { width, height };
      draw();
    },
    destroy() {
      stopDrag();
      container.removeEventListener("click", onClick);
      container.removeEventListener("keydown", onKey);
      container.replaceChildren();
    }
  };
}
export {
  createTable,
  renderAuctionGrid,
  renderBid,
  renderBoard,
  renderCard,
  renderChip,
  renderChrome,
  renderCounter,
  renderLabel,
  renderMenu,
  renderPlan,
  renderPopup,
  renderResult,
  renderScene,
  renderTextHand,
  renderTileHead,
  renderTrick
};
