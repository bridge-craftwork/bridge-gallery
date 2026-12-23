// Polls: the teacher asks the class a question and every student answers.
// Four kinds (Rick, 2026-12-14):
//
//   bid    "What would you bid?"        a bidding box
//   card   "What card would you play?"  a card picker (one hand's cards, or all 52)
//   text   "Is this bid forcing?"       a line of text
//   plan   declarer's plan              count winners (notrump) or losers (a suit
//                                      contract), the goal, and the techniques —
//                                      the pbn-to-pdf declarer's-plan sheet
//
// A poll is plain data:
//   { id, kind, question,
//     auction?, dealer?   (bid: the auction so far; without one every call is open)
//     hand?               (card: 'AKQ.JT9.876.5432' to pick from; without one, all 52)
//     contract?           (plan: { level, strain } — notrump counts winners, a suit losers)
//     answer?             the student's answer, once sent
//     draft?              plan: the form as filled so far
//     editing?            the student is changing a sent answer
//     results?            the class's answers, when the teacher shows them: tallyPoll(...)
//   }
// An answer is a call ('2H', 'P', 'X'), a card ('SQ'), a string, or a plan
// { goal, counts: { S, H, D, C }, tech: { Finesse: ['H'], … }, trumps, notes }:
// `trumps` (a suit contract: draw trumps first? true / false / null) and
// `notes` (a line of the student's own words, '' for none). A plan's form
// starts with the goal the contract needs (planStart), so the goal is sent
// even when the student leaves it alone.
//
// Only the latest poll matters: a new one replaces it, results and all.

import { SUITS, RANKS, SYMBOL, isRed, parseHand, rankLabel } from './cards.js'
import { parseCall } from './auction.js'
import { biddingBoxState } from './faces.js'
import { LAYOUTS } from './layouts.js'

export const POLL_KINDS = ['bid', 'card', 'text', 'plan']

/** The question a poll asks when the teacher doesn't write one. */
export const POLL_QUESTION = {
  bid: 'What would you bid?',
  card: 'What card would you play?',
  text: 'Type your answer',
  plan: 'Plan the play',
}

/**
 * The declarer's-plan sheet's words (pbn-to-pdf declarers_plan_small.rs,
 * winners_table.rs, losers_table.rs): notrump counts sure winners, a suit
 * contract fast and slow losers.
 */
export function planWords(contract) {
  const nt = !contract || contract.strain === 'NT'
  return nt
    ? { nt, goalPre: 'Goal: at least', goalPost: 'winners', count: 'Count Sure Winners', develop: 'Decide How to Develop Winners', techniques: ['Promotion', 'Length', 'Finesse', 'End Play'], goals: [7, 8, 9, 10, 11, 12, 13] }
    : { nt, goalPre: 'Goal: at most', goalPost: 'losers', count: 'Count Fast and Slow Losers', develop: 'Decide How to Reduce Losers', techniques: ['Ruffs', 'Finesse', 'Pitch', 'Length'], goals: [0, 1, 2, 3, 4, 5, 6] }
}

const emptyPlan = () => ({ goal: null, counts: { S: null, H: null, D: null, C: null }, tech: {}, trumps: null, notes: '' })

/**
 * The goal a plan starts with: what the contract needs (3NT: at least 9
 * winners; 4♠: at most 3 losers). Without a level, the usual game.
 */
export function defaultGoal(contract) {
  const w = planWords(contract)
  const lvl = Number(contract?.level)
  if (lvl >= 1 && lvl <= 7) return w.nt ? lvl + 6 : 7 - lvl
  return w.nt ? 9 : 3
}

/** A new plan for a poll: blank counts, the goal the contract needs. */
export function planStart(poll) {
  return { ...emptyPlan(), goal: defaultGoal(poll?.contract) }
}

/**
 * The plan form's clicks: 'goal+' / 'goal-' (the goal's stepper), 'goal:9'
 * (set it; the same value again clears it), 'S+', 'S-' (a suit's count),
 * 'tech:Finesse:H' (a toggle), 'trumps:yes' / 'trumps:no' (a toggle).
 * `contract` (optional) keeps the goal in range and starts it where the
 * contract needs. Returns the new draft.
 */
export function planReduce(draft, value, contract = null) {
  const d = draft
    ? { goal: draft.goal ?? null, counts: { ...emptyPlan().counts, ...draft.counts }, tech: { ...(draft.tech || {}) }, trumps: draft.trumps ?? null, notes: draft.notes || '' }
    : emptyPlan()
  const v = String(value)
  let m
  if ((m = /^goal:(\d+)$/.exec(v))) d.goal = d.goal === Number(m[1]) ? null : Number(m[1])
  else if ((m = /^goal([+-])$/.exec(v))) {
    const goals = planWords(contract).goals
    const lo = contract ? goals[0] : 0
    const hi = contract ? goals[goals.length - 1] : 13
    d.goal = d.goal == null ? defaultGoal(contract) : Math.max(lo, Math.min(hi, d.goal + (m[1] === '+' ? 1 : -1)))
  } else if ((m = /^([SHDC])([+-])$/.exec(v))) {
    const n = d.counts[m[1]]
    d.counts[m[1]] = m[2] === '+' ? Math.min(13, (n ?? 0) + 1) : n == null || n === 0 ? 0 : n - 1
  } else if ((m = /^tech:([A-Za-z ]+):([SHDC])$/.exec(v))) {
    const list = new Set(d.tech[m[1]] || [])
    list.has(m[2]) ? list.delete(m[2]) : list.add(m[2])
    d.tech[m[1]] = SUITS.filter((s) => list.has(s))
    if (!d.tech[m[1]].length) delete d.tech[m[1]]
  } else if ((m = /^trumps:(yes|no)$/.exec(v))) {
    const on = m[1] === 'yes'
    d.trumps = d.trumps === on ? null : on
  }
  return d
}

/** A plan's total: the suits counted so far (null until one is). */
export function planTotal(p) {
  const vals = SUITS.map((s) => p?.counts?.[s]).filter((n) => n != null)
  return vals.length ? vals.reduce((a, b) => a + b, 0) : null
}

/**
 * A student's clicks on a poll, the same in every app: returns the new poll,
 * plus `send` (the answer to send to the teacher) when the click answers it.
 * Events: call / card (bid and card polls answer at once), send (text, and the
 * plan's Send), plan (the form), action poll-change (change a sent answer).
 */
export function pollReduce(poll, ev) {
  if (!poll) return null
  const open = poll.answer == null || poll.editing
  if (ev.type === 'action' && ev.id === 'poll-change') return { poll: { ...poll, editing: true, draft: poll.kind === 'plan' ? poll.answer : poll.draft } }
  if (!open) return null
  if (poll.kind === 'bid' && ev.type === 'call') return answered(poll, ev.call)
  if (poll.kind === 'card' && ev.type === 'card') return answered(poll, ev.card)
  if (poll.kind === 'text' && ev.type === 'send' && ev.id === 'poll-send') {
    const t = String(ev.text || '').trim().slice(0, 200)
    return t ? answered(poll, t) : null
  }
  if (poll.kind === 'plan' && ev.type === 'plan') return { poll: { ...poll, draft: planReduce(poll.draft || planStart(poll), ev.value, poll.contract) } }
  if (poll.kind === 'plan' && ev.id === 'poll-send' && (ev.type === 'action' || ev.type === 'send')) {
    // the Send beside the notes line carries what was typed there; the goal shown is the goal sent
    const plan = planReduce(poll.draft || planStart(poll), '')
    if (ev.type === 'send') plan.notes = String(ev.text || '').trim().slice(0, 200)
    return answered(poll, plan)
  }
  return null
}
const answered = (poll, answer) => ({ poll: { ...poll, answer, editing: false }, send: answer })

/** A call or a card as short text: '2♥', 'Pass', 'X', '♠Q'. */
export function answerText(kind, a) {
  if (a == null) return ''
  if (kind === 'bid') {
    const c = parseCall(a)
    return c.kind === 'pass' ? 'Pass' : c.kind === 'bid' ? `${c.level}${SYMBOL[c.strain]}` : c.call
  }
  if (kind === 'card') return `${SYMBOL[a[0]]}${rankLabel(a.slice(1))}`
  if (kind === 'plan') {
    const t = planTotal(a)
    return t == null ? 'a plan' : `${t} in all`
  }
  return String(a)
}
const answerRed = (kind, a) => (kind === 'bid' ? (() => { const c = parseCall(a); return c.kind === 'bid' && isRed(c.strain) })() : kind === 'card' ? isRed(a[0]) : false)

// Bids sort by rank, Pass first, then X, XX; cards by suit then rank.
const CALL_ORDER = (a) => { const c = parseCall(a); return c.kind === 'pass' ? -3 : c.kind === 'double' ? 100 : c.kind === 'redouble' ? 101 : c.level * 5 + ['C', 'D', 'H', 'S', 'NT'].indexOf(c.strain) }
const CARD_ORDER = (a) => SUITS.indexOf(a[0]) * 13 + RANKS.indexOf(a.slice(1))
const textKey = (t) => String(t).toLowerCase().replace(/[^a-z0-9♠♥♦♣]+/g, ' ').trim()

/**
 * The class's answers, tallied. `answers` is [{ name, value }] (latest per
 * student); `expected` (optional) the names of everyone who could answer.
 * `names: false` leaves who said what out (what the class sees).
 * Returns { kind, answered, of, rows: [{ key, label, red, count, pct, names, top }],
 *   plan?: {...}, waiting: [names] }.
 */
export function tallyPoll(poll, answers, { expected = null, names = true } = {}) {
  const kind = poll.kind
  const list = (answers || []).filter((a) => a && a.value != null && a.value !== '')
  const out = { kind, answered: list.length, of: expected ? expected.length : list.length, rows: [], waiting: [] }
  if (expected) {
    const got = new Set(list.map((a) => a.name))
    out.waiting = expected.filter((n) => !got.has(n))
  }
  if (kind === 'plan') {
    out.plan = tallyPlan(poll, list, names)
    return out
  }
  const groups = new Map()
  for (const a of list) {
    let key
    try { key = kind === 'bid' ? parseCall(a.value).call : kind === 'card' ? String(a.value).toUpperCase() : textKey(a.value) } catch { continue }
    if (!key) continue
    const g = groups.get(key) || { key, forms: new Map(), names: [] }
    const form = kind === 'text' ? String(a.value).trim() : key
    g.forms.set(form, (g.forms.get(form) || 0) + 1)
    g.names.push(a.name)
    groups.set(key, g)
  }
  const max = Math.max(0, ...[...groups.values()].map((g) => g.names.length))
  const order = kind === 'bid' ? CALL_ORDER : kind === 'card' ? CARD_ORDER : () => 0
  out.rows = [...groups.values()]
    .sort((a, b) => b.names.length - a.names.length || order(a.key) - order(b.key))
    .map((g) => {
      // a typed answer shows the way most people wrote it
      const form = [...g.forms.entries()].sort((a, b) => b[1] - a[1])[0][0]
      const count = g.names.length
      return {
        key: g.key, label: kind === 'text' ? form : answerText(kind, g.key), red: kind === 'text' ? false : answerRed(kind, g.key),
        count, pct: out.answered ? Math.round((100 * count) / out.answered) : 0, names: names ? g.names.join(', ') : '', top: count === max,
      }
    })
  return out
}

function tallyPlan(poll, list, names) {
  const words = planWords(poll.contract)
  const count = (vals) => {
    const m = new Map()
    for (const v of vals) if (v != null) m.set(v, (m.get(v) || 0) + 1)
    const max = Math.max(0, ...m.values())
    return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0] - b[0]).map(([n, k]) => ({ n: String(n), count: k, top: k === max }))
  }
  const cols = SUITS.map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s), values: count(list.map((a) => a.value?.counts?.[s])) }))
  const tech = []
  for (const t of words.techniques) {
    for (const s of SUITS) {
      const who = list.filter((a) => (a.value?.tech?.[t] || []).includes(s)).map((a) => a.name)
      if (who.length) tech.push({ key: t + s, label: `${t} ${SYMBOL[s]}`, red: isRed(s), count: who.length, pct: list.length ? Math.round((100 * who.length) / list.length) : 0, names: names ? who.join(', ') : '', top: false })
    }
  }
  tech.sort((a, b) => b.count - a.count)
  const most = Math.max(0, ...tech.map((x) => x.count))
  for (const x of tech) x.top = x.count === most
  // a suit contract: draw trumps first? as Yes ×n, No ×n
  let trumps = null
  if (!words.nt) {
    const yes = list.filter((a) => a.value?.trumps === true).length
    const no = list.filter((a) => a.value?.trumps === false).length
    trumps = [{ n: 'Yes', count: yes, top: yes > 0 && yes >= no }, { n: 'No', count: no, top: no > 0 && no >= yes }].filter((x) => x.count)
  }
  const notes = list
    .filter((a) => String(a.value?.notes || '').trim())
    .map((a, i) => ({ key: String(i), text: String(a.value.notes).trim().slice(0, 200), names: names ? a.name : '' }))
  return {
    ...words,
    trumps,
    notes,
    goal: count(list.map((a) => a.value?.goal)),
    cols,
    total: count(list.map((a) => planTotal(a.value))),
    tech,
  }
}

/** The tally as a panel block (the console's Poll tab, and the class when shown). */
export function tallyBlock(poll, t, { head = null } = {}) {
  const q = poll.question || POLL_QUESTION[poll.kind]
  const sub = `${t.answered} of ${t.of} answered`
  const none = t.answered ? '' : 'No answers yet.'
  if (t.kind === 'plan') return { type: 'plantally', head: head || q, sub, none, waiting: t.waiting.join(', '), ...t.plan }
  return { type: 'tally', head: head || q, sub, none, rows: t.rows, waiting: t.waiting.join(', ') }
}

/**
 * A student's poll as panel blocks: the question, then the way to answer it
 * (or the answer sent, with Change), then the class's answers if the teacher
 * has shown them.
 */
export function pollBlocks(poll, { level = null, shape = 'card' } = {}) {
  const blocks = []
  const kind = poll.kind
  const sent = poll.answer != null && !poll.editing
  const strip = shape === 'strip'
  // the plan keeps its question to a line or two: the form is what needs the room
  blocks.push({ type: 'pollq', label: 'Your teacher asks', text: poll.question || POLL_QUESTION[kind], compact: kind === 'plan' })
  if (sent) {
    blocks.push({ type: 'answered', label: 'Your answer', text: kind === 'plan' ? 'Sent' : answerText(kind, poll.answer), red: answerRed(kind, poll.answer), change: poll.results ? null : 'Change' })
    if (kind === 'plan') blocks.push(planForm(poll, poll.answer, true, strip))
  } else if (kind === 'bid') {
    const auction = poll.auction || []
    const b = biddingBoxState(auction, poll.dealer || 'N', level)
    // without an auction every call is open: the question is on the teacher's page
    if (!auction.length) Object.assign(b, { canDouble: true, canRedouble: true })
    blocks.push({ type: 'biddingbox', ...b, waiting: false })
  } else if (kind === 'card') {
    blocks.push(cardPick(poll))
  } else if (kind === 'text') {
    blocks.push({ type: 'answerbox', value: poll.answer || '', reset: String(poll.id ?? ''), placeholder: 'Your answer', max: 200, buttons: [{ id: 'poll-send', label: 'Send', style: 'primary' }] })
  } else if (kind === 'plan') {
    blocks.push(planForm(poll, poll.draft || planStart(poll), false, strip))
    // the notes line, with the Send that carries it
    blocks.push({ type: 'answerbox', name: 'notes', value: poll.draft?.notes || '', reset: `${poll.id ?? ''}:${poll.editing ? 'edit' : 'new'}`, placeholder: 'Notes (optional)', max: 200, buttons: [{ id: 'poll-send', label: 'Send my plan', style: 'primary' }] })
  }
  if (poll.results) blocks.push(tallyBlock(poll, poll.results, { head: 'The class answered' }))
  return blocks
}

/** The card picker: four rows of ranks (only the hand's, when the poll gives one). */
function cardPick(poll) {
  const hand = poll.hand ? parseHand(poll.hand) : null
  return {
    type: 'cardpick', hand: !!hand,
    rows: SUITS.map((s) => ({
      s, symbol: SYMBOL[s], red: isRed(s),
      cards: (hand ? hand[s] : RANKS).map((r) => ({ code: s + r, rank: rankLabel(r) })),
    })).filter((r) => r.cards.length),
  }
}

/**
 * The declarer's-plan form (redesigned after the 2026-12-22 class: nobody
 * finished it in five minutes). Every field is live at once, in order, with
 * big controls and no "click here first" step:
 *   1 the goal, a − / + stepper starting at what the contract needs
 *   2 a count per suit, − / + steppers (blank until touched), and the total
 *   3 the techniques, a grid of suit buttons per technique (tap any)
 *   4 a suit contract: draw trumps first? Yes / No
 * then the notes line and one Send (the `answerbox` block after it).
 * `strip` lays it out in two columns, for a strip along the bottom.
 */
function planForm(poll, value, done, strip = false) {
  const w = planWords(poll.contract)
  const p = value || emptyPlan()
  const pre = w.goalPre.replace(/^Goal: /, '')
  return {
    type: 'planform', done, strip,
    goalHead: 'Goal', goalPre: pre, goalPost: w.goalPost, goal: p.goal == null ? '–' : String(p.goal),
    count: w.nt ? 'Count your sure winners' : 'Count your losers', develop: w.nt ? 'How will you make more?' : 'How will you lose fewer?',
    hint: done ? '' : 'tap all you plan to use',
    cols: SUITS.map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s), n: p.counts?.[s] == null ? '–' : String(p.counts[s]) })),
    total: planTotal(p) == null ? '–' : String(planTotal(p)),
    techs: w.techniques.map((t) => ({ name: t, suits: SUITS.map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s), on: (p.tech?.[t] || []).includes(s) })) })),
    // a suit contract asks whether to draw trumps first
    trumps: w.nt ? null : [{ v: 'yes', label: 'Yes', on: p.trumps === true }, { v: 'no', label: 'No', on: p.trumps === false }],
    notes: done ? String(p.notes || '') : '',
  }
}

// ---- the poll card: the student's poll floating over the teacher's page

const CARD_W = 460
// the declarer's plan as a strip along the bottom (a portrait window)
const STRIP_W = 860
// block heights, for sizing the card (the panel scrolls if a guess is short)
const H = { pad: 44, gap: 18, biddingbox: 190, cardpick: 4 * 52 + 3 * 8, answerbox: 54, answered: 64, buttons: 40 }
function estimate(b, w = CARD_W) {
  if (b.type === 'pollq' && b.compact) return 26 + 25 * Math.max(1, Math.ceil(b.text.length / ((w - 70) / 11)))
  if (b.type === 'pollq') return 40 + 31 * Math.max(1, Math.ceil(b.text.length / 28))
  if (b.type === 'cardpick') return b.rows.length * (b.hand ? 64 : 52) + (b.rows.length - 1) * 8
  if (b.type === 'planform' && b.strip) return Math.max(54 + 8 + 168 + (b.trumps ? 56 : 0), 190) + (b.notes ? 38 : 0)
  if (b.type === 'planform') return 54 + 168 + 190 + (b.trumps ? 56 : 0) + 3 * 8 + (b.notes ? 38 : 0)
  if (b.type === 'tally') return 60 + b.rows.length * 46 + (b.waiting ? 26 : 0)
  if (b.type === 'plantally') return 300 + b.tech.length * 30 + (b.trumps && b.trumps.length ? 34 : 0) + (b.notes.length ? 40 + b.notes.length * 30 : 0)
  return H[b.type] || 40
}

/**
 * A `kind: 'poll'` scene: { kind: 'poll', poll, backdrop? }. On its own the plan is
 * just the card (CARD_W wide, as tall as its contents) for an app to float over
 * whatever it shows. With `backdrop` (the gallery) the card sits over a stand-in
 * for the teacher's page at the layout's size.
 */
export function buildPollPlan(scene, opts = {}) {
  const ui = opts.ui || {}
  const L = opts.layout ? LAYOUTS[opts.layout] : null
  const tall = !!L && L.h > L.w
  // the declarer's plan: a card docked at the side, or (a portrait window) a strip along the bottom
  const shape = scene.poll?.kind === 'plan' ? (opts.shape || scene.shape || (scene.backdrop && tall ? 'strip' : 'card')) : 'card'
  const W = shape === 'strip' ? STRIP_W : CARD_W
  const dock = shape === 'strip' ? 'bottom' : 'right'
  const blocks = pollBlocks(scene.poll, { level: ui.level, shape })
  const h = Math.min(900, H.pad + blocks.reduce((k, b) => k + estimate(b, W), 0) + H.gap * (blocks.length - 1))
  if (!scene.backdrop || !L) {
    return { canvas: { w: W, h }, items: [], panel: { x: 0, y: 0, w: W, h, side: 'card', floating: true, blocks }, meta: { stage: 'poll', shape, dock } }
  }
  const items = []
  const m = 24
  const pageH = tall ? L.h - h - 3 * m : L.h - 2 * m
  const pageW = tall ? L.w - 2 * m : Math.min(L.w - W - 3 * m, Math.round(pageH * 1.33))
  items.push({ type: 'page', x: 0, y: 0, w: L.w, h: L.h, sheet: { x: m, y: m, w: pageW, h: pageH }, title: scene.backdrop.title || '', lines: scene.backdrop.lines || [] })
  const px = tall ? Math.round((L.w - W) / 2) : L.w - W - m
  const py = tall ? L.h - h - m : Math.max(m, L.h - h - m)
  return { canvas: { w: L.w, h: L.h }, items, panel: { x: px, y: py, w: W, h: Math.min(h, L.h - 2 * m), side: 'card', floating: true, blocks }, meta: { stage: 'poll', shape, dock } }
}
