// The render plan: a scene + a layout + an orientation → a flat list of
// positioned items in the layout's logical px. Both renderers (Vue and plain
// JS) only turn plan items into elements with the shared CSS classes, so the
// two cannot disagree about geometry. All sizing lives here.
//
// Size is the users' first complaint (mostly senior players): cards and calls
// are drawn as large as the space allows, and calls match the playing cards.

import { SUITS, SYMBOL, hcp, isRed, parseDeal, rankLabel, suitOrder } from './cards.js'
import { finalContract, isComplete, parseCall, seatedCalls, stacksBySeat, auctionRows } from './auction.js'
import { counterState, legalCards, remainingHands, replay, resultText, trickRows } from './play.js'
import { canvasFor, rectCanvas } from './layouts.js'
import { biddingBoxState, callFace, chipText, ddTable } from './faces.js'
import { buildConsolePlan } from './console.js'
import { buildPollPlan, pollBlocks } from './poll.js'
import { SEATS, SEAT_NAME, partnerOf, relation, screenSeats, sideOf, lhoOf } from './seats.js'

const VUL_SIDES = { None: [], NS: ['ns'], EW: ['ew'], All: ['ns', 'ew'], Both: ['ns', 'ew'] }
const isVul = (vul, seat) => (VUL_SIDES[vul] || []).includes(sideOf(seat))
const BOT_NAMES = new Set(['Bot', 'BBA', 'Rusty', 'BEN', 'Rulebot'])

/**
 * What a call means, for its bid card and auction cell: `scene.notes[i]` is
 * {text, alert} (a bot's explanation) or null; `scene.diverged[i]` is the call
 * BBA would have made instead (the student's own calls, at review).
 */
function callNotes(scene, index) {
  const n = scene.notes?.[index]
  const bba = scene.diverged?.[index]
  const out = {}
  if (n && n.text) Object.assign(out, { tip: n.text, alert: !!n.alert, info: index })
  if (bba) {
    const f = callFace(parseCall(bba))
    out.bba = f.lines.join('')
    out.tip = [out.tip, `BBA would bid ${f.kind === 'pass' ? 'Pass' : out.bba}`].filter(Boolean).join(' · ')
    out.info = index
  }
  return out
}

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

/** Table geometry for a table rect — card sizes, rows, the middle band, the centre. */
export function tableGeometry(rect, corners, { mini = false } = {}) {
  const { w, h } = rect
  const pad = Math.round(Math.min(w, h) * 0.022)
  const cornerW = corners === 'table' ? (mini ? 0 : 200) : 0
  const labelH = mini ? 26 : 40
  // the board marker and trick counter sit at the left; rows keep clear of them
  const rowAvail = w - 2 * pad - cornerW
  const suitGap = mini ? 6 : 10
  const minCh = mini ? 48 : 90
  let ch = Math.max(minCh, Math.min(175, Math.round(h * (mini ? 0.16 : 0.17))))
  let cw, step
  for (;;) {
    cw = Math.round(ch * 0.68)
    step = Math.min(cw + 5, Math.floor((rowAvail - cw - 3 * suitGap) / 12))
    if (step >= cw * 0.5 || ch <= minCh) break
    ch -= 3
  }
  const topY = pad
  const botY = h - pad - ch
  const y0 = topY + ch + labelH + 10
  const y1 = botY - labelH - 10
  const sideW = Math.round(w * 0.27)
  // East–West hands: one row per suit, rows overlapping so each shows its index,
  // as IntoBridge draws a side dummy. Cards as large as four such rows allow.
  const band = y1 - y0 - labelH - 6
  const mh = Math.round(Math.min(ch, band / 3.34))
  const mw = Math.round(mh * 0.68)
  const rowStep = Math.round(mh * 0.78)
  return { w, h, pad, cornerW, labelH, rowAvail, suitGap, ch, cw, step, topY, botY, y0, y1, sideW, mh, mw, rowStep, mini }
}

/**
 * @param {object} scene
 * @param {{layout?:string, rect?:{w:number,h:number}, orientation?:'viewer'|'compass', viewer?:string}} opts
 */
export function buildPlan(scene, opts = {}) {
  if (scene.kind === 'console') return buildConsolePlan(scene, opts)
  if (scene.kind === 'poll') return buildPollPlan(scene, opts)
  const orientation = opts.orientation || scene.orientation || 'compass'
  const viewer = opts.viewer || scene.viewer || null
  const panelMode = opts.panel || (scene.panel === false ? 'none' : scene.panel?.mode || 'compact')
  const chromeList = scene.chrome && opts.chrome !== false ? (scene.chrome.rows || [scene.chrome]) : []
  const canvas = opts.rect ? rectCanvas(opts.rect.w, opts.rect.h) : canvasFor(opts.layout, { panel: panelMode, chrome: chromeList.length, tableRows: chromeList.filter((r) => r.span === 'table').length })
  const mini = !!opts.rect
  const T = canvas.table
  const G = tableGeometry(T, canvas.corners, { mini })
  const items = []
  const add = (it) => { items.push(it); return it }

  const deal = parseDeal(scene.deal)
  const auction = scene.auction || []
  const dealer = scene.dealer || 'N'
  const complete = isComplete(auction)
  const contract = complete ? finalContract(auction, dealer) : null
  const stage = scene.stage || (contract ? 'play' : 'bidding')
  const play = contract ? replay(contract, scene.played || []) : null
  const ui = opts.ui || {}
  // the review shows the hands as dealt, each played card tagged with its trick
  // (gold = won it, ringed = led it); tap a card or a trick in the panel to light that trick up
  const reviewDealt = stage === 'review' && !!play && (scene.played || []).length > 0 && scene.reviewDealt !== false
  const tags = reviewDealt ? reviewTags(contract, scene.played, ui.focus && ui.focus.table == null ? ui.focus.n : null) : null
  const tagOf = (code) => (tags && tags[code]) || undefined
  // a trick picked in the review: the hands as they were when it started (earlier tricks' cards gone)
  const focusN = reviewDealt && ui.focus && ui.focus.table == null ? ui.focus.n : null
  const hands = play && !reviewDealt ? remainingHands(deal, play.bySeat)
    : focusN > 1 ? remainingHands(deal, replay(contract, scene.played.slice(0, (focusN - 1) * 4)).bySeat) : deal
  const leadMade = !!(play && (scene.played || []).length) || stage === 'review'
  const shown = stage === 'review' ? new Set(SEATS) : visibleSeats(scene, viewer, contract, leadMade)
  const trump = contract ? contract.strain : null
  const pos = screenSeats(viewer, orientation)
  const at = (p) => ({ x: T.x + p.x, y: T.y + p.y })
  const toAct = stage === 'bidding' ? (complete ? null : SEATS[(SEATS.indexOf(dealer) + auction.length) % 4]) : stage === 'play' && play ? play.next : null
  const cardFont = Math.round(G.cw * 0.6)
  // Who the viewer controls: their own seat, and dummy when they are declarer.
  // `humanSeats` (e.g. for a shared table) overrides; `scene.playable` turns it on.
  const humans = new Set(opts.humanSeats || scene.humanSeats || (viewer ? [viewer] : []))
  const controls = (seat) => humans.has(seat) || (!!contract && humans.has(contract.declarer) && seat === partnerOf(contract.declarer))
  const legal = stage === 'play' && play && toAct && (scene.playable || opts.interactive) && controls(toAct)
    ? new Set(legalCards(hands[toAct], play.current)) : new Set()
  const canPlay = (seat, s, r) => seat === toAct && legal.has(s + r)

  if (canvas.chrome) {
    chromeList.forEach((r, i) => add({ type: 'chrome', x: 0, y: i * canvas.chrome.rowH, w: r.span === 'table' ? T.w : canvas.w, h: canvas.chrome.rowH, layout: opts.layout, kind: r.kind || 'bar', left: r.left || [], right: r.right || [] }))
  }
  add({ type: 'felt', ...at({ x: 0, y: 0 }), w: T.w, h: T.h })

  const labelFont = mini ? 14 : 21
  const labelFor = (seat) => {
    const names = scene.names || {}
    const raw = names[seat] || ''
    const name = scene.aliases ? (scene.aliasNames?.[seat] || SEAT_NAME[seat]) : raw
    const bot = !scene.aliases && (BOT_NAMES.has(raw) || (scene.bots || []).includes(seat))
    const rel = orientation === 'viewer' ? relation(viewer, seat) : null
    const role = contract && stage !== 'bidding' ? (seat === contract.declarer ? 'Declarer' : seat === partnerOf(contract.declarer) ? 'Dummy' : null) : null
    const thinking = scene.thinking === seat
    // the bots are stopped and it's this bot's turn: say so, so nobody waits on it
    const paused = !thinking && scene.paused === seat
    return {
      seat, name: bot ? '' : name || rel || '', bot, sub: [name && rel && !bot ? rel : bot ? rel : null, role, thinking ? 'thinking…' : paused ? '⏸ paused' : null].filter(Boolean).join(' · '), thinking, paused,
      hcp: scene.showHcp && shown.has(seat) ? hcp(deal[seat]) : null,
      dealer: stage !== 'waiting' && seat === dealer, vul: isVul(scene.vul, seat), active: seat === toAct, font: labelFont,
    }
  }

  // A hidden hand's backs say whose it is, large: DECLARER / DUMMY (or the
  // seat's relation, PARTNER / LHO / RHO) over the name. Small labels went
  // unread and declarer and dummy looked alike (Rick, 2026-12-23).
  // `side`: a narrow side hand's tag may stick out over the felt, toward the middle
  const backsTag = (seat, w, h, side = null) => {
    if (mini) return {}
    const l = labelFor(seat)
    const role = contract && stage !== 'bidding' ? (seat === contract.declarer ? 'DECLARER' : seat === partnerOf(contract.declarer) ? 'DUMMY' : null) : null
    const rel = orientation === 'viewer' && viewer ? relation(viewer, seat) : null
    const top = role || (rel ? rel.toUpperCase() : SEAT_NAME[seat].toUpperCase())
    const who = l.bot ? 'Bot' : l.name && l.name !== rel ? l.name : ''
    const font = side ? Math.max(18, Math.min(28, Math.round(h * 0.11))) : Math.max(12, Math.min(34, Math.round(w / 6.2), Math.round(h * 0.28)))
    return { role: top, who, font, side, dummyRole: role === 'DUMMY', declRole: role === 'DECLARER' }
  }

  // ---- top and bottom: rows of full cards, or backs
  for (const p of ['top', 'bottom']) {
    const seat = pos[p]
    const rowY = p === 'top' ? G.topY : G.botY
    const labY = p === 'top' ? rowY + G.ch + 5 : rowY - G.labelH - 5
    if (shown.has(seat)) {
      const hand = hands[seat]
      const order = suitOrder(hand, trump)
      const n = order.reduce((k, s) => k + hand[s].length, 0)
      const width = n ? G.cw + (n - 1) * G.step + (order.length - 1) * G.suitGap : 0
      let x = Math.max(G.pad + G.cornerW, (G.w - width) / 2)
      const cards = []
      const myTurn = seat === toAct && legal.size > 0
      order.forEach((s, si) => {
        if (si) x += G.suitGap
        hand[s].forEach((r) => {
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y: rowY }), w: G.cw, h: G.ch, iw: Math.min(G.step, G.cw), font: cardFont, code: s + r, playable: canPlay(seat, s, r), dim: myTurn && !canPlay(seat, s, r), seat, tag: tagOf(s + r) })
          x += G.step
        })
      })
      add({ type: 'row', seat, cards })
      const lx = cards.length ? cards[0].x - T.x : G.pad + G.cornerW
      add({ type: 'label', ...labelFor(seat), ...at({ x: lx, y: labY }), h: G.labelH })
    } else if (scene.counts && scene.counts[seat] === 0) {
      // a hidden hand with no cards left: just the nameplate
      add({ type: 'label', ...labelFor(seat), ...at({ x: (G.w - G.cw * 2.4) / 2, y: p === 'top' ? rowY : rowY + G.ch - G.labelH }), h: G.labelH })
    } else {
      const bw = Math.round(G.cw * 2.4)
      const bh = Math.round(G.ch * 0.8)
      const bx = (G.w - bw) / 2
      const by = p === 'top' ? rowY : rowY + G.ch - bh
      add({ type: 'backs', ...at({ x: bx, y: by }), w: bw, h: bh, ...backsTag(seat, bw, bh) })
      add({ type: 'label', ...labelFor(seat), ...at({ x: bx + bw + 14, y: by + bh / 2 - G.labelH / 2 }), h: G.labelH })
    }
  }

  // ---- left and right: one short row per suit, as large as fits; long suits overlap more
  const sideEdge = { left: G.pad, right: G.pad }
  for (const p of ['left', 'right']) {
    const seat = pos[p]
    const right = p === 'right'
    if (shown.has(seat) && mini) {
      // console tiles: a hand as four lines of text, which stays legible small
      const lines = suitOrder(hands[seat], trump).map((s) => ({ symbol: SYMBOL[s], red: isRed(s), ranks: hands[seat][s].map(rankLabel).join(' ') }))
      const lh = Math.round(Math.min(26, (G.y1 - G.y0 - G.labelH - 4) / 4))
      add({ type: 'texthand', seat, ...at({ x: right ? G.w - G.pad - G.sideW : G.pad, y: G.y0 + G.labelH + 4 }), w: G.sideW, h: lh * 4, font: Math.round(lh * 0.8), lh, alignRight: right, lines })
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right })
      sideEdge[p] = G.pad + Math.round(G.sideW * 0.8)
    } else if (shown.has(seat)) {
      const hand = hands[seat]
      const cards = []
      let y = G.y0 + G.labelH + 6
      const base = Math.round(G.mw * 0.6)
      for (const s of suitOrder(hand, trump)) {
        const list = hand[s]
        const step = list.length > 1 ? Math.min(Math.round(G.mw * 0.6), Math.floor((G.sideW - G.mw) / (list.length - 1))) : G.mw
        // the review's trick numbers need a line under the index, above the next row
        const tagH = 20
        const font = Math.min(base, Math.floor(step / 0.95), tags ? Math.floor((G.rowStep - tagH - 4) / 1.85) : Infinity)
        const width = G.mw + (list.length - 1) * step
        let x = right ? G.w - G.pad - width : G.pad
        for (const r of list) {
          const tag = tagOf(s + r)
          cards.push({ suit: s, rank: rankLabel(r), red: isRed(s), symbol: SYMBOL[s], ...at({ x, y }), w: G.mw, h: G.mh, iw: Math.min(step, G.mw), font, code: s + r, playable: canPlay(seat, s, r), dim: seat === toAct && legal.size > 0 && !canPlay(seat, s, r), seat, tag: tag && { ...tag, top: G.rowStep - tagH - 1 } })
          x += step
        }
        y += G.rowStep
      }
      add({ type: 'side', seat, cards })
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: G.y0 }), h: G.labelH, alignRight: right })
      sideEdge[p] = G.pad + G.sideW
    } else if (scene.counts && scene.counts[seat] === 0) {
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: (G.y0 + G.y1) / 2 - G.labelH / 2 }), h: G.labelH, alignRight: right })
      sideEdge[p] = G.pad + Math.round(G.cw * 0.85)
    } else {
      const bw = Math.round(G.cw * 0.85)
      const bh = Math.round((G.y1 - G.y0) * 0.5)
      const bx = right ? G.w - G.pad - bw : G.pad
      const by = (G.y0 + G.y1) / 2 - bh / 2
      add({ type: 'backs', ...at({ x: bx, y: by }), w: bw, h: bh, ...backsTag(seat, bw, bh, right ? 'right' : 'left') })
      add({ type: 'label', ...labelFor(seat), ...at({ x: right ? G.w - G.pad : G.pad, y: by - G.labelH - 6 }), h: G.labelH, alignRight: right })
      sideEdge[p] = G.pad + bw
    }
  }
  // the centre is whatever the side hands leave
  const cx0 = sideEdge.left + 16
  const cx1 = G.w - sideEdge.right - 16
  const mx = (cx0 + cx1) / 2
  const my = (G.y0 + G.y1) / 2

  // ---- centre: bid stacks in a frame (bidding), trick (play), result (review)
  if (stage === 'bidding') {
    if (scene.auctionFrame !== false && !mini) {
      add({ type: 'frame', ...at({ x: cx0 - 6, y: G.y0 - 6 }), w: cx1 - cx0 + 12, h: G.y1 - G.y0 + 12 })
    }
    const stacks = stacksBySeat(auction, dealer)
    const sz = 1
    const bw = Math.round(G.cw * sz)
    const bh = Math.round(G.ch * 0.8 * sz)
    const font = Math.round(cardFont * sz)
    const maxSpan = (cx1 - cx0) / 2 - 10
    for (const p of ['top', 'right', 'bottom', 'left']) {
      const calls = stacks[pos[p]]
      const n = calls.length
      if (!n) continue
      const reveal = n > 1 ? Math.min(Math.round(font * 1.2), (maxSpan - bw) / (n - 1)) : 0
      const total = bw + (n - 1) * reveal
      // each stack runs right to left: the first call rightmost, later calls on top to its left
      let right, y
      if (p === 'bottom') { right = mx + total / 2; y = G.y1 - bh - 8 }
      if (p === 'top') { right = mx + total / 2; y = G.y0 + 8 }
      if (p === 'left') { right = cx0 + 8 + total; y = my - bh / 2 }
      if (p === 'right') { right = cx1 - 8; y = my - bh / 2 }
      calls.forEach((c, j) => {
        add({ type: 'bid', ...at({ x: right - bw - j * reveal, y }), w: bw, h: bh, font, z: 10 + j, face: callFace(c), first: c.first, latest: c.latest, seat: c.seat, ...callNotes(scene, c.index) })
      })
    }
  } else if (stage === 'play' && play) {
    const tw = G.cw
    const th = G.ch
    // the trick sits in the middle of the table, under the top hand, not in the
    // middle of what the side hands leave (a wide dummy at one side would push
    // it over); it moves only as far as it must to clear the side hands
    const half = tw / 2 + tw * 1.25
    const tx = cx1 - cx0 >= half * 2 ? Math.min(Math.max(G.w / 2, cx0 + half), cx1 - half) : mx
    const spots = {
      top: { x: tx - tw / 2, y: G.y0 + 4 },
      bottom: { x: tx - tw / 2, y: G.y1 - th - 4 },
      left: { x: tx - tw / 2 - tw * 1.25, y: my - th / 2 },
      right: { x: tx - tw / 2 + tw * 1.25, y: my - th / 2 },
    }
    // the finished trick stays until the next lead, unless the teacher hides the last trick;
    // a tap on the trick counter shows the last finished trick until the next card is played
    const last = play.completed[play.completed.length - 1] || null
    const showLast = !!last && lastTrickOn(ui, scene)
    const shownTrick = showLast ? last : play.current.plays.length ? play.current : scene.lastTrick === false ? null : last
    if (shownTrick) {
      const posOf = Object.fromEntries(Object.entries(pos).map(([k, s]) => [s, k]))
      shownTrick.plays.forEach((pl, i) => {
        const sp = spots[posOf[pl.seat]]
        const s = pl.card[0]
        // gold ring: led it; green: won it
        const win = !!shownTrick.winner && shownTrick.winner === pl.seat
        add({ type: 'trick', ...at(sp), w: tw, h: th, font: Math.round(tw * 0.6), suit: s, rank: rankLabel(pl.card.slice(1)), symbol: SYMBOL[s], red: isRed(s), lead: i === 0, win, z: 5 + i })
      })
    }
    // whose turn it is, said where their card will go (scene.turn: { seat, text }),
    // while that spot is empty: the opening lead most of all
    const turn = scene.turn
    if (turn && !showLast && !(play.current.plays || []).some((pl) => pl.seat === turn.seat)) {
      const posOfT = Object.fromEntries(Object.entries(pos).map(([k, s]) => [s, k]))
      const sp = spots[posOfT[turn.seat]]
      if (sp) {
        const lead = !play.current.plays.length
        const pw = lead ? Math.min(Math.round(tw * 3.2), cx1 - cx0) : Math.round(tw * 1.5)
        const ph = lead ? Math.round(th * 0.55) : Math.round(th * 0.6)
        const px = lead ? tx - pw / 2 : sp.x + tw / 2 - pw / 2
        const py = lead ? my - ph / 2 : sp.y + th / 2 - ph / 2
        add({ type: 'turn', ...at({ x: px, y: py }), w: pw, h: ph, font: Math.round(Math.min(ph * 0.32, tw * 0.2)), text: turn.text, z: 4 })
      }
    }
    if (showLast) {
      // what's on view, and the way back (the label is a button too): in the
      // centre's top-left corner, beside the top card
      const font = Math.max(14, Math.min(20, Math.round(tw * 0.17)))
      const lw = Math.max(0, Math.min(Math.round(font * 11), spots.top.x - 12 - cx0))
      const lh = Math.round(font * 3.1)
      const who = (seat) => (orientation === 'viewer' && viewer ? (seat === viewer ? 'You' : relation(viewer, seat)) : SEAT_NAME[seat])
      add({ type: 'lastlabel', ...at({ x: cx0, y: G.y0 + 4 }), w: lw, h: lh, font, title: `Trick ${play.completed.length}: ${who(last.winner)} won`, sub: 'Tap to go back', value: String((scene.played || []).length), z: 12 })
    }
  } else if (stage === 'review' && contract) {
    const tricks = play ? play.tricks : { ns: 0, ew: 0 }
    const text = scene.result || resultText(contract, tricks, (scene.played || []).length) || ''
    add({ type: 'result', ...at({ x: cx0, y: my - 70 }), w: cx1 - cx0, h: 140, font: mini ? 26 : 60, contract: chipText(contract), text })
  }

  // ---- corners: board marker (top left), trick counter + contract chip (bottom left)
  const k = mini ? 0.55 : Math.min(1.08, G.ch / 135) // corner boxes stay inside the 200px corner
  const bs = Math.round(96 * Math.max(0.5, k))
  const counterW = Math.round(168 * k)
  const counterH = Math.round(124 * k)
  const chipH = Math.round(54 * k)
  let boardAt, counterAt
  if (canvas.corners === 'table') {
    boardAt = at({ x: G.pad, y: G.pad })
    counterAt = at({ x: G.pad, y: G.h - G.pad - counterH - 10 - chipH })
  } else {
    const P = canvas.panel
    boardAt = { x: P.x + 20, y: P.y + 20 }
    counterAt = { x: P.x + 20 + bs + 24, y: P.y + 20 }
  }
  if (!mini) add({ type: 'board', ...boardAt, w: bs, h: bs, font: Math.round(bs * 0.3), number: scene.board || 1, ...boardBars(scene, pos) })
  const viewerSide = sideOf(orientation === 'viewer' && viewer ? viewer : 'S')
  if (contract && stage === 'play' && !mini) {
    const cs = counterState(contract, play.tricks, viewerSide)
    const usW = Math.round(counterW * 0.39)
    const themX = Math.round(counterW * 0.31)
    const themY = Math.round(counterH * 0.4)
    // once a trick is finished the counter is a button: tap it to see the last trick.
    // "Last trick" sits in the L's empty corner so people find it.
    const canLast = play.completed.length > 0 && scene.lastTrick !== false
    const lastOn = canLast && lastTrickOn(ui, scene)
    add({
      type: 'counter', ...counterAt, w: counterW, h: counterH, font: Math.round(16 * k),
      us: { ...cs.us, x: 0, y: 0, w: usW, h: counterH, padBottom: Math.round(8 * k) },
      them: { ...cs.them, x: themX, y: themY, w: counterW - themX, h: counterH - themY, padBottom: Math.round(8 * k), padLeft: usW - themX },
      ...(canLast ? {
        last: { x: usW + Math.round(6 * k), y: 0, w: counterW - usW - Math.round(6 * k), h: themY - Math.round(6 * k), font: Math.round(14 * k), text: lastOn ? 'Back to play' : 'Last trick', on: lastOn },
        value: String((scene.played || []).length),
      } : {}),
    })
    const chipAt = { x: counterAt.x, y: counterAt.y + counterH + 10 }
    add({ type: 'chip', ...chipAt, h: chipH, font: Math.round(chipH * 0.72), open: !!ui.auctionOpen && !scene.hideAuction, ...chipText(contract) })
    // the auction pops up from the contract chip (IntoBridge does this on a click),
    // unless the teacher hides the auction once it's over
    if (!scene.hideAuction && (scene.auctionPopup || ui.auctionOpen)) {
      const grid = auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide)
      const pw = 480
      const ph = 64 + (grid.rows.length + 1) * 47
      add({ type: 'popup', ...at({ x: mx - pw / 2, y: my - ph / 2 }), w: pw, h: ph, grid })
    }
  }

  // ---- panel blocks
  let panel = null
  if (canvas.panel) {
    const P = canvas.panel
    const inset = canvas.corners === 'panel' ? 20 + bs + 24 + (contract && stage === 'play' ? counterW + 24 : 0) : 0
    const blocks = []
    const pc = scene.panel || {}
    if (pc.callout) blocks.push({ type: 'callout', text: pc.callout })
    if (pc.title) blocks.push({ type: 'title', text: pc.title })
    for (const n of pc.notices || []) blocks.push({ type: 'notice', text: n.text, tone: n.tone || 'info' })
    if (pc.narrative) blocks.push({ type: 'text', paragraphs: String(pc.narrative).split(/\n\s*\n/) })
    if (pc.lines) blocks.push({ type: 'list', lines: pc.lines })
    if (pc.claim && stage === 'play') blocks.push(claimBlock(pc.claim))
    // a poll from the teacher (the declarer's plan comes with its deal on the table)
    if (pc.poll) blocks.push(...pollBlocks(pc.poll, { level: ui.level }))
    if (stage === 'bidding' && pc.biddingBox) blocks.push({ type: 'biddingbox', ...biddingBoxState(auction, dealer, ui.level), waiting: !!toAct && humans.size > 0 && !humans.has(toAct) })
    if (stage !== 'bidding' && auction.length && pc.auction !== false && !(scene.hideAuction && stage === 'play')) blocks.push({ type: 'auction', ...auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide) })
    // the review: the play trick by trick, beside the double dummy
    if (stage === 'review' && reviewDealt && pc.tricks !== false) blocks.push(trickListBlock(contract, scene.played, viewer, orientation, ui))
    const dd = stage === 'review' && pc.dd ? ddTable(pc.dd, contract, pc.ddPar) : null
    if (dd) blocks.push({ type: 'dd', ...dd })
    if (pc.buttons) blocks.push({ type: 'buttons', items: pc.buttons })
    panel = { x: P.x + inset, y: P.y, w: P.w - inset, h: P.h, side: canvas.corners === 'panel' ? 'bottom' : 'right', blocks }
  }

  return { canvas: { w: canvas.w, h: canvas.h }, items, panel, meta: { stage, contract, orientation, viewer, panelMode } }
}

/** The last-trick view is on while no card has been played since it was asked for. */
const lastTrickOn = (ui, scene) => ui.lastTrick != null && ui.lastTrick === (scene.played || []).length

/** Tags for the review's hands as dealt: trick number, led, won, and the trick lit up. */
function reviewTags(contract, played, focus) {
  const tags = {}
  for (const t of trickRows(contract, played)) {
    t.plays.forEach((p, i) => { tags[p.card] = { n: t.n, lead: i === 0, win: t.winner === p.seat, focus: t.n === focus, at: 'idx' } })
  }
  return tags
}

/**
 * The play trick by trick (the review panel): one row per trick — its number,
 * the four cards from the leader on (leader marked, winner highlighted), and
 * the tricks each side has so far. A row is a button: it lights that trick up
 * in the hands (the same `trick` event as tapping a card).
 */
function trickListBlock(contract, played, viewer, orientation, ui) {
  const focus = ui.focus && ui.focus.table == null ? ui.focus.n : null
  const rel = (seat) => (orientation === 'viewer' && viewer ? relation(viewer, seat) : SEAT_NAME[seat])
  const rows = trickRows(contract, played).map((t) => ({
    n: String(t.n), focus: t.n === focus, ns: String(t.ns), ew: String(t.ew),
    cards: [0, 1, 2, 3].map((i) => {
      const p = t.plays[i]
      return p ? { seat: p.seat, symbol: SYMBOL[p.card[0]], rank: rankLabel(p.card.slice(1)), red: isRed(p.card[0]), lead: i === 0, win: t.winner === p.seat } : { seat: '', symbol: '', rank: '', red: false, lead: false, win: false }
    }),
    tip: `Trick ${t.n}: ${rel(t.leader)} led${t.winner ? `, ${rel(t.winner)} won` : ''}`,
  }))
  return { type: 'tricklist', head: 'The play, trick by trick', sub: 'Tap a trick to find it in the hands', cols: ['#', 'Led', '', '', '', 'NS', 'EW'], rows }
}

/**
 * The claim panel: how many of the remaining tricks you claim, then Claim or
 * Cancel. `claim` is {max, chosen, checking, error}; choosing a number is a
 * `claimtricks` event, the buttons are actions `claim-send` / `claim-cancel`.
 */
function claimBlock(c) {
  const max = Math.max(0, c.max | 0)
  const chosen = c.chosen == null ? max : Math.min(max, Math.max(0, c.chosen | 0))
  return {
    type: 'claim', max, chosen, checking: !!c.checking, error: c.error || '',
    question: `How many of the last ${max} tricks will your side take?`,
    options: Array.from({ length: max + 1 }, (_, k) => ({ value: String(k), on: k === chosen })),
    send: c.checking ? 'Checking…' : `Claim ${chosen}`,
  }
}

/** An auction grid: your side tinted, the other side tinted differently, names in the header. */
function auctionGrid(scene, auction, dealer, orientation, viewer, viewerSide) {
  const first = orientation === 'viewer' && viewer ? lhoOf(viewer) : 'W'
  const g = auctionRows(auction, dealer, first)
  const names = scene.names || {}
  return {
    columns: g.columns.map((s) => ({
      seat: s, side: sideOf(s) === viewerSide ? 'us' : 'them',
      // label the viewer's partner as well as the viewer: who bid what is the point of the grid
      name: scene.aliases ? SEAT_NAME[s] : viewer ? relation(viewer, s) : names[s] || SEAT_NAME[s],
    })),
    rows: g.rows.map((r) => r.map((c, i) => {
      if (!c) return { kind: 'empty', side: sideOf(g.columns[i]) === viewerSide ? 'us' : 'them' }
      const notes = callNotes(scene, c.index)
      return { ...callFace(c), side: sideOf(c.seat) === viewerSide ? 'us' : 'them', ...notes, diverged: !!notes.bba }
    })),
  }
}

function boardBars(scene, pos) {
  const bars = {}
  for (const [p, seat] of Object.entries(pos)) bars[p] = isVul(scene.vul, seat)
  // 'waiting': no deal yet, so no dealer
  if (scene.stage === 'waiting') return { bars, dealerPos: null }
  const dealer = scene.dealer || 'N'
  const dealerPos = Object.entries(pos).find(([, s]) => s === dealer)[0]
  return { bars, dealerPos }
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
