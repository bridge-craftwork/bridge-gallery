import { describe, expect, it } from 'vitest'
import { parseDeal, parseHand, suitOrder, finalContract, isComplete, stacksBySeat, replay, targets, counterState, screenSeats, buildPlan, LAYOUT_KEYS, canvasFor, ddTable, parFace, trickRows, uiReduce } from '../src/core/index.js'
import { SCENES, altViewer, FULL_PLAY } from '../scenes/index.js'

describe('suit order', () => {
  const all = parseHand('AK.QJ.T9.87')
  it('alternates colours in notrump', () => expect(suitOrder(all, 'NT')).toEqual(['S', 'H', 'C', 'D']))
  it('puts trumps first and keeps alternating', () => {
    expect(suitOrder(all, 'H')).toEqual(['H', 'S', 'D', 'C'])
    expect(suitOrder(all, 'D')).toEqual(['D', 'S', 'H', 'C'])
    expect(suitOrder(all, 'C')).toEqual(['C', 'H', 'S', 'D'])
  })
  it('a void can force two blacks together', () => expect(suitOrder(parseHand('AK.QJ..8765432'), null)).toEqual(['S', 'H', 'C']))
})

describe('auction', () => {
  const a = ['1C', '1S', '3C', 'P', '3NT', 'P', 'P', 'P']
  it('finds the contract and declarer', () => {
    expect(isComplete(a)).toBe(true)
    expect(finalContract(a, 'S')).toEqual({ level: 3, strain: 'NT', declarer: 'S', doubled: 0 })
  })
  it('declarer is the first of the side to name the strain', () => {
    expect(finalContract(['1H', 'P', '4H', 'P', 'P', 'P'], 'N').declarer).toBe('N')
  })
  it('records doubles', () => expect(finalContract(['1H', 'X', 'P', 'P', 'P'], 'N').doubled).toBe(1))
  it('stacks calls by seat, oldest first, marking the first and latest', () => {
    const st = stacksBySeat(['1H', 'X', 'XX'], 'N')
    expect(st.N.map((c) => c.call)).toEqual(['1H'])
    expect(st.N[0].first).toBe(true)
    expect(st.S[0].latest).toBe(true)
  })
})

describe('play', () => {
  const c = { level: 3, strain: 'NT', declarer: 'S' }
  it('scores tricks and finds the next player', () => {
    const r = replay(c, ['SK', 'S3', 'S7', 'S5', 'SQ', 'S6', 'S4', 'SA'])
    expect(r.tricks).toEqual({ ns: 1, ew: 1 })
    expect(r.next).toBe('S')
  })
  it('trumps beat the suit led', () => {
    const r = replay({ level: 4, strain: 'H', declarer: 'S' }, ['SA', 'H2', 'S3', 'S4'])
    expect(r.completed[0].winner).toBe('N')
  })
  it('targets: declarer to make, defence to set', () => {
    expect(targets(c).need).toEqual({ ns: 9, ew: 5 })
    const s = counterState(c, { ns: 8, ew: 5 }, 'ew')
    expect(s.us).toMatchObject({ side: 'ew', count: 5, need: 5, reached: true })
    expect(s.them.reached).toBe(false)
  })
})

describe('orientation', () => {
  it('viewer at the bottom', () => expect(screenSeats('W', 'viewer')).toEqual({ bottom: 'W', left: 'N', top: 'E', right: 'S' }))
  it('compass keeps South at the bottom', () => expect(screenSeats('W', 'compass')).toEqual({ bottom: 'S', left: 'W', top: 'N', right: 'E' }))
})

describe('plans', () => {
  const variants = SCENES.flatMap((s) => LAYOUT_KEYS.flatMap((layout) => (s.orientation === 'viewer' ? [s.viewer, altViewer(s)].filter(Boolean) : [s.viewer]).map((viewer) => ({ s, layout, viewer }))))
  it.each(variants.map((v) => [`${v.s.id} ${v.layout} ${v.viewer || ''}`, v]))('%s: everything sits inside the canvas', (_, { s, layout, viewer }) => {
    const plan = buildPlan(s, { layout, viewer: viewer || undefined })
    const { w, h } = plan.canvas
    const desk = plan.items.find((i) => i.type === 'desk')
    const inDesk = plan.items.filter((i) => i.inDesk).flatMap((it) => (it.cards ? it.cards : [it])).filter((b) => b.w != null)
    for (const b of inDesk) {
      // console tiles live in the scrolling desk: inside its width and its scroll height
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.x + b.w).toBeLessThanOrEqual(desk.w + 0.5)
      expect(b.y + b.h).toBeLessThanOrEqual(desk.contentH + 0.5)
    }
    const boxes = plan.items.filter((i) => !i.inDesk).flatMap((it) => (it.cards ? it.cards : [it])).filter((b) => b.w != null)
    for (const b of boxes) {
      expect(b.x).toBeGreaterThanOrEqual(0)
      expect(b.y).toBeGreaterThanOrEqual(0)
      expect(b.x + b.w).toBeLessThanOrEqual(w + 0.5)
      expect(b.y + b.h).toBeLessThanOrEqual(h + 0.5)
    }
  })
  it('a hand row never collides with the centre band', () => {
    for (const layout of LAYOUT_KEYS) {
      const plan = buildPlan(SCENES.find((x) => x.id === 'a1-cardplay'), { layout })
      const trick = plan.items.filter((i) => i.type === 'trick')
      const rows = plan.items.filter((i) => i.type === 'row').flatMap((r) => r.cards)
      for (const t of trick) for (const c of rows) {
        const overlap = t.x < c.x + c.w && c.x < t.x + t.w && t.y < c.y + c.h && c.y < t.y + t.h
        expect(overlap).toBe(false)
      }
    }
  })
  it('canvases are the decided aspect ratios', () => {
    expect(canvasFor('wide').w / canvasFor('wide').h).toBeCloseTo(16 / 9, 2)
    expect(canvasFor('standard').w / canvasFor('standard').h).toBeCloseTo(3 / 2, 2)
    expect(canvasFor('tall').w / canvasFor('tall').h).toBeCloseTo(3 / 4, 2)
  })
})

import { legalCards, uiReduce, actionId } from '../src/core/index.js'

describe('interaction', () => {
  const hand = parseHand('AK.Q2..9876543')
  it('must follow suit when able', () => {
    expect(legalCards(hand, { plays: [{ seat: 'W', card: 'HJ' }] })).toEqual(['HQ', 'H2'])
  })
  it('may discard when void', () => {
    expect(legalCards(hand, { plays: [{ seat: 'W', card: 'D5' }] }).length).toBe(11)
  })
  it('playable cards are exactly the legal ones, only on your turn', () => {
    const s = SCENES.find((x) => x.id === 'b3-defence')
    const plan = buildPlan(s, { layout: 'wide' })
    const playable = plan.items.filter((i) => i.cards).flatMap((i) => i.cards).filter((c) => c.playable)
    expect(playable.length).toBe(12) // West to lead trick two: any card
    const notMine = buildPlan(s, { layout: 'wide', viewer: 'S' }).items.filter((i) => i.cards).flatMap((i) => i.cards).filter((c) => c.playable)
    expect(notMine.length).toBe(0)
  })
  it('the teacher can hide the auction during the play, and the last trick', () => {
    const s = SCENES.find((x) => x.id === 'b3-class')
    const plan = buildPlan(s, { layout: 'wide', ui: { auctionOpen: true } })
    expect(plan.items.some((i) => i.type === 'popup')).toBe(false)
    expect(plan.panel.blocks.some((b) => b.type === 'auction')).toBe(false)
    expect(plan.items.some((i) => i.type === 'trick')).toBe(false) // trick 4 is over, trick 5 not led
    const open = buildPlan({ ...s, hideAuction: false, lastTrick: true }, { layout: 'wide' })
    expect(open.panel.blocks.some((b) => b.type === 'auction')).toBe(true)
    expect(open.items.filter((i) => i.type === 'trick').length).toBe(4)
  })
  it('bidding box offers X only against an opponent\'s bid, XX only after their double', () => {
    const box = (auction, dealer) => buildPlan({ ...SCENES.find((x) => x.id === 'b1-bidding'), auction, dealer }, { layout: 'wide' }).panel.blocks.find((b) => b.type === 'biddingbox')
    expect(box(['1H'], 'E').canDouble).toBe(true) // E opened, S may double
    expect(box(['1H', 'X'], 'N').canRedouble).toBe(true) // partner opened, E doubled
    expect(box(['1H', 'P'], 'S').canDouble).toBe(false) // partner's bid: no double
  })
  it('level and contract clicks are handled inside; others pass through', () => {
    expect(uiReduce({}, { type: 'level', level: 4 })).toEqual({ level: 4 })
    expect(uiReduce({ auctionOpen: true }, { type: 'contract' })).toEqual({ auctionOpen: false })
    expect(uiReduce({}, { type: 'card' })).toBe(null)
    expect(actionId({ text: 'Invite friends…' })).toBe('invite-friends')
  })
})

import { statusCell } from '../src/core/console.js'

describe('console status grid', () => {
  const base = { name: 'Table 3', dealer: 'S', deal: SCENES[0].deal }
  it('bidding: A-<seat to bid>', () => expect(statusCell({ ...base, auction: ['1C', '1S'] }).code).toBe('A-N'))
  it('play: T<trick>-<seat to play>', () => {
    expect(statusCell({ ...base, auction: ['1C', '1S', '3C', 'P', '3NT', 'P', 'P', 'P'], played: ['SK', 'S3', 'S7', 'S5'] }).code).toBe('T2-W')
  })
  it('done: =, +n, -n from the result', () => {
    const done = { ...base, auction: ['1C', '1S', '3C', 'P', '3NT', 'P', 'P', 'P'], stage: 'review' }
    expect(statusCell({ ...done, result: 'Made exactly' }).code).toBe('=')
    expect(statusCell({ ...done, result: 'Made +1' }).code).toBe('+1')
    expect(statusCell({ ...done, result: 'Down 2' })).toMatchObject({ code: '-2', kind: 'down' })
  })
  it('tooltips name the player as well as the seat', () => {
    expect(statusCell({ ...base, names: { N: 'Ana' }, auction: ['1C', '1S'] }).tip).toBe('Table 3: North (Ana) to bid')
  })
  it('slow after a minute; help flagged', () => {
    expect(statusCell({ ...base, auction: [], waitingSec: 75, help: 'E' })).toMatchObject({ slow: true, help: true, n: '3' })
  })
})

describe('par under the double-dummy table', () => {
  it('names each tied contract and the score to the side that declares', () => {
    const p = parFace({ score_ns: 300, contracts: [{ side: 'EW', declarer: 'EW', level: 5, strain: 'H', doubled: true, tricks: 9, result: -2 }, { side: 'EW', declarer: 'W', level: 5, strain: 'NT', doubled: true, tricks: 9, result: -2 }] })
    expect(p.items[0]).toEqual({ level: '5', symbol: '♥', red: true, x: 'X', by: 'by EW', result: '−2' })
    expect(p.items[1]).toMatchObject({ symbol: 'NT', red: false, by: 'by W' })
    expect(p.score).toBe('EW −300')
    expect(parFace({ score_ns: 460, contracts: [{ side: 'NS', declarer: 'S', level: 3, strain: 'NT', doubled: false, tricks: 11, result: 2 }] })).toMatchObject({ items: [{ result: '+2', x: '' }], score: 'NS +460' })
    expect(parFace({ score_ns: 0, contracts: [] }).score).toBe('Passed out')
    expect(parFace(null)).toBeNull()
    expect(ddTable('88aabb9aab2433224332').par).toBeNull()
  })
})

import { suitRuns } from '../src/core/index.js'
describe('running text', () => {
  it('marks ♥ and ♦ to be drawn red', () => {
    expect(suitRuns('Lead the ♥J, not a ♠ or ♦.')).toEqual([
      { text: 'Lead the ', red: false }, { text: '♥', red: true }, { text: 'J, not a ♠ or ', red: false }, { text: '♦', red: true }, { text: '.', red: false },
    ])
    expect(suitRuns('No suits')).toEqual([{ text: 'No suits', red: false }])
    expect(suitRuns('')).toEqual([])
  })
})

describe('last trick and the review (class feedback, 2026-12-22)', () => {
  const scene = SCENES.find((s) => s.id === 'b1-cardplay')
  const n = scene.played.length
  it('the trick counter is a button once a trick is done, and toggles the last trick', () => {
    const counter = buildPlan(scene, { layout: 'wide' }).items.find((i) => i.type === 'counter')
    expect(counter.last).toMatchObject({ text: 'Last trick', on: false })
    expect(counter.value).toBe(String(n))
    const first = buildPlan({ ...scene, played: scene.played.slice(0, 3) }, { layout: 'wide' }).items.find((i) => i.type === 'counter')
    expect(first.last).toBeUndefined()
    const ui = uiReduce({}, { type: 'lasttrick', value: String(n) })
    expect(ui.lastTrick).toBe(n)
    expect(uiReduce(ui, { type: 'lasttrick', value: String(n) }).lastTrick).toBeNull()
  })
  it('showing the last trick: its four cards, leader ringed, winner marked, and the way back', () => {
    const plan = buildPlan(scene, { layout: 'wide', ui: { lastTrick: n } })
    const trick = plan.items.filter((i) => i.type === 'trick')
    expect(trick.map((t) => `${t.symbol}${t.rank}`)).toEqual(['♠10', '♥3', '♠2', '♠J'])
    expect(trick.find((t) => t.lead).rank).toBe('10')
    expect(trick.find((t) => t.win).rank).toBe('J')
    expect(plan.items.find((i) => i.type === 'lastlabel')).toMatchObject({ title: 'Trick 4: You won', value: String(n) })
    expect(plan.items.find((i) => i.type === 'counter').last).toMatchObject({ on: true, text: 'Back to play' })
  })
  it('the next card played ends the last-trick view on its own', () => {
    const plan = buildPlan({ ...scene, played: [...scene.played, 'C9'] }, { layout: 'wide', ui: { lastTrick: n } })
    expect(plan.items.some((i) => i.type === 'lastlabel')).toBe(false)
    expect(plan.items.filter((i) => i.type === 'trick')).toHaveLength(4)
  })
  it('trick rows: leader first, winner, running tricks, the unfinished trick last', () => {
    const rows = trickRows({ level: 3, strain: 'NT', declarer: 'S' }, scene.played)
    expect(rows).toHaveLength(5)
    expect(rows[0]).toMatchObject({ n: 1, leader: 'W', winner: 'W', ns: 0, ew: 1 })
    expect(rows[1]).toMatchObject({ n: 2, winner: 'S', ns: 1, ew: 1 })
    expect(rows[4]).toMatchObject({ winner: null, ns: 2, ew: 2 })
    expect(rows[4].plays).toHaveLength(3)
  })
  it('the review: the hands as dealt with trick numbers, and the play trick by trick', () => {
    const s = SCENES.find((x) => x.id === 'b1-review-tricks')
    const plan = buildPlan(s, { layout: 'wide', ui: { focus: { table: null, n: 7 } } })
    const cards = plan.items.filter((i) => i.type === 'row' || i.type === 'side').flatMap((i) => i.cards)
    // trick 7 picked: the hands as it started, the six tricks before gone
    expect(cards).toHaveLength(52 - 24)
    expect(cards.every((c) => c.tag && c.tag.n >= 7 && c.tag.n <= 13)).toBe(true)
    expect(cards.filter((c) => c.tag.focus)).toHaveLength(4)
    const all = buildPlan(s, { layout: 'wide' }).items.filter((i) => i.type === 'row' || i.type === 'side').flatMap((i) => i.cards)
    expect(all).toHaveLength(52)
    expect(buildPlan(s, { layout: 'wide', ui: { focus: { table: null, n: 1 } } }).items.filter((i) => i.type === 'row' || i.type === 'side').flatMap((i) => i.cards)).toHaveLength(52)
    const list = plan.panel.blocks.find((b) => b.type === 'tricklist')
    expect(list.rows).toHaveLength(13)
    expect(list.rows[6].focus).toBe(true)
    expect(list.rows[0].cards[0]).toMatchObject({ seat: 'W', symbol: '♠', rank: 'K', lead: true, win: true })
    expect(list.rows[12]).toMatchObject({ ns: String(rows13(FULL_PLAY).ns), ew: String(rows13(FULL_PLAY).ew) })
    expect(plan.panel.blocks.map((b) => b.type)).toEqual(['tricklist', 'dd'])
    // the scene can keep the old review (what's left in the hands, no list)
    const off = buildPlan({ ...s, reviewDealt: false }, { layout: 'wide' })
    expect(off.panel.blocks.some((b) => b.type === 'tricklist')).toBe(false)
  })
})
const rows13 = (played) => replay({ level: 3, strain: 'NT', declarer: 'S' }, played).tricks

describe('console tiles mark the vulnerable side', () => {
  const scene = SCENES.find((s) => s.id === 'c1-console')
  const labels = (vul) => buildPlan({ ...scene, tables: scene.tables.map((t) => ({ ...t, vul })) }, { layout: 'wide' })
    .items.filter((i) => i.type === 'label' && i.table === scene.tables[0].name)
  it('NS vulnerable: North and South', () => {
    expect(labels('NS').filter((l) => l.vul).map((l) => l.seat).sort()).toEqual(['N', 'S'])
  })
  it('none, and none before a deal', () => {
    expect(labels('None').some((l) => l.vul)).toBe(false)
    expect(labels('Both').filter((l) => l.vul)).toHaveLength(4)
  })
})
