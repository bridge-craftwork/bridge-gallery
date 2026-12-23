// The gallery's Components view: each component on its own, in its states.
//
// An example is cut out of a real scene's plan, so it is drawn with the same
// data and sizes as on the table and can't drift from it. `items` picks plan
// items (by type, or with a function), `blocks` picks panel blocks. `change`
// alters the scene first, for a state no scene shows.
import { buildPlan } from '../src/core/index.js'
import { SCENES, FULL_PLAY } from './index.js'

const PAD = 16
const DD = '88aabb9aab2433224332'
const ddPanel = (dd, ddPar) => (s) => ({ ...s, panel: { dd, ddPar } })
const contract = (side, declarer, level, strain, tricks, doubled = false) => ({ side, declarer, level, strain, doubled, tricks, result: tricks - level - 6 })
// everything that makes up the console's first table tile
const firstTile = (it) => it.inDesk && (it.type === 'tilehead' || it.type === 'tilebody' ? it.x < 100 && it.y < 100 : (it.cards?.[0]?.table ?? it.table) === 'Table 1')

export const GROUPS = [
  { key: 'table', title: 'On the table' },
  { key: 'bidding', title: 'Bidding' },
  { key: 'result', title: 'Result and double dummy' },
  { key: 'panel', title: 'Side panel' },
  { key: 'poll', title: 'Polls' },
  { key: 'console', title: 'Bars and console' },
]

export const COMPONENTS = [
  { id: 'hand', group: 'table', title: 'Hand', note: 'A row of full cards, or stacked by suit for the side hands.', examples: [
    { label: 'Your hand, bidding', scene: 'b3-bidding', items: 'row' },
    { label: 'Side hand, by suit (review: as dealt, tricks numbered)', scene: 'b3-review', items: 'side', seat: 'W' },
    { label: 'Review: as dealt, a trick lit up', scene: 'b3-review', items: 'row', seat: 'S', opts: { ui: { focus: { table: null, n: 2 } } } },
    { label: 'Face down', scene: 'b3-bidding', items: 'backs', seat: 0 },
    { label: 'As text (console)', scene: 'c1-console', items: 'texthand', seat: 0 },
  ] },
  { id: 'nameplate', group: 'table', title: 'Nameplate', note: 'Seat, name or BOT, relation and role, points, dealer.', examples: [
    { label: 'You, declarer and dealer', scene: 'b3-review', items: 'label', seat: 'S', w: 250 },
    { label: 'Partner, dummy', scene: 'b3-review', items: 'label', seat: 'N', w: 250 },
    { label: 'A bot', scene: 'b3-review', items: 'label', seat: 'W', w: 250 },
    { label: 'With points', scene: 'b1-bidding', items: 'label', seat: 'S', w: 330 },
  ] },
  { id: 'trick', group: 'table', title: 'Current trick', note: 'The cards played to the trick, each in front of its seat.', examples: [
    { label: 'Three cards in', scene: 'b1-cardplay', items: 'trick' },
    { label: 'Last trick (the counter tapped)', scene: 'b1-cardplay', items: ['trick', 'lastlabel'], opts: { ui: { lastTrick: 19 } } },
  ] },
  { id: 'board', group: 'table', title: 'Board marker', note: 'Board number, dealer, and vulnerable sides in red.', examples: ['None', 'NS', 'EW', 'All'].map((vul) => (
    { label: `${vul} vulnerable`, scene: 'b3-bidding', items: 'board', change: (s) => ({ ...s, vul }) })) },
  { id: 'counter', group: 'table', title: 'Trick counter', note: 'Tricks won by each side. Once a trick is done, tap it to see the last trick.', examples: [
    { label: 'In play', scene: 'b1-cardplay', items: 'counter' },
    { label: 'Showing the last trick', scene: 'b1-cardplay', items: 'counter', opts: { ui: { lastTrick: 19 } } },
    { label: 'First trick (nothing to look back on)', scene: 'b1-cardplay', items: 'counter', change: (s) => ({ ...s, played: s.played.slice(0, 2) }) },
  ] },
  { id: 'bidding-box', group: 'bidding', title: 'Bidding box', note: 'Pick a level, then a strain.', examples: [
    { label: 'Your turn', scene: 'b3-bidding', blocks: 'biddingbox' },
    { label: 'Level chosen', scene: 'b3-bidding', blocks: 'biddingbox', opts: { ui: { level: 3 } } },
    { label: 'Redouble available', scene: 'b3-bidding', blocks: 'biddingbox', change: (s) => ({ ...s, auction: ['1H', 'X'] }) },
  ] },
  { id: 'bid-cards', group: 'bidding', title: 'Bid cards', note: 'Calls laid in front of each seat.', examples: [
    { label: 'Four calls', scene: 'b3-bidding', items: 'bid' },
    { label: 'Bot calls explained', scene: 'b3-explained', items: 'bid' },
  ] },
  { id: 'auction', group: 'bidding', title: 'Auction grid', note: 'Your side and theirs, tinted.', examples: [
    { label: 'In the panel', scene: 'b1-cardplay', blocks: 'auction' },
    { label: 'With a BBA difference', scene: 'b3-review', blocks: 'auction' },
    { label: 'Opened from the contract', scene: 'b1-auction-popup', items: 'popup' },
    { label: 'Small (console)', scene: 'c1-console', items: 'grid', seat: 0 },
  ] },
  { id: 'contract', group: 'result', title: 'Contract', note: 'The contract in the corner during play; click it for the auction.', examples: [
    { label: '3NT by South', scene: 'b1-cardplay', items: 'chip', w: 220 },
    { label: 'Doubled', scene: 'b1-cardplay', items: 'chip', w: 220, change: (s) => ({ ...s, auction: [...s.auction.slice(0, 5), 'X', 'P', 'P', 'P'] }) },
  ] },
  { id: 'result', group: 'result', title: 'Result', note: 'The contract and how it went.', examples: [
    { label: 'Made', scene: 'b3-review', items: 'result' },
    { label: 'Down', scene: 'b3-review', items: 'result', change: (s) => ({ ...s, result: 'Down 2' }) },
  ] },
  { id: 'double-dummy', group: 'result', title: 'Double dummy and par', note: 'Tricks by seat and strain, the contract marked, with par underneath. Partners who take the same tricks share a row.', examples: [
    { label: 'With par', scene: 'b3-review', blocks: 'dd' },
    { label: 'Par is a sacrifice', scene: 'b3-review', blocks: 'dd', change: ddPanel('8a4778a4775396653966', { score_ns: 300, contracts: [contract('EW', 'EW', 5, 'H', 9, true)] }) },
    { label: 'Two par contracts', scene: 'b3-review', blocks: 'dd', change: ddPanel('8aa778aa775336653366', { score_ns: 420, contracts: [contract('NS', 'NS', 4, 'H', 10), contract('NS', 'NS', 4, 'S', 10)] }) },
    { label: 'Passed out', scene: 'b3-review', blocks: 'dd', change: (s) => ({ ...ddPanel('6'.repeat(20), { score_ns: 0, contracts: [] })(s), auction: ['P', 'P', 'P', 'P'], played: [] }) },
    { label: 'No par', scene: 'b3-review', blocks: 'dd', change: ddPanel(DD) },
  ] },
  { id: 'trick-list', group: 'result', title: 'The play, trick by trick', note: 'Each trick from its leader (ringed), the winner in green, the tricks each side has. Tap a trick to light it up in the hands.', examples: [
    { label: 'Four tricks played', scene: 'b3-review', blocks: 'tricklist' },
    { label: 'A whole hand, one trick lit up', scene: 'b1-review', blocks: 'tricklist', change: (s) => ({ ...s, played: FULL_PLAY }), opts: { ui: { focus: { table: null, n: 7 } } } },
  ] },
  { id: 'notes', group: 'panel', title: 'Text and notices', note: 'What the panel says.', examples: [
    { label: 'Callout, title, text', scene: 'a1-bidding', blocks: ['callout', 'title', 'text'] },
    ...['info', 'ok', 'error'].map((tone) => ({ label: `Notice: ${tone}`, scene: 'b3-class', blocks: 'notice', change: (s) => ({ ...s, panel: { notices: [{ text: { info: 'Ana undid the last call.', ok: 'Ana claimed the rest: 10 tricks.', error: 'That card can’t be played now.' }[tone], tone }] } }) })),
  ] },
  { id: 'claim', group: 'panel', title: 'Claim', note: 'Choose how many of the remaining tricks, then claim.', examples: [
    { label: 'Choosing', scene: 'b3-claim', blocks: 'claim' },
    { label: 'Refused', scene: 'b3-claim', blocks: 'claim', change: (s) => ({ ...s, panel: { claim: { max: 9, chosen: 9, error: 'A claim of 9 wasn’t accepted. You can guarantee 7 more tricks.' } } }) },
    { label: 'Checking', scene: 'b3-claim', blocks: 'claim', change: (s) => ({ ...s, panel: { claim: { max: 9, chosen: 7, checking: true } } }) },
  ] },
  { id: 'poll-question', group: 'poll', title: 'Poll question', note: 'What a student sees for each kind of poll.', examples: [
    { label: 'A bid', scene: 'c1-poll-bid', blocks: 'all' },
    { label: 'A card', scene: 'c1-poll-card', blocks: 'all' },
    { label: 'Typed answer', scene: 'c1-poll-text', blocks: 'all' },
    { label: 'Answered, results shown', scene: 'c1-poll-shown', blocks: 'all' },
  ] },
  { id: 'poll-plan', group: 'poll', title: 'Declarer’s plan', note: 'Winners in notrump; losers, and “Draw trumps first?”, in a suit.', examples: [
    { label: 'Notrump', scene: 'c1-poll-plan', blocks: ['planform', 'answerbox'] },
    { label: 'Suit contract', scene: 'c1-poll-plan-suit', blocks: ['planform', 'answerbox'] },
    { label: 'As a strip along the bottom (a portrait window)', scene: 'c1-poll-plan-page', blocks: 'all', opts: { shape: 'strip' } },
    { label: 'Sent', scene: 'c1-poll-plan-page', blocks: 'all', change: (s) => ({ ...s, poll: { ...s.poll, answer: { ...s.poll.draft, counts: { S: 1, H: 0, D: 1, C: 1 }, notes: 'Finesse the ♣Q' } } }) },
  ] },
  { id: 'poll-tally', group: 'poll', title: 'Poll answers', note: 'The class’s answers, as the teacher sees them.', examples: [
    { label: 'Bids', scene: 'c1-console-poll', blocks: 'tally' },
    { label: 'Typed answers', scene: 'c1-console-poll-text', blocks: 'tally' },
    { label: 'Plans, notrump', scene: 'c1-console-poll-plan', blocks: 'plantally' },
    { label: 'Plans, suit', scene: 'c1-console-poll-plan-suit', blocks: 'plantally' },
  ] },
  { id: 'bar', group: 'console', title: 'Top bar', note: 'The bar across each app.', examples: [
    { label: 'Student table', scene: 'b3-review', items: 'chrome', pad: 0 },
    { label: 'Teacher console', scene: 'c1-console', items: 'chrome', pad: 0 },
  ] },
  { id: 'table-tile', group: 'console', title: 'Table tile', note: 'One table in the teacher’s console.', examples: [
    { label: '4-up', scene: 'c1-console', items: firstTile, pad: 0 },
  ] },
  { id: 'console-panel', group: 'console', title: 'Console panel', note: 'Table status, tabs, lists, buttons and choices.', examples: [
    { label: 'Status and tabs', scene: 'c1-console', blocks: ['status', 'tabs'] },
    { label: 'List and buttons', scene: 'c1-console', blocks: ['list', 'buttons'] },
    { label: 'Choices', scene: 'c1-console-planned', blocks: 'options' },
  ] },
]

const matches = (want, it) => (typeof want === 'function' ? want(it) : want === 'all' || [].concat(want).includes(it.type))
const moved = (it, dx, dy) => ({ ...it, inDesk: false, ...(it.x != null ? { x: it.x + dx, y: it.y + dy } : {}), ...(it.cards ? { cards: it.cards.map((c) => ({ ...c, x: c.x + dx, y: c.y + dy })) } : {}) })

/**
 * The plan for one example: only the pieces it shows, moved to the corner.
 * A panel example's height comes from its content (part.css), so `canvas.h` is 0.
 */
export function examplePlan(ex) {
  const base = SCENES.find((s) => s.id === ex.scene)
  const scene = ex.change ? ex.change(base) : base
  const plan = buildPlan(scene, { layout: 'wide', viewer: scene.viewer || undefined, ...ex.opts })
  if (ex.blocks) {
    const blocks = plan.panel.blocks.filter((b) => matches(ex.blocks, b))
    return { canvas: { w: plan.panel.w, h: 0 }, items: [], panel: { x: 0, y: 0, w: plan.panel.w, side: 'right', blocks }, meta: {} }
  }
  let picked = plan.items.filter((it) => matches(ex.items, it))
  if (typeof ex.seat === 'number') picked = picked.slice(ex.seat, ex.seat + 1)
  else if (ex.seat) picked = picked.filter((it) => it.seat === ex.seat)
  const boxes = picked.flatMap((it) => it.cards || [it]).map((b) => {
    const w = b.w ?? ex.w ?? 0
    return { x0: b.alignRight ? b.x - w : b.x, x1: b.alignRight ? b.x : b.x + w, y0: b.y, y1: b.y + (b.h ?? 0) }
  })
  const x0 = Math.min(...boxes.map((b) => b.x0))
  const y0 = Math.min(...boxes.map((b) => b.y0))
  const pad = ex.pad ?? PAD
  const canvas = { w: Math.ceil(Math.max(...boxes.map((b) => b.x1)) - x0 + pad * 2), h: Math.ceil(Math.max(...boxes.map((b) => b.y1)) - y0 + pad * 2) }
  return { canvas, items: [{ type: 'felt', x: 0, y: 0, ...canvas }, ...picked.map((it) => moved(it, pad - x0, pad - y0))], panel: null, meta: {} }
}
