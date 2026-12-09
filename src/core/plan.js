// The render plan: a scene + a layout + an orientation → a flat list of
// positioned items in the layout's logical px. Both renderers (Vue and plain
// JS) only turn plan items into elements with the shared CSS classes, so the
// two cannot disagree about geometry. All sizing lives here.

import { SUITS, SYMBOL, isRed, parseDeal, rankLabel, suitOrder } from './cards.js'
import { finalContract, isComplete, seatedCalls, stacksBySeat, auctionRows } from './auction.js'
import { counterState, remainingHands, replay, resultText } from './play.js'
import { canvasFor } from './layouts.js'
import { SEATS, SEAT_NAME, partnerOf, relation, screenSeats, sideOf, lhoOf } from './seats.js'

const VUL_SIDES = { None: [], NS: ['ns'], EW: ['ew'], All: ['ns', 'ew'], Both: ['ns', 'ew'] }
const isVul = (vul, seat) => (VUL_SIDES[vul] || []).includes(sideOf(seat))

/** Resolve a scene's `show` list (seats or role words) to seats. */
export function visibleSeats(scene, viewer, contract, leadMade) {
  const out = new Set()
  for (const t of scene.show || ['you']) {
    if (t === 'all') SEATS.forEach((s) => out.add(s))
    else if (t === 'you') viewer && out.add(viewer)
    else if (t === 'partner') viewer && out.add(partnerOf(viewer))
    else if (t === 'declarer') contract && out.add(contract.declarer)
    else if (t === 'dummy') contract && leadMade && out.add(partnerOf(contract.declarer))
    else if (SEATS.includes(t)) out.add(t)
  }
  return out
}

function callFace(c) {
  if (c.kind === 'pass') return { kind: 'pass', lines: ['PASS'], vertical: true }
  if (c.kind === 'double') return { kind: 'double', lines: ['X'] }
  if (c.kind === 'redouble') return { kind: 'redouble', lines: ['X', 'X'] }
  return { kind: 'bid', lines: [String(c.level), SYMBOL[c.strain]], red: isRed(c.strain), nt: c.strain === 'NT' }
}

/** Table geometry for a table rect — card sizes, rows, the middle band, the centre. */
export function tableGeometry(rect, corners) {
  const { w, h } = rect
  const pad = Math.round(Math.min(w, h) * 0.022)
  const cornerW = corners === 'table' ? 150 : 0
  const labelH = 30
  const rowAvail = w - 2 * pad - 2 * cornerW
  const suitGap = 10
  let ch = Math.max(90, Math.min(150, Math.round(h * 0.15)))
  let cw, step
  for (;;) {
    cw = Math.round(ch * 0.68)
    step = Math.min(cw + 5, Math.floor((rowAvail - cw - 3 * suitGap) / 12))
    if (step >= cw * 0.5 || ch <= 90) break
    ch -= 4
  }
  const topY = pad
  const botY = h - pad - ch
  const y0 = topY + ch + labelH + 10
  const y1 = botY - labelH - 10
  const sideW = Math.round(w * 0.27)
  const mh = Math.round(Math.min(ch * 0.62, (y1 - y0 - labelH - 4 - 3 * 6) / 4))
  const mw = Math.round(mh * 0.82)
  const sstep = Math.round(mw * 0.46)
  const cx0 = pad + sideW + 12
  const cx1 = w - pad - sideW - 12
  return { w, h, pad, cornerW, labelH, rowAvail, suitGap, ch, cw, step, topY, botY, y0, y1, sideW, mh, mw, sstep, cx0, cx1, mx: (cx0 + cx1) / 2, my: (y0 + y1) / 2 }
}

/**
 * @param {object} scene
 * @param {{layout:string, orientation?:'viewer'|'compass', viewer?:string}} opts
 */
export function buildPlan(scene, opts) {
  const orientation = opts.orientation || scene.orientation || 'compass'
  const viewer = opts.viewer || scene.viewer || null
  const panelMode = opts.panel || (scene.panel === false ? 'none' : scene.panel?.mode || 'compact')
  const canvas = canvasFor(opts.layout, { panel: panelMode, chrome: !!scene.chrome && opts.chrome !== false })
  const T = canvas.table
  const G = tableGeometry(T, canvas.corners)
  const items = []
  const add = (it) => { items.push(it); return it }

  const deal = parseDeal(scene.deal)
  const auction = scene.auction || []
  const dealer = scene.dealer || 'N'
  const complete = isComplete(auction)
  const contract = complete ? finalContract(auction, dealer) : null
  const stage = scene.stage || (contract ? 'play' : 'bidding')
  const play = contract ? replay(contract, scene.played || []) : null
  const hands = play ? remainingHands(deal, play.bySeat) : deal
  const leadMade = !!(play && (scene.played || []).length) || stage === 'review'
  const shown = stage === 'review' ? new Set(SEATS) : visibleSeats(scene, viewer, contract, leadMade)
  const trump = contract ? contract.strain : null
  const pos = screenSeats(viewer, orientation)
  const at = (p) => ({ x: T.x + p.x, y: T.y + p.y })
  const toAct = stage === 'bidding' ? (complete ? null : SEATS[(SEATS.indexOf(dealer) + auction.length) % 4]) : stage === 'play' && play ? play.next : null

  if (canvas.chrome) add({ type: 'chrome', ...canvas.chrome, layout: opts.layout, left: scene.chrome.left || [], right: scene.chrome.right || [] })
  add({ type: 'felt', ...at({ x: 0, y: 0 }), w: T.w, h: T.h })

  const labelFor = (seat) => {
    const names = scene.names || {}
    const name = scene.aliases ? (scene.aliasNames?.[seat] || SEAT_NAME[seat]) : (names[seat] || '')
    const rel = orientation === 'viewer' ? relation(viewer, seat) : null
    const role = contract && stage !== 'bidding' ? (seat === contract.declarer ? 'Declarer' : seat === partnerOf(contract.declarer) ? 'Dummy' : null) : null
    return {
      seat, name: name || rel || '', sub: [name && rel ? rel : null, role].filter(Boolean).join(' · '),
      dealer: seat === dealer, vul: isVul(scene.vul, seat), active: seat === toAct,
    }
  }

  // ---- top and bottom: rows of full cards, or backs
  for (const p of ['top', 'bottom']) {
    const seat = pos[p]
    const rowY = p === 'top' ? G.topY : G.botY
    const labY = p === 'top' ? rowY + G.ch + 4 : rowY - G.labelH - 4
    if (shown.has(seat)) {
      const hand = hands[seat]
      const order = suitOrder(hand, trump)
      const n = order.reduce((k, s) => k + hand[s].length, 0)
      const width = n ? G.cw + (n - 1) * G.step + (order.length - 1) * G.suitGap : 0
      let x = G.pad + G.cornerW + Math.max(0, (G.rowAvail - width) / 2)
      const cards = []
      const playable = scene.playable && seat === toAct
      order.forEach((s, si) => {
        if (si) x += G.suitGap
        hand[s].forEach((r) => {
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y: rowY }), w: G.cw, h: G.ch, iw: Math.min(G.step, G.cw), playable })
          x += G.step
        })
      })
      add({ type: 'row', seat, cards, font: Math.round(G.cw * 0.6) })
      const lx = cards.length ? cards[0].x - T.x : G.pad + G.cornerW
      add({ type: 'label', ...labelFor(seat), ...at({ x: lx, y: labY }), h: G.labelH })
    } else {
      const bw = Math.round(G.cw * 2.4)
      const bh = Math.round(G.ch * 0.8)
      const bx = (G.w - bw) / 2
      const by = p === 'top' ? rowY : rowY + G.ch - bh
      add({ type: 'backs', ...at({ x: bx, y: by }), w: bw, h: bh })
      add({ type: 'label', ...labelFor(seat), ...at({ x: bx + bw + 14, y: by + bh / 2 - G.labelH / 2 }), h: G.labelH })
    }
  }

  // ---- left and right: short rows per suit, or backs
  for (const p of ['left', 'right']) {
    const seat = pos[p]
    const right = p === 'right'
    if (shown.has(seat)) {
      const hand = hands[seat]
      const rows = []
      let y = G.y0 + G.labelH + 4
      for (const s of suitOrder(hand, trump)) {
        const cards = hand[s]
        const width = G.mw + (cards.length - 1) * G.sstep
        let x = right ? G.w - G.pad - width : G.pad
        rows.push(cards.map((r) => {
          const c = { suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y }), w: G.mw, h: G.mh, iw: G.sstep }
          x += G.sstep
          return c
        }))
        y += G.mh + 6
      }
      add({ type: 'side', seat, cards: rows.flat(), font: Math.round(G.mh * 0.42) })
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right })
    } else {
      const bw = Math.round(G.mw * 1.15)
      const bh = Math.round((G.y1 - G.y0) * 0.5)
      const bx = right ? G.w - G.pad - bw : G.pad
      const by = G.my - bh / 2
      add({ type: 'backs', ...at({ x: bx, y: by }), w: bw, h: bh })
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: by - G.labelH - 6 }), h: G.labelH, alignRight: right })
    }
  }

  // ---- centre: bid stacks (bidding), trick (play), result (review)
  if (stage === 'bidding') {
    const stacks = stacksBySeat(auction, dealer)
    const bw = Math.round(G.cw * 0.95)
    const bh = Math.round(G.ch * 0.6)
    const font = Math.round(bh * 0.36)
    const maxSpan = (G.cx1 - G.cx0) / 2 - 8
    for (const p of ['top', 'right', 'bottom', 'left']) {
      const calls = stacks[pos[p]]
      const n = calls.length
      if (!n) continue
      const reveal = n > 1 ? Math.min(Math.round(font * 1.3), (maxSpan - bw) / (n - 1)) : 0
      const total = bw + (n - 1) * reveal
      // each stack runs right to left: the first call rightmost, later calls on top to its left
      let right, y
      if (p === 'bottom') { right = G.mx + total / 2; y = G.y1 - bh - 6 }
      if (p === 'top') { right = G.mx + total / 2; y = G.y0 + 6 }
      if (p === 'left') { right = G.cx0 + total; y = G.my - bh / 2 }
      if (p === 'right') { right = G.cx1; y = G.my - bh / 2 }
      calls.forEach((c, j) => {
        add({ type: 'bid', ...at({ x: right - bw - j * reveal, y }), w: bw, h: bh, font, z: 10 + j, face: callFace(c), first: c.first, latest: c.latest, seat: c.seat })
      })
    }
  } else if (stage === 'play' && play) {
    const tw = Math.round(G.cw * 0.92)
    const th = Math.round(G.ch * 0.92)
    const spots = {
      top: { x: G.mx - tw / 2, y: G.y0 + 4 },
      bottom: { x: G.mx - tw / 2, y: G.y1 - th - 4 },
      left: { x: G.mx - tw / 2 - tw * 1.2, y: G.my - th / 2 },
      right: { x: G.mx - tw / 2 + tw * 1.2, y: G.my - th / 2 },
    }
    const shownTrick = play.current.plays.length ? play.current : play.completed[play.completed.length - 1]
    if (shownTrick) {
      const posOf = Object.fromEntries(Object.entries(pos).map(([k, s]) => [s, k]))
      shownTrick.plays.forEach((pl, i) => {
        const sp = spots[posOf[pl.seat]]
        const s = pl.card[0]
        add({ type: 'trick', ...at(sp), w: tw, h: th, font: Math.round(tw * 0.55), suit: s, rank: rankLabel(pl.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, z: 5 + i })
      })
    }
  } else if (stage === 'review' && contract) {
    const tricks = play ? play.tricks : { ns: 0, ew: 0 }
    const text = scene.result || resultText(contract, tricks, (scene.played || []).length) || ''
    add({ type: 'result', ...at({ x: G.cx0, y: G.my - 60 }), w: G.cx1 - G.cx0, h: 120, contract: chipText(contract), text })
  }

  // ---- corners: board marker (top left), trick counter + contract chip (bottom left)
  const k = G.ch / 135
  const bs = Math.round(96 * Math.max(0.8, k))
  const counterW = Math.round(168 * k)
  const counterH = Math.round(112 * k)
  const chipH = Math.round(52 * k)
  let boardAt, counterAt
  if (canvas.corners === 'table') {
    boardAt = at({ x: G.pad, y: G.pad })
    counterAt = at({ x: G.pad, y: G.h - G.pad - counterH - 10 - chipH })
  } else {
    const P = canvas.panel
    boardAt = { x: P.x + 20, y: P.y + 20 }
    counterAt = { x: P.x + 20 + bs + 24, y: P.y + 20 }
  }
  add({ type: 'board', ...boardAt, w: bs, h: bs, font: Math.round(bs * 0.3), number: scene.board || 1, ...boardBars(scene, pos) })
  if (contract && stage === 'play') {
    const viewerSide = sideOf(orientation === 'viewer' && viewer ? viewer : 'S')
    const cs = counterState(contract, play.tricks, viewerSide)
    const usW = Math.round(counterW * 0.39)
    const themX = Math.round(counterW * 0.31)
    const themY = Math.round(counterH * 0.45)
    add({
      type: 'counter', ...counterAt, w: counterW, h: counterH, font: Math.round(16 * k),
      us: { ...cs.us, x: 0, y: 0, w: usW, h: counterH, padBottom: Math.round(9 * k) },
      them: { ...cs.them, x: themX, y: themY, w: counterW - themX, h: counterH - themY, padBottom: Math.round(9 * k), padLeft: usW - themX },
    })
    add({ type: 'chip', x: counterAt.x, y: counterAt.y + counterH + 10, h: chipH, font: Math.round(chipH * 0.72), ...chipText(contract) })
  }

  // ---- panel blocks
  let panel = null
  if (canvas.panel) {
    const P = canvas.panel
    const inset = canvas.corners === 'panel' ? bs + 24 + counterW + 44 : 0
    const blocks = []
    const pc = scene.panel || {}
    if (pc.title) blocks.push({ type: 'title', text: pc.title })
    if (pc.narrative) blocks.push({ type: 'text', paragraphs: String(pc.narrative).split(/\n\s*\n/) })
    if (stage === 'bidding' && pc.biddingBox) blocks.push({ type: 'biddingbox', ...biddingBoxState(auction, dealer) })
    if (stage !== 'bidding' && auction.length) {
      const first = orientation === 'viewer' && viewer ? lhoOf(viewer) : 'W'
      const grid = auctionRows(auction, dealer, first)
      blocks.push({ type: 'auction', columns: grid.columns, rows: grid.rows.map((r) => r.map((c) => (c ? { ...callFace(c), seat: c.seat } : null))) })
    }
    panel = { x: P.x + inset, y: P.y, w: P.w - inset, h: P.h, blocks }
  }

  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage, contract, orientation, viewer, panelMode } }
}

function chipText(contract) {
  return { level: String(contract.level), strain: SYMBOL[contract.strain], red: isRed(contract.strain), nt: contract.strain === 'NT', declarer: contract.declarer, doubled: ['', 'X', 'XX'][contract.doubled] }
}

function boardBars(scene, pos) {
  const bars = {}
  for (const [p, seat] of Object.entries(pos)) bars[p] = isVul(scene.vul, seat)
  const dealer = scene.dealer || 'N'
  const dealerPos = Object.entries(pos).find(([, s]) => s === dealer)[0]
  return { bars, dealerPos }
}

function biddingBoxState(auction, dealer) {
  const calls = seatedCalls(auction, dealer)
  const lastBid = [...calls].reverse().find((c) => c.kind === 'bid')
  const minLevel = lastBid ? lastBid.level + (lastBid.strain === 'NT' ? 1 : 0) : 1
  return { minLevel, levels: [1, 2, 3, 4, 5, 6, 7], strains: SUITS.slice().reverse().concat(['NT']).map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s) })) }
}

/** Where the dealer's D sits on the board marker, by screen position. */
export const DEALER_SPOT = {
  top: { left: '35%', top: '-6%' },
  bottom: { left: '35%', bottom: '-6%' },
  left: { left: '-6%', top: '35%' },
  right: { right: '-6%', top: '35%' },
}

/** Inline px box for a plan item. */
export const box = (it, extra = {}) => ({
  left: `${it.x}px`, top: `${it.y}px`,
  ...(it.w != null ? { width: `${it.w}px` } : {}),
  ...(it.h != null ? { height: `${it.h}px` } : {}),
  ...extra,
})
