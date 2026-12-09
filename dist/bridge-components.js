const SUITS = ["S", "H", "D", "C"];
const RANKS = ["A", "K", "Q", "J", "T", "9", "8", "7", "6", "5", "4", "3", "2"];
const SYMBOL = { S: "♠", H: "♥", D: "♦", C: "♣", NT: "NT" };
const RED = /* @__PURE__ */ new Set(["H", "D"]);
const isRed = (suit) => RED.has(suit);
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
const LAYOUTS = {
  wide: { label: "Wide 16:9", w: 1600, h: 900, side: "right", panel: { compact: 420, reading: 600 } },
  standard: { label: "Standard 3:2", w: 1500, h: 1e3, side: "right", panel: { compact: 400, reading: 560 } },
  tall: { label: "Tall 3:4", w: 900, h: 1200, side: "bottom", panel: { compact: 320, reading: 480 } }
};
const CHROME_H = { wide: 64, standard: 68, tall: 112 };
function canvasFor(key, { panel = "compact", chrome = false } = {}) {
  const L = LAYOUTS[key];
  if (!L) throw new Error(`unknown layout: ${key}`);
  const top = chrome ? CHROME_H[key] : 0;
  const H = L.h - top;
  const base = { label: L.label, w: L.w, h: L.h, chrome: chrome ? { x: 0, y: 0, w: L.w, h: top } : null };
  if (panel === "none" || panel === false) return { ...base, table: { x: 0, y: top, w: L.w, h: H }, panel: null, corners: "table" };
  const size = L.panel[panel] ?? L.panel.compact;
  if (L.side === "right") {
    return { ...base, table: { x: 0, y: top, w: L.w - size, h: H }, panel: { x: L.w - size, y: top, w: size, h: H }, corners: "table" };
  }
  return { ...base, table: { x: 0, y: top, w: L.w, h: H - size }, panel: { x: 0, y: L.h - size, w: L.w, h: size }, corners: "panel" };
}
function fitScale(canvas, boxW, boxH = Infinity) {
  return Math.min(boxW / canvas.w, boxH / canvas.h);
}
const VUL_SIDES = { None: [], NS: ["ns"], EW: ["ew"], All: ["ns", "ew"], Both: ["ns", "ew"] };
const isVul = (vul, seat) => (VUL_SIDES[vul] || []).includes(sideOf(seat));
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
function callFace(c) {
  if (c.kind === "pass") return { kind: "pass", lines: ["PASS"], vertical: true };
  if (c.kind === "double") return { kind: "double", lines: ["X"] };
  if (c.kind === "redouble") return { kind: "redouble", lines: ["X", "X"] };
  return { kind: "bid", lines: [String(c.level), SYMBOL[c.strain]], red: isRed(c.strain), nt: c.strain === "NT" };
}
function tableGeometry(rect, corners) {
  const { w, h } = rect;
  const pad = Math.round(Math.min(w, h) * 0.022);
  const cornerW = corners === "table" ? 150 : 0;
  const labelH = 30;
  const rowAvail = w - 2 * pad - 2 * cornerW;
  const suitGap = 10;
  let ch = Math.max(90, Math.min(150, Math.round(h * 0.15)));
  let cw, step;
  for (; ; ) {
    cw = Math.round(ch * 0.68);
    step = Math.min(cw + 5, Math.floor((rowAvail - cw - 3 * suitGap) / 12));
    if (step >= cw * 0.5 || ch <= 90) break;
    ch -= 4;
  }
  const topY = pad;
  const botY = h - pad - ch;
  const y0 = topY + ch + labelH + 10;
  const y1 = botY - labelH - 10;
  const sideW = Math.round(w * 0.27);
  const mh = Math.round(Math.min(ch * 0.62, (y1 - y0 - labelH - 4 - 3 * 6) / 4));
  const mw = Math.round(mh * 0.82);
  const sstep = Math.round(mw * 0.46);
  const cx0 = pad + sideW + 12;
  const cx1 = w - pad - sideW - 12;
  return { w, h, pad, cornerW, labelH, rowAvail, suitGap, ch, cw, step, topY, botY, y0, y1, sideW, mh, mw, sstep, cx0, cx1, mx: (cx0 + cx1) / 2, my: (y0 + y1) / 2 };
}
function buildPlan(scene, opts) {
  var _a;
  const orientation = opts.orientation || scene.orientation || "compass";
  const viewer = opts.viewer || scene.viewer || null;
  const panelMode = opts.panel || (scene.panel === false ? "none" : ((_a = scene.panel) == null ? void 0 : _a.mode) || "compact");
  const canvas = canvasFor(opts.layout, { panel: panelMode, chrome: !!scene.chrome && opts.chrome !== false });
  const T = canvas.table;
  const G = tableGeometry(T, canvas.corners);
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
  const hands = play ? remainingHands(deal, play.bySeat) : deal;
  const leadMade = !!(play && (scene.played || []).length) || stage === "review";
  const shown = stage === "review" ? new Set(SEATS) : visibleSeats(scene, viewer, contract, leadMade);
  const trump = contract ? contract.strain : null;
  const pos = screenSeats(viewer, orientation);
  const at = (p) => ({ x: T.x + p.x, y: T.y + p.y });
  const toAct = stage === "bidding" ? complete ? null : SEATS[(SEATS.indexOf(dealer) + auction.length) % 4] : stage === "play" && play ? play.next : null;
  if (canvas.chrome) add({ type: "chrome", ...canvas.chrome, layout: opts.layout, left: scene.chrome.left || [], right: scene.chrome.right || [] });
  add({ type: "felt", ...at({ x: 0, y: 0 }), w: T.w, h: T.h });
  const labelFor = (seat) => {
    var _a2;
    const names = scene.names || {};
    const name = scene.aliases ? ((_a2 = scene.aliasNames) == null ? void 0 : _a2[seat]) || SEAT_NAME[seat] : names[seat] || "";
    const rel = orientation === "viewer" ? relation(viewer, seat) : null;
    const role = contract && stage !== "bidding" ? seat === contract.declarer ? "Declarer" : seat === partnerOf(contract.declarer) ? "Dummy" : null : null;
    return {
      seat,
      name: name || rel || "",
      sub: [name && rel ? rel : null, role].filter(Boolean).join(" · "),
      dealer: seat === dealer,
      vul: isVul(scene.vul, seat),
      active: seat === toAct
    };
  };
  for (const p of ["top", "bottom"]) {
    const seat = pos[p];
    const rowY = p === "top" ? G.topY : G.botY;
    const labY = p === "top" ? rowY + G.ch + 4 : rowY - G.labelH - 4;
    if (shown.has(seat)) {
      const hand = hands[seat];
      const order = suitOrder(hand, trump);
      const n = order.reduce((k2, s) => k2 + hand[s].length, 0);
      const width = n ? G.cw + (n - 1) * G.step + (order.length - 1) * G.suitGap : 0;
      let x = G.pad + G.cornerW + Math.max(0, (G.rowAvail - width) / 2);
      const cards = [];
      const playable = scene.playable && seat === toAct;
      order.forEach((s, si) => {
        if (si) x += G.suitGap;
        hand[s].forEach((r) => {
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y: rowY }), w: G.cw, h: G.ch, iw: Math.min(G.step, G.cw), playable });
          x += G.step;
        });
      });
      add({ type: "row", seat, cards, font: Math.round(G.cw * 0.6) });
      const lx = cards.length ? cards[0].x - T.x : G.pad + G.cornerW;
      add({ type: "label", ...labelFor(seat), ...at({ x: lx, y: labY }), h: G.labelH });
    } else {
      const bw = Math.round(G.cw * 2.4);
      const bh = Math.round(G.ch * 0.8);
      const bx = (G.w - bw) / 2;
      const by = p === "top" ? rowY : rowY + G.ch - bh;
      add({ type: "backs", ...at({ x: bx, y: by }), w: bw, h: bh });
      add({ type: "label", ...labelFor(seat), ...at({ x: bx + bw + 14, y: by + bh / 2 - G.labelH / 2 }), h: G.labelH });
    }
  }
  for (const p of ["left", "right"]) {
    const seat = pos[p];
    const right = p === "right";
    if (shown.has(seat)) {
      const hand = hands[seat];
      const rows = [];
      let y = G.y0 + G.labelH + 4;
      for (const s of suitOrder(hand, trump)) {
        const cards = hand[s];
        const width = G.mw + (cards.length - 1) * G.sstep;
        let x = right ? G.w - G.pad - width : G.pad;
        rows.push(cards.map((r) => {
          const c = { suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y }), w: G.mw, h: G.mh, iw: G.sstep };
          x += G.sstep;
          return c;
        }));
        y += G.mh + 6;
      }
      add({ type: "side", seat, cards: rows.flat(), font: Math.round(G.mh * 0.42) });
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right });
    } else {
      const bw = Math.round(G.mw * 1.15);
      const bh = Math.round((G.y1 - G.y0) * 0.5);
      const bx = right ? G.w - G.pad - bw : G.pad;
      const by = G.my - bh / 2;
      add({ type: "backs", ...at({ x: bx, y: by }), w: bw, h: bh });
      add({ type: "label", ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: by - G.labelH - 6 }), h: G.labelH, alignRight: right });
    }
  }
  if (stage === "bidding") {
    const stacks = stacksBySeat(auction, dealer);
    const bw = Math.round(G.cw * 0.95);
    const bh = Math.round(G.ch * 0.6);
    const font = Math.round(bh * 0.36);
    const maxSpan = (G.cx1 - G.cx0) / 2 - 8;
    for (const p of ["top", "right", "bottom", "left"]) {
      const calls = stacks[pos[p]];
      const n = calls.length;
      if (!n) continue;
      const reveal = n > 1 ? Math.min(Math.round(font * 1.3), (maxSpan - bw) / (n - 1)) : 0;
      const total = bw + (n - 1) * reveal;
      let right, y;
      if (p === "bottom") {
        right = G.mx + total / 2;
        y = G.y1 - bh - 6;
      }
      if (p === "top") {
        right = G.mx + total / 2;
        y = G.y0 + 6;
      }
      if (p === "left") {
        right = G.cx0 + total;
        y = G.my - bh / 2;
      }
      if (p === "right") {
        right = G.cx1;
        y = G.my - bh / 2;
      }
      calls.forEach((c, j) => {
        add({ type: "bid", ...at({ x: right - bw - j * reveal, y }), w: bw, h: bh, font, z: 10 + j, face: callFace(c), first: c.first, latest: c.latest, seat: c.seat });
      });
    }
  } else if (stage === "play" && play) {
    const tw = Math.round(G.cw * 0.92);
    const th = Math.round(G.ch * 0.92);
    const spots = {
      top: { x: G.mx - tw / 2, y: G.y0 + 4 },
      bottom: { x: G.mx - tw / 2, y: G.y1 - th - 4 },
      left: { x: G.mx - tw / 2 - tw * 1.2, y: G.my - th / 2 },
      right: { x: G.mx - tw / 2 + tw * 1.2, y: G.my - th / 2 }
    };
    const shownTrick = play.current.plays.length ? play.current : play.completed[play.completed.length - 1];
    if (shownTrick) {
      const posOf = Object.fromEntries(Object.entries(pos).map(([k2, s]) => [s, k2]));
      shownTrick.plays.forEach((pl, i) => {
        const sp = spots[posOf[pl.seat]];
        const s = pl.card[0];
        add({ type: "trick", ...at(sp), w: tw, h: th, font: Math.round(tw * 0.55), suit: s, rank: rankLabel(pl.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, z: 5 + i });
      });
    }
  } else if (stage === "review" && contract) {
    const tricks = play ? play.tricks : { ns: 0, ew: 0 };
    const text = scene.result || resultText(contract, tricks, (scene.played || []).length) || "";
    add({ type: "result", ...at({ x: G.cx0, y: G.my - 60 }), w: G.cx1 - G.cx0, h: 120, contract: chipText(contract), text });
  }
  const k = G.ch / 135;
  const bs = Math.round(96 * Math.max(0.8, k));
  const counterW = Math.round(168 * k);
  const counterH = Math.round(112 * k);
  const chipH = Math.round(52 * k);
  let boardAt, counterAt;
  if (canvas.corners === "table") {
    boardAt = at({ x: G.pad, y: G.pad });
    counterAt = at({ x: G.pad, y: G.h - G.pad - counterH - 10 - chipH });
  } else {
    const P = canvas.panel;
    boardAt = { x: P.x + 20, y: P.y + 20 };
    counterAt = { x: P.x + 20 + bs + 24, y: P.y + 20 };
  }
  add({ type: "board", ...boardAt, w: bs, h: bs, font: Math.round(bs * 0.3), number: scene.board || 1, ...boardBars(scene, pos) });
  if (contract && stage === "play") {
    const viewerSide = sideOf(orientation === "viewer" && viewer ? viewer : "S");
    const cs = counterState(contract, play.tricks, viewerSide);
    const usW = Math.round(counterW * 0.39);
    const themX = Math.round(counterW * 0.31);
    const themY = Math.round(counterH * 0.45);
    add({
      type: "counter",
      ...counterAt,
      w: counterW,
      h: counterH,
      font: Math.round(16 * k),
      us: { ...cs.us, x: 0, y: 0, w: usW, h: counterH, padBottom: Math.round(9 * k) },
      them: { ...cs.them, x: themX, y: themY, w: counterW - themX, h: counterH - themY, padBottom: Math.round(9 * k), padLeft: usW - themX }
    });
    add({ type: "chip", x: counterAt.x, y: counterAt.y + counterH + 10, h: chipH, font: Math.round(chipH * 0.72), ...chipText(contract) });
  }
  let panel = null;
  if (canvas.panel) {
    const P = canvas.panel;
    const inset = canvas.corners === "panel" ? bs + 24 + counterW + 44 : 0;
    const blocks = [];
    const pc = scene.panel || {};
    if (pc.title) blocks.push({ type: "title", text: pc.title });
    if (pc.narrative) blocks.push({ type: "text", paragraphs: String(pc.narrative).split(/\n\s*\n/) });
    if (stage === "bidding" && pc.biddingBox) blocks.push({ type: "biddingbox", ...biddingBoxState(auction, dealer) });
    if (stage !== "bidding" && auction.length) {
      const first = orientation === "viewer" && viewer ? lhoOf(viewer) : "W";
      const grid = auctionRows(auction, dealer, first);
      blocks.push({ type: "auction", columns: grid.columns, rows: grid.rows.map((r) => r.map((c) => c ? { ...callFace(c), seat: c.seat } : null)) });
    }
    panel = { x: P.x + inset, y: P.y, w: P.w - inset, h: P.h, blocks };
  }
  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage, contract, orientation, viewer, panelMode } };
}
function chipText(contract) {
  return { level: String(contract.level), strain: SYMBOL[contract.strain], red: isRed(contract.strain), nt: contract.strain === "NT", declarer: contract.declarer, doubled: ["", "X", "XX"][contract.doubled] };
}
function boardBars(scene, pos) {
  const bars = {};
  for (const [p, seat] of Object.entries(pos)) bars[p] = isVul(scene.vul, seat);
  const dealer = scene.dealer || "N";
  const dealerPos = Object.entries(pos).find(([, s]) => s === dealer)[0];
  return { bars, dealerPos };
}
function biddingBoxState(auction, dealer) {
  const calls = seatedCalls(auction, dealer);
  const lastBid = [...calls].reverse().find((c) => c.kind === "bid");
  const minLevel = lastBid ? lastBid.level + (lastBid.strain === "NT" ? 1 : 0) : 1;
  return { minLevel, levels: [1, 2, 3, 4, 5, 6, 7], strains: SUITS.slice().reverse().concat(["NT"]).map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s) })) };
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
function el(tag, cls, style, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (style) Object.assign(e.style, style);
  if (text != null) e.textContent = text;
  return e;
}
function cardIndex(c, font) {
  const idx = el("div", "bg-idx", { width: `${c.iw}px`, fontSize: `${font}px` });
  idx.append(el("span", "r", null, c.rank), el("span", "s", null, c.symbol));
  return idx;
}
function renderCard(c, font, cls = "bg-card") {
  const e = el("div", `${cls} bg-abs${c.red ? " red" : ""}${c.playable ? " playable" : ""}`, box(c));
  e.dataset.card = c.suit + c.rank;
  e.append(cardIndex(c, font));
  return e;
}
function renderLabel(it) {
  const e = el("div", `bg-label bg-abs${it.vul ? " vul" : ""}${it.active ? " active" : ""}${it.alignRight ? " right" : ""}`, box({ x: it.x, y: it.y, h: it.h }));
  e.append(el("span", "seat", null, it.seat));
  if (it.name) e.append(el("span", "name", null, it.name));
  if (it.sub) e.append(el("span", "sub", null, it.sub));
  if (it.dealer) e.append(el("span", "dlr", null, "D"));
  return e;
}
function renderBid(it) {
  const f = it.face;
  const e = el("div", `bg-bid bg-abs ${f.kind}${f.red ? " red" : ""}${it.first ? " first" : ""}${it.latest ? " latest" : ""}`, box(it, { fontSize: `${it.font}px`, zIndex: it.z }));
  const face = el("div", "face");
  f.lines.forEach((line, i) => face.append(el("span", i === 1 && f.nt ? "nt" : null, null, line)));
  e.append(face);
  return e;
}
function renderTrick(it) {
  const e = el("div", `bg-trick bg-abs${it.red ? " red" : ""}${it.lead ? " lead" : ""}`, box(it, { fontSize: `${it.font}px`, zIndex: it.z }));
  e.append(el("span", "r", null, it.rank), el("span", "s", null, it.symbol));
  return e;
}
function renderBoard(it) {
  const e = el("div", "bg-board", box(it, { fontSize: `${it.font}px` }));
  for (const p of ["top", "right", "bottom", "left"]) e.append(el("div", `bar ${p}${it.bars[p] ? " vul" : ""}`));
  e.append(el("div", "num", null, String(it.number)));
  e.append(el("div", "d", { ...DEALER_SPOT[it.dealerPos], fontSize: `${Math.round(it.font * 0.6)}px` }, "D"));
  return e;
}
function renderCounter(it) {
  const e = el("div", "bg-counter bg-abs", box(it, { fontSize: `${it.font}px` }));
  for (const key of ["them", "us"]) {
    const a = it[key];
    const arm = el("div", `arm ${key}${a.reached ? " reached" : ""}`, box(a, { paddingBottom: `${a.padBottom}px`, ...a.padLeft ? { paddingLeft: `${a.padLeft}px` } : {} }));
    arm.append(el("span", "n", null, String(a.count)), el("span", "of", null, `of ${a.need}`));
    e.append(arm);
  }
  return e;
}
function renderChip(it) {
  const e = el("div", "bg-chip bg-abs", box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` }));
  e.append(el("span", "level", null, it.level), el("span", `strain${it.red ? " red" : ""}${it.nt ? " nt" : ""}`, null, it.strain));
  if (it.doubled) e.append(el("span", "dbl", null, it.doubled));
  e.append(el("span", "decl", null, it.declarer));
  return e;
}
function renderResult(it) {
  const e = el("div", "bg-result bg-abs", box(it));
  const c = el("div", "c");
  c.append(document.createTextNode(it.contract.level), el("span", it.contract.red ? "red" : null, null, it.contract.strain), document.createTextNode(` ${it.contract.declarer}`));
  e.append(c, el("div", "t", null, it.text));
  return e;
}
function renderPanelBlock(b) {
  if (b.type === "title") return el("h3", null, null, b.text);
  if (b.type === "text") {
    const d = el("div", "text");
    b.paragraphs.forEach((para) => d.append(el("p", null, null, para)));
    return d;
  }
  if (b.type === "auction") {
    const t = el("table", "auction");
    const body = el("tbody");
    t.append(body);
    const hr = el("tr");
    b.columns.forEach((c) => hr.append(el("th", null, null, c)));
    body.append(hr);
    for (const row of b.rows) {
      const tr = el("tr");
      for (let i = 0; i < 4; i++) {
        const c = row[i];
        const td = el("td", c ? c.kind === "pass" ? "pass" : c.red ? "red" : null : null);
        if (c) td.textContent = c.kind === "pass" ? "Pass" : c.lines.join("");
        tr.append(td);
      }
      body.append(tr);
    }
    return t;
  }
  if (b.type === "biddingbox") {
    const w = el("div", "bg-bbox");
    const lv = el("div", "rowb levels");
    b.levels.forEach((l) => lv.append(el("span", l < b.minLevel ? "off" : null, null, String(l))));
    const st = el("div", "rowb strains");
    b.strains.forEach((s) => st.append(el("span", s.red ? "red" : null, null, s.symbol)));
    const calls = el("div", "rowb calls");
    calls.append(el("span", "pass", null, "Pass"), el("span", "double", null, "X"), el("span", "redouble off", null, "XX"));
    w.append(lv, st, calls);
    return w;
  }
  return el("div");
}
function renderPiece(p) {
  switch (p.t) {
    case "brand":
      return el("span", "brand", null, p.text);
    case "title": {
      const e = el("span", "title");
      e.append(el("b", null, null, p.text));
      if (p.sub) e.append(el("span", "sub", null, p.sub));
      return e;
    }
    case "circles": {
      const e = el("span", "circles");
      if (p.label) e.append(el("span", "clabel", null, p.label));
      p.marks.forEach((m) => e.append(el("i", `dot ${m}`)));
      return e;
    }
    case "button":
      return el("span", `btn ${p.style || "plain"}`, null, p.text);
    case "badge":
      return el("span", `badge ${p.tone || "info"}`, null, p.text);
    case "url":
      return el("span", "url", null, p.text);
    case "avatar":
      return el("span", "avatar", null, p.text);
    case "tabs": {
      const e = el("span", "tabs");
      p.items.forEach((x) => e.append(el("span", x === p.active ? "tab on" : "tab", null, x)));
      return e;
    }
    default:
      return el("span");
  }
}
function renderChrome(it) {
  const e = el("div", `bg-chrome bg-abs ${it.layout}`, box(it));
  for (const side of ["left", "right"]) {
    const g = el("div", `grp ${side}`);
    it[side].forEach((p) => g.append(renderPiece(p)));
    e.append(g);
  }
  return e;
}
const ITEM = {
  chrome: renderChrome,
  felt: (it) => el("div", "bg-felt bg-abs", box(it)),
  row: (it) => it.cards.map((c) => renderCard(c, it.font)),
  side: (it) => it.cards.map((c) => renderCard(c, it.font, "bg-mini")),
  backs: (it) => el("div", "bg-backs bg-abs", box(it)),
  label: renderLabel,
  bid: renderBid,
  trick: renderTrick,
  board: renderBoard,
  counter: renderCounter,
  chip: renderChip,
  result: renderResult
};
function renderPlan(container, plan, { width, height } = {}) {
  const scale = width ? fitScale(plan.canvas, width, height ?? Infinity) : 1;
  const outer = el("div", "bg-outer", { width: `${plan.canvas.w * scale}px`, height: `${plan.canvas.h * scale}px`, overflow: "hidden" });
  const stage = el("div", `bg-stage${plan.panel && plan.panel.y > 0 ? " panel-bottom" : ""}`, { width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, transform: `scale(${scale})` });
  for (const it of plan.items) {
    const out = ITEM[it.type] ? ITEM[it.type](it) : null;
    if (Array.isArray(out)) stage.append(...out);
    else if (out) stage.append(out);
  }
  if (plan.panel) {
    const p = el("div", "bg-panel bg-abs", box(plan.panel));
    plan.panel.blocks.forEach((b) => p.append(renderPanelBlock(b)));
    stage.append(p);
  }
  outer.append(stage);
  container.replaceChildren(outer);
  return outer;
}
function renderScene(container, scene, opts) {
  return renderPlan(container, buildPlan(scene, opts), opts);
}
export {
  renderBid,
  renderBoard,
  renderCard,
  renderChip,
  renderChrome,
  renderCounter,
  renderLabel,
  renderPlan,
  renderResult,
  renderScene,
  renderTrick
};
