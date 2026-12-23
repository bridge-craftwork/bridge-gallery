import { describe, expect, it } from 'vitest'
import { buildPlan, defaultGoal, planReduce, planStart, planTotal, planWords, pollBlocks, pollReduce, tallyPoll, tallyBlock } from '../src/core/index.js'

describe('polls', () => {
  it('a bid poll answers on the first call, and Change opens it again', () => {
    const p = { id: 1, kind: 'bid' }
    const r = pollReduce(p, { type: 'call', call: '2H' })
    expect(r.send).toBe('2H')
    expect(pollReduce(r.poll, { type: 'call', call: '3S' })).toBeNull()
    const c = pollReduce(r.poll, { type: 'action', id: 'poll-change' })
    expect(pollReduce(c.poll, { type: 'call', call: '3S' }).send).toBe('3S')
  })
  it('without an auction every call is open; with one, only the legal ones', () => {
    const free = pollBlocks({ kind: 'bid' }).find((b) => b.type === 'biddingbox')
    expect([free.canDouble, free.canRedouble, free.minLevel]).toEqual([true, true, 1])
    const after = pollBlocks({ kind: 'bid', auction: ['1S'], dealer: 'N' }).find((b) => b.type === 'biddingbox')
    expect([after.canDouble, after.canRedouble]).toEqual([true, false])
  })
  it('a card poll offers the hand given, else all 52', () => {
    expect(pollBlocks({ kind: 'card', hand: 'KQJT4.863.72.A54' }).find((b) => b.type === 'cardpick').rows.map((r) => r.cards.length)).toEqual([5, 3, 2, 3])
    expect(pollBlocks({ kind: 'card' }).find((b) => b.type === 'cardpick').rows.flatMap((r) => r.cards)).toHaveLength(52)
  })
  it('a typed answer ignores blanks and keeps 200 characters', () => {
    expect(pollReduce({ kind: 'text' }, { type: 'send', id: 'poll-send', text: '   ' })).toBeNull()
    expect(pollReduce({ kind: 'text' }, { type: 'send', id: 'poll-send', text: 'x'.repeat(300) }).send).toHaveLength(200)
  })
  it('the plan form: counts step from blank, the goal toggles, techniques by suit', () => {
    let d = planReduce(null, 'S+')
    d = planReduce(d, 'S+')
    d = planReduce(d, 'H-')
    d = planReduce(d, 'goal:9')
    d = planReduce(d, 'tech:Finesse:H')
    d = planReduce(d, 'tech:Finesse:S')
    expect(d.counts).toEqual({ S: 2, H: 0, D: null, C: null })
    expect(d.goal).toBe(9)
    expect(d.tech).toEqual({ Finesse: ['S', 'H'] })
    expect(planTotal(d)).toBe(2)
    expect(planReduce(d, 'tech:Finesse:S').tech).toEqual({ Finesse: ['H'] })
    expect(planReduce(planReduce(d, 'tech:Finesse:S'), 'tech:Finesse:H').tech).toEqual({})
    expect(planReduce(d, 'goal:9').goal).toBeNull()
  })
  it('notrump counts winners, a suit contract losers (the pbn-to-pdf sheet)', () => {
    expect(planWords({ level: 3, strain: 'NT' }).count).toBe('Count Sure Winners')
    expect(planWords({ level: 4, strain: 'S' }).techniques).toEqual(['Ruffs', 'Finesse', 'Pitch', 'Length'])
  })
  it('tallies bids most first, with names, and who has not answered', () => {
    const t = tallyPoll({ kind: 'bid' }, [{ name: 'A', value: '2H' }, { name: 'B', value: '2h' }, { name: 'C', value: 'P' }], { expected: ['A', 'B', 'C', 'D'] })
    expect(t.rows.map((r) => [r.label, r.count, r.names])).toEqual([['2♥', 2, 'A, B'], ['Pass', 1, 'C']])
    expect(t.waiting).toEqual(['D'])
    expect(tallyBlock({ kind: 'bid' }, t).sub).toBe('3 of 4 answered')
  })
  it('groups typed answers however they were written, and can leave names out', () => {
    const t = tallyPoll({ kind: 'text' }, [{ name: 'A', value: 'Forcing' }, { name: 'B', value: 'forcing!' }, { name: 'C', value: 'Not forcing' }], { names: false })
    expect(t.rows.map((r) => [r.label, r.count, r.names])).toEqual([['Forcing', 2, ''], ['Not forcing', 1, '']])
  })
  it('a suit contract asks “Draw trumps first?”; every plan sends a notes line', () => {
    let d = planReduce(null, 'trumps:yes')
    expect(d.trumps).toBe(true)
    expect(planReduce(d, 'trumps:yes').trumps).toBeNull()
    expect(planReduce(d, 'trumps:no').trumps).toBe(false)
    const suit = { id: 4, kind: 'plan', contract: { strain: 'H' }, draft: d }
    const blocks = pollBlocks(suit)
    expect(blocks.find((x) => x.type === 'planform').trumps).toEqual([{ v: 'yes', label: 'Yes', on: true }, { v: 'no', label: 'No', on: false }])
    expect(blocks.find((x) => x.type === 'answerbox')).toMatchObject({ name: 'notes', placeholder: 'Notes (optional)', buttons: [{ id: 'poll-send' }] })
    expect(pollBlocks({ id: 5, kind: 'plan', contract: { strain: 'NT' } }).find((x) => x.type === 'planform').trumps).toBeNull()
    const r = pollReduce(suit, { type: 'send', id: 'poll-send', text: '  Ruff a club first ' })
    expect(r.send).toMatchObject({ trumps: true, notes: 'Ruff a club first' })
    expect(pollBlocks(r.poll).find((x) => x.type === 'planform')).toMatchObject({ done: true, notes: 'Ruff a club first' })
    const t = tallyPoll(suit, [{ name: 'A', value: r.send }, { name: 'B', value: { ...r.send, trumps: false, notes: '' } }, { name: 'C', value: r.send }])
    expect(t.plan.trumps).toEqual([{ n: 'Yes', count: 2, top: true }, { n: 'No', count: 1, top: false }])
    expect(t.plan.notes.map((x) => [x.text, x.names])).toEqual([['Ruff a club first', 'A'], ['Ruff a club first', 'C']])
    expect(tallyPoll(suit, [{ name: 'A', value: r.send }], { names: false }).plan.notes[0].names).toBe('')
  })
  it('tallies plans suit by suit', () => {
    const v = (S) => ({ goal: 9, counts: { S, H: 3, D: 3, C: 0 }, tech: { Promotion: ['C'] } })
    const t = tallyPoll({ kind: 'plan', contract: { level: 3, strain: 'NT' } }, [{ name: 'A', value: v(2) }, { name: 'B', value: v(2) }, { name: 'C', value: v(1) }])
    expect(t.plan.cols[0].values).toEqual([{ n: '2', count: 2, top: true }, { n: '1', count: 1, top: false }])
    expect(t.plan.total[0]).toEqual({ n: '8', count: 2, top: true })
    expect(t.plan.tech[0]).toMatchObject({ label: 'Promotion ♣', count: 3 })
  })
  it('a poll card on its own is just the card', () => {
    const plan = buildPlan({ kind: 'poll', poll: { kind: 'text', question: 'Is it forcing?' } })
    expect(plan.items).toEqual([])
    expect(plan.panel).toMatchObject({ x: 0, y: 0, w: 460, floating: true })
    expect(plan.canvas).toEqual({ w: 460, h: plan.panel.h })
  })
  it('the plan starts at the goal the contract needs, and the goal steps within range', () => {
    expect(defaultGoal({ level: 3, strain: 'NT' })).toBe(9)
    expect(defaultGoal({ level: 4, strain: 'S' })).toBe(3)
    expect(defaultGoal({ strain: 'suit' })).toBe(3)
    expect(defaultGoal(null)).toBe(9)
    const nt = { id: 9, kind: 'plan', contract: { level: 6, strain: 'NT' } }
    expect(planStart(nt).goal).toBe(12)
    // every control is live from the start: no "choose the goal first"
    const form = pollBlocks(nt).find((b) => b.type === 'planform')
    expect(form).toMatchObject({ goal: '12', goalPre: 'at least', goalPost: 'winners', total: '–' })
    let p = pollReduce(nt, { type: 'plan', value: 'goal+' }).poll
    expect(p.draft.goal).toBe(13)
    p = pollReduce(p, { type: 'plan', value: 'goal+' }).poll
    expect(p.draft.goal).toBe(13)
    p = pollReduce(p, { type: 'plan', value: 'S+' }).poll
    expect(p.draft.counts.S).toBe(1)
    const suit = { id: 10, kind: 'plan', contract: { level: 4, strain: 'H' } }
    expect(planReduce(planStart(suit), 'goal-', suit.contract).goal).toBe(2)
    expect(planReduce({ goal: 0 }, 'goal-', suit.contract).goal).toBe(0)
    // the old click still works
    expect(planReduce(null, 'goal:9').goal).toBe(9)
  })
  it('sending an untouched plan sends the goal shown, in the same answer shape as before', () => {
    const r = pollReduce({ id: 11, kind: 'plan', contract: { level: 3, strain: 'NT' } }, { type: 'send', id: 'poll-send', text: '' })
    expect(r.send).toEqual({ goal: 9, counts: { S: null, H: null, D: null, C: null }, tech: {}, trumps: null, notes: '' })
  })
  it('the plan card is a side card, or a strip along the bottom of a portrait window', () => {
    const poll = { id: 12, kind: 'plan', contract: { level: 4, strain: 'S' } }
    const card = buildPlan({ kind: 'poll', poll })
    expect(card.canvas.w).toBe(460)
    expect(card.meta).toMatchObject({ shape: 'card', dock: 'right' })
    const strip = buildPlan({ kind: 'poll', poll }, { shape: 'strip' })
    expect(strip.canvas.w).toBe(860)
    expect(strip.meta).toMatchObject({ shape: 'strip', dock: 'bottom' })
    expect(strip.panel.blocks.find((b) => b.type === 'planform').strip).toBe(true)
    // at most ~40% of a portrait window's height, and of a landscape window's width
    expect(buildPlan({ kind: 'poll', poll, backdrop: { title: '' } }, { layout: 'tall' }).panel.h).toBeLessThanOrEqual(1200 * 0.4)
    expect(card.canvas.w).toBeLessThanOrEqual(1600 * 0.4)
    // other polls are unchanged
    expect(buildPlan({ kind: 'poll', poll: { kind: 'text' } }, { shape: 'strip' }).canvas.w).toBe(460)
  })
})
