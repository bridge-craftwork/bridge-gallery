// C1 console: every table at once, for the teacher.
//
// The teacher's view differs from a player's (Rick, 2026-12-09):
//  - the auction is a grid (a teacher reads grids), not bidding-box stacks;
//  - all 52 cards stay on view through the play — played cards are dimmed and
//    tagged with their trick number, with the leader and winner marked, as the
//    bridge-solver page does — rather than disappearing;
//  - calls and plays that differ from the source file are flagged;
//  - a seat that has been thinking a while shows how long (after 30s);
//  - the teacher can act for a table: play the card of the seat to act, or
//    bid for it from a bidding box opened on that table;
//  - any number of tables: tiles keep one size and the desk scrolls.
//    Two densities: 'cards' (rows of cards for North–South) and 'text'
//    (all four hands as text) for 12+ tables.

import { SUITS, SYMBOL, isRed, parseDeal, rankLabel } from './cards.js'
import { auctionRows, finalContract, isComplete, parseCall, seatedCalls } from './auction.js'
import { legalCards, remainingHands, replay } from './play.js'
import { canvasFor } from './layouts.js'
import { SEATS, nextSeat, partnerOf, sideOf } from './seats.js'
import { biddingBoxState, callFace, chipText } from './faces.js'

const TILE_MIN = { cards: 540, text: 360 }
const TILE_RATIO = { cards: 0.68, text: 0.95 }
const HEAD_H = 40

export function buildConsolePlan(scene, opts) {
  const chromeRows = scene.chrome ? (scene.chrome.rows ? scene.chrome.rows.length : 1) : 0
  const canvas = canvasFor(opts.layout, { panel: scene.panel === false ? 'none' : scene.panel?.mode || 'compact', chrome: chromeRows })
  const ui = opts.ui || {}
  const items = []
  if (canvas.chrome) {
    const rows = scene.chrome.rows || [scene.chrome]
    rows.forEach((r, i) => items.push({ type: 'chrome', x: 0, y: i * canvas.chrome.rowH, w: canvas.w, h: canvas.chrome.rowH, layout: opts.layout, kind: r.kind || 'bar', left: r.left || [], right: r.right || [] }))
  }
  const T = canvas.table
  const density = ui.density || scene.density || (scene.tables.length > 10 ? 'text' : 'cards')
  const gap = 14
  const cols = Math.max(1, Math.floor((T.w - gap) / (TILE_MIN[density] + gap)))
  const tw = Math.floor((T.w - gap * (cols + 1) - 14) / cols) // 14: room for the scrollbar
  const th = Math.round(tw * TILE_RATIO[density])
  const rows = Math.ceil(scene.tables.length / cols)
  const contentH = gap + rows * (th + gap)
  items.push({ type: 'desk', x: T.x, y: T.y, w: T.w, h: T.h, contentH, density })
  scene.tables.forEach((t, i) => {
    const x = gap + (i % cols) * (tw + gap)
    const y = gap + Math.floor(i / cols) * (th + gap)
    for (const it of buildTile({ ...t, sameBoard: t.board === scene.board }, tw, th, density, ui, scene)) items.push({ ...shift(it, x, y), inDesk: true })
  })
  let panel = null
  if (canvas.panel) {
    const P = canvas.panel
    const pc = scene.panel || {}
    const blocks = []
    if (pc.title) blocks.push({ type: 'title', text: pc.title })
    if (pc.narrative) blocks.push({ type: 'text', paragraphs: String(pc.narrative).split(/\n\s*\n/) })
    if (pc.lines) blocks.push({ type: 'list', lines: pc.lines })
    panel = { x: P.x, y: P.y, w: P.w, h: P.h, side: canvas.corners === 'panel' ? 'bottom' : 'right', blocks }
  }
  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage: 'console', density, cols } }
}

function shift(it, dx, dy) {
  const o = { ...it, x: it.x + dx, y: it.y + dy }
  if (it.cards) o.cards = it.cards.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy }))
  return o
}

/** mm:ss */
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/** Tags for played cards: trick number, led, won, and whether it departs from the source play. */
function playTags(play, sourcePlayed) {
  const tags = {}
  let k = 0
  const tricks = [...play.completed, ...(play.current.plays.length ? [{ ...play.current, winner: null }] : [])]
  tricks.forEach((tr, ti) => {
    tr.plays.forEach((p, pi) => {
      const src = sourcePlayed ? sourcePlayed[k] : null
      tags[p.card] = { trick: ti + 1, lead: pi === 0, win: tr.winner === p.seat, diverged: !!src && src !== p.card, current: tr.winner === null }
      k++
    })
  })
  return tags
}

function buildTile(t, w, h, density, ui, scene) {
  const out = []
  const dealer = t.dealer || 'N'
  const deal = parseDeal(t.deal)
  const auction = t.auction || []
  const complete = isComplete(auction)
  const contract = complete ? finalContract(auction, dealer) : null
  const stage = t.stage === 'review' ? 'review' : contract ? 'play' : complete ? 'review' : 'bidding'
  const play = contract ? replay(contract, t.played || []) : null
  const tags = play ? playTags(play, t.sourcePlayed) : {}
  const toAct = stage === 'bidding' ? nextSeat(dealer, auction.length) : stage === 'play' ? play.next : null
  const remaining = play ? remainingHands(deal, play.bySeat) : deal
  const legal = stage === 'play' && toAct ? new Set(legalCards(remaining[toAct], play.current)) : new Set()
  const names = t.names || {}
  const bidOpen = ui.tileBid === t.name && stage === 'bidding'

  // ---- header strip
  const waiting = toAct && (t.waitingSec || 0) >= 30 ? { seat: toAct, text: clock(t.waitingSec), level: t.waitingSec >= 120 ? 'red' : t.waitingSec >= 60 ? 'amber' : 'calm' } : null
  out.push({
    // the board shows only when this table is on a different board from the class; status only when no contract says it
    type: 'tilehead', x: 0, y: 0, w, h: HEAD_H, name: t.name, board: t.sameBoard ? null : t.board, status: contract && stage === 'play' ? null : stage === 'review' ? 'done' : stage,
    contract: contract ? chipText(contract) : null, tricks: play ? play.tricks : null, watched: !!t.watched, waiting, compact: density === 'text',
    canBid: stage === 'bidding', bidOpen, diverged: divergedCount(auction, t.sourceAuction, t.played, t.sourcePlayed),
  })
  const bodyY = HEAD_H
  const bodyH = h - HEAD_H
  out.push({ type: 'tilebody', x: 0, y: bodyY, w, h: bodyH, table: t.name })

  const pad = 8
  const labelH = 24
  const labelFont = 14
  const label = (seat, x, y, right = false) => ({
    type: 'label', seat, name: names[seat] && !['Bot', 'BBA'].includes(names[seat]) ? names[seat] : '', bot: ['Bot', 'BBA'].includes(names[seat]),
    sub: contract && stage !== 'bidding' ? (seat === contract.declarer ? 'Declarer' : seat === partnerOf(contract.declarer) ? 'Dummy' : '') : '',
    dealer: seat === dealer, vul: false, active: seat === toAct, font: labelFont, x, y, h: labelH, alignRight: right,
  })

  // a hand as text, suits in fixed order ♠ ♥ ♦ ♣ (they're on separate lines already, so no colour alternation)
  const textHand = (seat, x, y, width, lh, right) => {
    const lines = SUITS.map((s) => ({
      symbol: SYMBOL[s], red: isRed(s),
      ranks: deal[seat][s].map((r) => {
        const tag = tags[s + r]
        return { rank: rankLabel(r), code: s + r, ...(tag ? { played: true, trick: tag.trick, lead: tag.lead, win: tag.win, diverged: tag.diverged } : {}), playable: seat === toAct && legal.has(s + r) }
      }),
    }))
    return { type: 'texthand', seat, x, y, w: width, h: lh * 4, font: Math.round(lh * 0.78), lh, alignRight: right, lines, table: t.name, rich: true }
  }

  // ---- hands
  if (density === 'cards') {
    const ch = Math.round(Math.min(bodyH * 0.21, 92))
    const cw = Math.round(ch * 0.68)
    const gapS = 5
    const row = (seat, y) => {
      const hand = deal[seat]
      const order = ['S', 'H', 'C', 'D'].filter((s) => hand[s].length) // alternating colours in a row
      const step = Math.min(cw + 3, Math.floor((w - 2 * pad - cw - 3 * gapS) / 12))
      const n = order.reduce((k, s) => k + hand[s].length, 0)
      let x = (w - (cw + (n - 1) * step + (order.length - 1) * gapS)) / 2
      const cards = []
      order.forEach((s, si) => {
        if (si) x += gapS
        for (const r of hand[s]) {
          const tag = tags[s + r]
          cards.push({
            suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], code: s + r, seat, table: t.name,
            x, y, w: cw, h: ch, iw: Math.min(step, cw), font: Math.round(cw * 0.6),
            playable: seat === toAct && legal.has(s + r), dim: !!tag, tag: tag ? { n: tag.trick, lead: tag.lead, win: tag.win, diverged: tag.diverged } : null,
          })
          x += step
        }
      })
      return { type: 'row', seat, cards }
    }
    const nY = bodyY + pad
    const sY = h - pad - ch
    out.push(row('N', nY))
    out.push(label('N', pad, nY + ch + 4))
    out.push(row('S', sY))
    out.push(label('S', pad, sY - labelH - 4))
    const bandY = nY + ch + labelH + 10
    const bandH = sY - labelH - 10 - bandY
    const lh = Math.max(14, Math.min(24, Math.floor((bandH - labelH - 4) / 4)))
    const sideW = Math.round(w * 0.3)
    out.push(label('W', pad, bandY))
    out.push(textHand('W', pad, bandY + labelH + 4, sideW, lh, false))
    out.push(label('E', w - pad, bandY, true))
    out.push(textHand('E', w - pad - sideW, bandY + labelH + 4, sideW, lh, true))
    centre(out, { x: pad + sideW + 8, y: bandY, w: w - 2 * (pad + sideW + 8), h: bandH }, { stage, auction, dealer, t, play, contract, cw, ch, names, bidOpen })
  } else {
    // text density: all four hands as text, compass layout
    // three stacks of hands (N; W and E; S), each a nameplate and four lines
    const lh = Math.max(13, Math.min(20, Math.floor((bodyH - 2 * pad - 3 * labelH - 16) / 12)))
    const handW = Math.round(w * 0.36)
    const nY = bodyY + pad
    out.push(label('N', w / 2 - handW / 2, nY))
    out.push(textHand('N', w / 2 - handW / 2, nY + labelH + 2, handW, lh, false))
    const sY = h - pad - lh * 4
    out.push(label('S', w / 2 - handW / 2, sY - labelH - 2))
    out.push(textHand('S', w / 2 - handW / 2, sY, handW, lh, false))
    const midY = nY + labelH + 2 + lh * 4 + 6
    const midH = sY - labelH - 8 - midY
    out.push(label('W', pad, midY))
    out.push(textHand('W', pad, midY + labelH + 2, handW * 0.8, lh, false))
    out.push(label('E', w - pad, midY, true))
    out.push(textHand('E', w - pad - handW * 0.8, midY + labelH + 2, handW * 0.8, lh, true))
    centre(out, { x: pad + handW * 0.8 + 6, y: midY, w: w - 2 * (pad + handW * 0.8 + 6), h: midH }, { stage, auction, dealer, t, play, contract, cw: 28, ch: 40, names, bidOpen })
  }
  return out
}

function divergedCount(auction, srcA, played, srcP) {
  let n = 0
  if (srcA) auction.forEach((c, i) => { if (srcA[i] && parseCall(srcA[i]).call !== parseCall(c).call) n++ })
  if (srcP) (played || []).forEach((c, i) => { if (srcP[i] && srcP[i] !== c) n++ })
  return n
}

/** The middle of a tile: the auction grid while bidding (with a bidding box if the teacher opened one), the trick in play. */
function centre(out, box, { stage, auction, dealer, t, play, contract, cw, ch, names, bidOpen }) {
  if (stage === 'bidding' || stage === 'review') {
    const g = auctionRows(auction, dealer, 'W')
    const src = t.sourceAuction
    let k = 0
    const rows = g.rows.map((r) => r.map((c, i) => {
      if (!c) return { kind: 'empty', side: sideOf(g.columns[i]) === 'ns' ? 'us' : 'them' }
      const idx = k++
      const srcCall = src && src[idx] ? parseCall(src[idx]) : null
      const diverged = !!srcCall && srcCall.call !== c.call
      return { ...callFace(c), side: sideOf(c.seat) === 'ns' ? 'us' : 'them', diverged, source: diverged ? srcLabel(srcCall) : null }
    }))
    // a cell for the call to come
    if (stage === 'bidding') {
      const last = rows[rows.length - 1]
      const nextCol = (g.columns.indexOf(dealer) + auction.length) % 4
      if (!last || last.length === 4 || nextCol === 0) rows.push([])
      const lr = rows[rows.length - 1]
      while (lr.length < nextCol) lr.push({ kind: 'empty', side: sideOf(g.columns[lr.length]) === 'ns' ? 'us' : 'them' })
      lr.push({ kind: 'next', side: sideOf(g.columns[nextCol]) === 'ns' ? 'us' : 'them' })
    }
    const columns = g.columns.map((s) => ({ seat: s, side: sideOf(s) === 'ns' ? 'us' : 'them', name: names[s] || '' }))
    const fit = Math.max(2, Math.floor((box.h - 30) / 26))
    const visibleRows = rows.slice(-Math.min(4, fit))
    out.push({ type: 'grid', x: box.x, y: box.y + 2, w: box.w, h: Math.min(box.h, 30 + visibleRows.length * 28), grid: { columns, rows: visibleRows }, compact: true, table: t.name })
    if (bidOpen) {
      const b = biddingBoxState(auction, dealer, null)
      const bw = 372
      out.push({ type: 'bbox', x: box.x + box.w / 2 - bw / 2, y: box.y + box.h - 190, w: bw, h: 190, table: t.name, ...b, waiting: false })
    }
  } else if (stage === 'play' && play) {
    const tr = play.current.plays.length ? play.current : play.completed[play.completed.length - 1]
    if (!tr) return
    const th = Math.round(Math.min(ch * 0.95, box.h / 2 - 2))
    const tw = Math.round(th * 0.68)
    const mx = box.x + box.w / 2
    const my = box.y + box.h / 2
    const spot = { N: [mx - tw / 2, box.y], S: [mx - tw / 2, box.y + box.h - th], W: [mx - tw * 1.75, my - th / 2], E: [mx + tw * 0.75, my - th / 2] }
    tr.plays.forEach((p, i) => {
      const s = p.card[0]
      out.push({ type: 'trick', x: spot[p.seat][0], y: spot[p.seat][1], w: tw, h: th, font: Math.round(tw * 0.6), suit: s, rank: rankLabel(p.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, z: 5 + i })
    })
  }
}

const srcLabel = (c) => (c.kind === 'pass' ? 'Pass' : c.kind === 'bid' ? `${c.level}${SYMBOL[c.strain]}` : c.call)
