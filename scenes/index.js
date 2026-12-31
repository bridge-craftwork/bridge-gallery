// Gallery scenes: one per app and phase. Data only — every renderer and every
// layout draws from these. `orientation: 'viewer'` scenes are also shown from
// a second seat in the gallery (an East–West seat if the viewer is North–South,
// and the reverse).

import { tallyPoll, tallyBlock } from '../src/core/poll.js'
import { parseDeal } from '../src/core/cards.js'
import { legalCards, remainingHands, replay } from '../src/core/play.js'

// Board 1: 3NT by South after West's spade overcall (from the A1 cardplay scene).
const B1 = {
  board: 1, dealer: 'S', vul: 'None',
  deal: 'N:63.AJ3.K52.KQJ62 742.8762.9763.54 AJ5.KQ4.AQJ.T987 KQT98.T95.T84.A3',
}
const B1_AUCTION = ['1C', '1S', '3C', 'P', '3NT', 'P', 'P', 'P']
const TRICK1 = ['SK', 'S3', 'S7', 'S5']
const MID = [...TRICK1, 'SQ', 'S6', 'S4', 'SA', 'C7', 'CA', 'C2', 'C4', 'ST', 'H3', 'S2', 'SJ', 'C8', 'C3', 'CK']
// the rest of the hand played out (each seat its highest legal card), for the review's trick list
export const FULL_PLAY = playOut(B1.deal, { level: 3, strain: 'NT', declarer: 'S' }, MID)
function playOut(deal, contract, start) {
  const played = [...start]
  const hands = parseDeal(deal)
  while (played.length < 52) {
    const p = replay(contract, played)
    const legal = legalCards(remainingHands(hands, p.bySeat)[p.next], p.current)
    played.push(legal[0])
  }
  return played
}

// Board 2: a competitive start with a double and a redouble, North–South vulnerable.
const B2 = {
  board: 2, dealer: 'N', vul: 'NS',
  deal: 'N:KQ4.AQJ75.K82.63 AJ86.4.AQ75.KJ92 T73.K92.JT94.AQ5 952.T863.63.T874',
}

// App chrome per app: what sits above the table in the real app.
const BOARD_MARKS = { 1: 'mastered star', 2: 'mastered star', 3: 'mastered star', 4: 'mastered star-grey', 6: 'mastered', 7: 'mastered star', 8: 'retaining', 9: 'learning', 15: 'mastered' }
const A1_CHROME = {
  rows: [
    { kind: 'lesson-head', left: [{ t: 'heading', text: 'Baker Bridge - Notrump Play' }], right: [{ t: 'pill', text: 'Progress' }, { t: 'pill', text: 'Accomplishments', tone: 'green' }, { t: 'pill', text: 'Baker Bridge', tone: 'blue' }, { t: 'pill', text: 'Lobby', tone: 'orange' }, { t: 'avatar', text: 'PP' }] },
    { kind: 'boards-row', span: 'table', left: [{ t: 'boards', intro: true, count: 20, current: 5, marks: BOARD_MARKS }], right: [] },
  ],
}
const B1_CHROME = {
  left: [{ t: 'brand', text: '♠ Practice table' }, { t: 'button', text: 'Deal source…', style: 'primary' }, { t: 'button', text: 'Invite friends…' }, { t: 'button', text: 'Description', style: 'muted' }],
  right: [{ t: 'button', text: 'Undo' }, { t: 'button', text: '⚙ Table settings' }, { t: 'avatar', text: 'RW' }],
}
const B2_CHROME = {
  left: [{ t: 'brand', text: '♠ Rick\'s table' }, { t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Copy invite link', style: 'primary' }, { t: 'url', text: 'bridge-classroom.org/t/rick-4QX' }, { t: 'button', text: 'Deal source…' }],
  right: [{ t: 'button', text: 'Pause bots' }, { t: 'button', text: 'Undo' }, { t: 'button', text: 'Next deal', style: 'primary' }, { t: 'button', text: '⚙' }, { t: 'button', text: 'End table', style: 'danger' }],
}
const B3_CHROME = {
  left: [{ t: 'button', text: '‹ Leave table' }, { t: 'title', text: 'Table 1', sub: "Rick's table" }, { t: 'badge', text: 'bots: rules', tone: 'info' }],
  right: [{ t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Undo' }, { t: 'button', text: '⚙ Table settings' }],
}
// A class table: Help! (to the teacher) and the table's chat; Undo off by the teacher.
const B3_CLASS_CHROME = {
  left: [{ t: 'button', text: '‹ Leave table' }, { t: 'title', text: 'Table 1', sub: "Rick's class" }],
  right: [{ t: 'button', text: '✋ Help!', style: 'help', id: 'help' }, { t: 'button', text: '💬 Chat (2)', id: 'chat' }, { t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Claim', id: 'claim' }, { t: 'button', text: '⚙ Table settings' }],
}
const B3_PLAY_CHROME = {
  left: B3_CHROME.left,
  right: [{ t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Claim', id: 'claim' }, { t: 'button', text: 'Undo' }, { t: 'button', text: '⚙ Table settings' }],
}
// One bar: the class, the deal source and board, board controls; the rest is in
// the panel's tabs. This is the console as built (Bridge-Classroom consoleScene.js),
// in Tables with the class video on.
const C1_LEFT = [{ t: 'brand', text: '♠ Rick’s class' }, { t: 'source', text: 'Opening Leads Against NT', sub: 'Board 1 of 24' }, { t: 'button', text: '‹', id: 'prev', title: 'Back every table up one board' }, { t: 'button', text: 'Next board ›', style: 'primary', id: 'next', title: 'Move every table to the next board' }]
const C1_SOURCE = { t: 'button', text: 'Deal source…', id: 'change-source' }
const C1_DESKMODE = { t: 'seg', act: 'deskmode', items: ['Present', 'Screen', 'Tables'], active: 'Tables' }
const c1Density = (active) => ({ t: 'seg', act: 'density', items: ['4-up', 'Summary'], active })
const C1_VIDEO = { t: 'button', id: 'video', text: '🎥 Video on', style: 'primary', title: 'The class video: cameras, microphones, and sharing a window (Zoom)' }
const C1_TAIL = [
  { t: 'button', text: '📱 Pair iPad…', id: 'present', title: 'Present from lesson-stage on your iPad (or a second screen): get a pairing code' },
  { t: 'button', text: '🔗 Class link', id: 'copy-link', title: 'Copy the class link for students' },
  { t: 'button', text: 'End', style: 'danger', id: 'end', title: 'End the class session' },
]
const c1Chrome = (density = '4-up') => ({
  left: [...C1_LEFT, C1_SOURCE],
  right: [C1_DESKMODE, c1Density(density), C1_VIDEO, ...C1_TAIL],
  lines: { wide: 2, standard: 2, tall: 2 }, // two lines; Tall's two double-height rows fit the wrapped groups
})
const C1_TEACHER_CHROME = c1Chrome()
// The same bar with the ideas designed but not built yet, marked `planned`.
const C1_PLANNED_CHROME = {
  left: [...C1_LEFT, { t: 'button', text: '↺ Restart deal', id: 'restart-all', planned: true }, C1_SOURCE],
  right: [C1_DESKMODE, { t: 'tabs', items: ['Watch', 'Answer', 'Play'], active: 'Play', planned: true }, c1Density('4-up'), C1_VIDEO, { t: 'button', text: '🎥 ↗', style: 'icon', id: 'recording', title: 'Open the recording window', planned: true }, { t: 'button', text: 'More ▾', id: 'more', planned: true }, ...C1_TAIL],
  lines: { wide: 2, standard: 2, tall: 2 },
}
// A console table's controls that aren't built yet (Bridge-Classroom shows "not yet").
const C1_UNBUILT = ['bid', 'restart', 'undo', 'take-over', 'release', 'sync-here']
// The panel's tabs as built (Bridge-Classroom consoleScene.js): Lobby, Source, Tables, Bots.
const C1_LOBBY = { id: 'lobby', label: 'Lobby', count: 2, lines: ['Drag a name to a seat, or a student from a table to here.', { text: 'Ned — waiting', lobby: 'ned', name: 'Ned' }, { text: 'Ola — waiting', lobby: 'ola', name: 'Ola' }], buttons: [{ id: 'seat-waiting', label: 'Seat waiting students (2)', style: 'primary' }, { id: 'wait-to-seat', label: '☐ Wait to seat' }] }
// The board script (built): how each board's auction and play run, from the source file.
const C1_SCRIPT = [
  { head: 'Auction', act: 'script-auction', note: 'BBA bids a board with no auction in the file.',
    options: [{ label: 'The students bid it', value: 'bid' }, { label: 'Use the file’s auction: go straight to the play', value: 'file', on: true }, { label: 'The students must bid the file’s auction', value: 'must' }] },
  { head: 'Play', act: 'script-play', note: 'For third-hand lessons: the file’s opening lead is played for the leader, and the student plays third hand.',
    options: [{ label: 'Play it out', value: 'free' }, { label: 'Play the file’s opening lead, then play it out', value: 'lead', on: true }, { label: 'The students must play the file’s cards', value: 'must' }, { label: 'No play: stop at the contract', value: 'none' }] },
  { head: 'The hot seat goes to', act: 'seat-hot', note: 'The hot seat is the hand the lesson is about. The board turns so that hand lands there.',
    options: [{ label: 'Auto: the people at each table, in turn', value: 'auto', on: true }, { label: 'As dealt: don’t turn the boards', value: 'as-dealt' }, { label: 'N and S, in turn', value: 'NS' }, { label: 'E and W, in turn', value: 'EW' }, { label: 'North', value: 'N' }, { label: 'East', value: 'E' }, { label: 'South', value: 'S' }, { label: 'West', value: 'W' }] },
]
const C1_SOURCE_TAB = { id: 'source', label: 'Source', title: 'Opening Leads Against NT', lines: ['Board 1 of 24', '2 tables finished'], buttons: [{ id: 'change-source', label: 'Change…' }], groups: C1_SCRIPT }
const C1_TABLES = { id: 'tables', label: 'Tables', title: '4 tables', act: 'seatpolicy',
  options: [{ label: 'Fill all seats (S,W,N,E)' }, { label: 'One per table (S)' }, { label: 'Two per table (N/S)', on: true }, { label: 'Pairs together (N/S)' }, { label: 'Manual — I seat everyone' }],
  groups: [
    { head: 'Students see', act: 'cards-show', options: [{ label: 'Their own hand (and dummy)', value: 'own', on: true }, { label: 'All four hands', value: 'all' }] },
    { head: 'During the play, students see', act: 'play-see', note: 'Hiding the auction makes them remember it.', options: [{ label: 'The auction', value: 'auction' }, { label: 'The last trick', value: 'trick', on: true }] },
    { head: 'Students may', act: 'students-may', options: [{ label: 'Claim', value: 'claim', on: true }, { label: 'Undo', value: 'undo' }] },
  ],
  buttons: [{ id: 'add-table', label: '+ Add a table' }, { id: 'spawn', label: '🧪 Spawn test students' }] }
// Messages: Help! requests (the oldest first) and the tables' chat.
const C1_MESSAGES = { id: 'messages', label: 'Messages', count: 1, title: 'Messages',
  lines: ['Table 2 · Ana: is 3♣ forcing here?', 'You → everyone: Five minutes left on this board.', 'Table 3 · Ben: thanks!'],
  buttons: [{ id: 'help-done:t1', label: '✋ Table 1, Dee: done', style: 'primary' }, { id: 'chat', label: '💬 Chat…' }] }
const C1_BOTS = { id: 'bots', label: 'Bots', title: 'Bots', act: 'botmode',
  options: [{ label: 'Rulebot (instant)', on: true }, { label: 'CardBot (slower, stronger)' }, { label: 'Random (testing)' }, { label: 'Rulebot, human-paced' }],
  buttons: [{ id: 'pause-bots', label: '⏸ Pause bots' }] }
const C1_PANEL_TABS = [C1_LOBBY, C1_MESSAGES, C1_SOURCE_TAB, C1_TABLES, C1_BOTS]
// Compact (Rick, 2026-12-23): the console as built now. One line of smaller
// controls, choices as chips, and seating as small tables with the seats they fill.
const C1_COMPACT_CHROME = {
  left: [C1_LEFT[0], { ...C1_LEFT[1], pick: true }, ...C1_LEFT.slice(2), C1_SOURCE],
  right: [{ t: 'seg', act: 'deskmode', items: ['Present', 'Screen', 'Tables', 'Featured'], active: 'Tables' }, c1Density('4-up'), C1_VIDEO, ...C1_TAIL],
  lines: { wide: 1, standard: 1, tall: 2 },
}
const seatOpt = (label, value, seats, on) => ({ label, value, seats, on })
const C1_TABLES_COMPACT = { id: 'tables', label: 'Tables', title: '4 tables',
  groups: [
    { head: 'Where students sit', act: 'seatpolicy', options: [
      seatOpt('One per table: North', 'one_per_north', ['N']), seatOpt('One per table: East', 'one_per_east', ['E']),
      seatOpt('One per table: South', 'one_per_south', ['S']), seatOpt('One per table: West', 'one_per_west', ['W']),
      seatOpt('Two per table: North and South', 'pairs_ns', ['N', 'S']), seatOpt('Two per table: East and West', 'pairs_ew', ['E', 'W']),
      seatOpt('Four per table', 'first_free', ['N', 'E', 'S', 'W'], true), { label: 'Manual', value: 'manual' }] },
    { act: 'seatpolicy', note: 'For students who arrive or are seated from the lobby. Reseat everyone to move those already seated.', options: [
      { label: 'Spread over the tables', value: 'first_free', on: true }, { label: 'Fill a table first', value: 'fill_tables' }] },
    { head: 'Feature a table', act: 'feature', options: [{ label: 'Table 1' }, { label: 'Table 2' }, { label: 'Table 3' }, { label: 'Table 4' }] },
    ...C1_TABLES.groups,
  ],
  buttons: [{ id: 'reseat-all', label: '⇄ Reseat everyone' }, ...C1_TABLES.buttons] }
// Planned: the Hand tab (the board's lesson text and double dummy).
// the solver's par for that deal, none vulnerable (POST /dd with vul)
const B1_PAR = { score_ns: 460, contracts: [{ side: 'NS', declarer: 'S', level: 3, strain: 'NT', doubled: false, tricks: 11, result: 2 }] }
const C1_HAND = { id: 'hand', label: 'Hand', planned: true, title: 'Board 1 · 3NT by South', dd: '88aabb9aab2433224332', ddPar: B1_PAR, ddContract: { auction: B1_AUCTION, dealer: 'S' }, narrative: `West leads the ♠K. Count your sure tricks before you play from dummy: two spades once the ace goes, three hearts, three diamonds — eight. The ninth must come from clubs, and the ♣A is the defenders' entry.

Duck the first spade, and the second if West continues. When West leads a third, East has none left to return after winning the ♣A.` }
const C1_PANEL_TABS_PLANNED = [C1_HAND, C1_LOBBY, C1_MESSAGES, C1_SOURCE_TAB, C1_TABLES, C1_BOTS]
const C1_STUDENT_CHROME = {
  left: [{ t: 'brand', text: '♠ Rick’s class' }, { t: 'tabs', items: ['Watch', 'Answer', 'Play'], active: 'Play', planned: true }],
  right: [{ t: 'button', text: 'Help!', style: 'help', id: 'help', planned: true }, { t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Undo' }, { t: 'avatar', text: 'D' }],
}

const LESSON = `West leads the ♠K against your 3NT. Before you play from dummy, count your winners: two in spades once the ace is played, three hearts, three diamonds. That is eight. The ninth has to come from clubs, and to set up clubs you must give up the lead to the ♣A.

That is the danger. If you win the first spade, West will hold up the ♣A until the second round, win it, and run the spades: four spade tricks and the ♣A sink the contract.

So duck the first spade. Duck the second too if West continues. When West leads a third spade, East has none left. Now knock out the ♣A: if East has it, East has no spade to return, and if West has it, West started with only five spades and you have lost just two spades and a club.

This is the hold-up play. Count the tricks you can afford to lose, and use the spare ones to cut the defenders' communications.`

const CLASS = { N: 'Cal', E: 'Dee', S: 'Ana', W: 'Ben' }

// ---- polls: the teacher asks, every student answers (src/core/poll.js)
// What the students see in Present: the teacher's page, with the poll card over it.
const PAGE_1NT = { title: 'Responding to 1NT', lines: ['Partner opens 1NT (15–17).', 'You hold:', '♠ K Q 8 7 5    ♥ 6 3    ♦ A J 4    ♣ 9 6 2'] }
const PAGE_LEAD = { title: 'Opening leads against notrump', lines: ['The auction: 1NT – 3NT.', 'You are on lead holding:', '♠ K Q J 10 4    ♥ 8 6 3    ♦ 7 2    ♣ A 5 4'] }
const PAGE_FSF = { title: 'Fourth suit forcing', lines: ['You    Partner', '1♥       1♠', '2♣       2♦', '', 'Partner has bid the fourth suit.'] }
const POLL_BID = { id: 3, kind: 'bid', question: 'What would you bid?' }
const POLL_CARD = { id: 4, kind: 'card', question: 'What would you lead?', hand: 'KQJT4.863.72.A54' }
const POLL_TEXT = { id: 5, kind: 'text', question: 'Is 2♦ forcing or not?' }
const POLL_PLAN = { id: 6, kind: 'plan', question: 'Plan the play: count your sure winners, then how you will develop the rest.', contract: { level: 3, strain: 'NT' } }
const ROLL = ['Ana', 'Ben', 'Cal', 'Dee', 'Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo']
const said = (pairs) => pairs.flatMap(([value, names]) => names.split(' ').map((name) => ({ name, value })))
const BID_ANSWERS = said([['2H', 'Ana Ben Cal Fay Gus'], ['3S', 'Dee'], ['2S', 'Eve'], ['3NT', 'Hal']])
const TEXT_ANSWERS = said([['Forcing', 'Ana Cal'], ['forcing!', 'Ben'], ['Game forcing', 'Gus'], ['Not forcing', 'Eve Fay'], ['Forcing one round', 'Dee Hal']])
const plan = (S, H, D, C, goal, tech) => ({ goal, counts: { S, H, D, C }, tech })
const PLAN_ANSWERS = [
  ...['Ana', 'Ben', 'Cal', 'Dee', 'Eve'].map((name) => ({ name, value: plan(2, 3, 3, 0, 9, { Promotion: ['C'] }) })),
  { name: 'Fay', value: plan(1, 3, 3, 0, 9, { Promotion: ['C'], Length: ['C'] }) },
  { name: 'Gus', value: plan(2, 3, 2, 1, 9, { Length: ['C'], Finesse: ['S'] }) },
  { name: 'Hal', value: plan(1, 3, 3, 0, 8, { Length: ['C'] }) },
]
// A suit-contract plan asked over the teacher's page (Rick's PDF), and the class's plans
const PAGE_4H = { title: 'Signals Lesson 2: plan the play', lines: ['You are declarer in 4♥. West leads the ♠K.', '♠ A 8 5    ♥ A K Q 8 7 2    ♦ K 5 4    ♣ A Q', 'Dummy: ♠ J 6 4 2    ♥ J 6 3    ♦ A J 6    ♣ 10 7 3'] }
const POLL_PLAN_SUIT = { id: 8, kind: 'plan', question: 'Plan the play', contract: { strain: 'suit' } }
const SUIT_PLAN_ANSWERS = [
  ...['Ana', 'Ben', 'Cal'].map((name) => ({ name, value: { ...plan(1, 0, 1, 1, 3, { Finesse: ['C'] }), trumps: true, notes: '' } })),
  { name: 'Dee', value: { ...plan(2, 0, 1, 1, 3, { Ruffs: ['S'] }), trumps: false, notes: 'Ruff a spade in dummy before drawing trumps' } },
  { name: 'Eve', value: { ...plan(1, 0, 1, 1, 3, { Finesse: ['C'], Pitch: ['S'] }), trumps: true, notes: 'Pitch a spade on the third diamond?' } },
]
// The console's Poll tab: a question to type (or none, for the usual one), the four kinds, and the answers so far.
const pollTab = (poll, answers) => {
  const t = tallyPoll(poll, answers, { expected: ROLL })
  return {
    id: 'poll', label: 'Poll', count: t.answered, title: 'Ask the class',
    ask: { stack: true, placeholder: 'Your question (or leave it blank)', reset: String(poll.id), buttons: [{ id: 'poll-bid', label: 'Bidding box' }, { id: 'poll-card', label: 'A card' }, { id: 'poll-text', label: 'Typed answer' }, { id: 'poll-plan', label: 'Declarer’s plan' }] },
    tally: tallyBlock(poll, t),
    buttons: [{ id: 'poll-show', label: 'Show the class', style: 'primary' }, { id: 'poll-close', label: 'Close the poll' }],
  }
}
// a 4♠ board for the losers sheet (pbn-to-pdf tests/fixtures ABS2-4, board 1): North declares, East leads the ♣K
const SUIT_BOARD = { board: 1, dealer: 'N', vul: 'None', deal: 'N:QT9763.AK.Q3.A82 A.Q963.J752.KQJ6 J842.JT4.AK6.975 K5.8752.T984.T43' }
const BOTS = { N: 'BBA', E: 'BBA', W: 'BBA', S: 'Rick Wilson' }

// Console tables at assorted stages: some bidding, some playing, one finished;
// a few off the source file's auction or play, and a few seats thinking a while.
const PEOPLE = ['Ana', 'Ben', 'Cal', 'Dee', 'Eve', 'Fay', 'Gus', 'Hal', 'Ivy', 'Jo', 'Kim', 'Lou', 'May', 'Ned', 'Ola', 'Pat', 'Quin', 'Ray', 'Sue', 'Tom', 'Uma', 'Vic', 'Wes', 'Xan', 'Yul', 'Zed']
function consoleTables(n) {
  const out = []
  for (let i = 0; i < n; i++) {
    const names = { N: PEOPLE[(2 * i) % 26], S: PEOPLE[(2 * i + 1) % 26], E: i % 3 ? 'BBA' : PEOPLE[(2 * i + 7) % 26], W: i % 3 ? 'BBA' : PEOPLE[(2 * i + 9) % 26] }
    const kind = i % 5
    const t = { name: `Table ${i + 1}`, ...B1, names, sourceAuction: B1_AUCTION, sourcePlayed: MID }
    if (kind === 0) out.push({ ...t, auction: ['1C', '1S', '3C'], waitingSec: i ? 75 : 0, help: i ? null : 'E' })
    else if (kind === 1) out.push({ ...t, auction: B1_AUCTION, played: MID, watched: i === 1 })
    else if (kind === 2) out.push({ ...t, auction: ['1C', '1S', '2C', 'P', '3NT', 'P', 'P', 'P'], played: TRICK1, waitingSec: 145 })
    else if (kind === 3) out.push({ ...t, takenOver: i === 3, auction: B1_AUCTION, played: [...TRICK1, 'SQ', 'S6', 'S4', 'SJ'], waitingSec: 40 })
    else out.push({ ...t, auction: B1_AUCTION, played: MID, stage: 'review', result: i % 10 === 9 ? 'Down 1' : i % 3 ? 'Made exactly' : 'Made +1', help: i === 14 ? 'S' : null })
  }
  return out
}

export const APPS = [
  { key: 'A1', title: 'A1 · Scenario Mastery', note: 'Lessons from PBN, in the lesson frame (board circles, Prev / Next). South at the bottom, as in the printed lessons; hands shown are the ones the lesson names. A reading panel with scrolling lesson text.' },
  { key: 'B1', title: 'B1 · Practice table', note: 'Solo practice against bots. Your seat at the bottom.' },
  { key: 'B3', title: 'B2 / B3 · Shared tables', note: 'A table with friends or a class. Your seat at the bottom; names on every seat.' },
  { key: 'C1', title: 'C1 · Teacher console', note: 'The teacher watching one table, the anonymised recording window, and a student at the class page.' },
]

export const SCENES = [
  // ---------------- A1
  {
    id: 'a1-bidding', app: 'A1', phase: 'Bidding exercise', ...B1,
    auction: ['1C', '1S', '3C', 'P'], viewer: 'S', orientation: 'compass', show: ['S'], stage: 'bidding', showHcp: true, names: { S: 'Professor' },
    chrome: A1_CHROME,
    panel: { mode: 'reading', callout: 'No Jacoby 2NT; plain Blackwood', title: 'What do you bid?', narrative: 'Partner raised your clubs to 3♣, invitational. With 17 points and the spades stopped, what do you bid now?\n\nThink about which game is more likely to make. You have stoppers in every suit, and nine tricks is easier than eleven.', biddingBox: true },
  },
  {
    id: 'a1-cardplay', app: 'A1', phase: 'Cardplay exercise', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['N', 'S'], stage: 'play', showHcp: true, names: { S: 'Professor' },
    chrome: A1_CHROME,
    panel: { mode: 'reading', callout: 'Hold-up play in notrump', title: 'Trick one', narrative: LESSON },
  },
  {
    id: 'a1-review', app: 'A1', phase: 'Review', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['all'], stage: 'review', result: 'Made exactly', showHcp: true, names: { S: 'Professor' },
    chrome: A1_CHROME,
    panel: { mode: 'reading', title: 'Review', narrative: LESSON },
  },
  {
    id: 'a1-projector', app: 'A1', phase: 'Projector (no panel)', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['N', 'S'], stage: 'play', panel: false, chrome: A1_CHROME,
  },

  // ---------------- B1
  {
    id: 'b1-bidding', app: 'B1', phase: 'Bidding', ...B2,
    auction: ['1H', 'X'], viewer: 'S', orientation: 'viewer', show: ['you'], stage: 'bidding', names: BOTS, showHcp: true, chrome: B1_CHROME,
    panel: { narrative: 'Partner opened 1♥ and East doubled. Your call.', biddingBox: true },
  },
  {
    id: 'b1-cardplay', app: 'B1', phase: 'Cardplay', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'S', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: BOTS, playable: true, chrome: B1_CHROME,
    panel: { narrative: 'Trick five. You led the ♣8 and won with dummy\'s ♣K. East to play.' },
  },
  {
    id: 'b1-auction-popup', app: 'B1', phase: 'Cardplay, auction opened from the contract', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'S', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: BOTS, showHcp: true, chrome: B1_CHROME, auctionPopup: true,
    panel: { narrative: 'Click the contract to see the auction again, coloured by side.', auction: false },
  },
  {
    id: 'b1-review', app: 'B1', phase: 'Review', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'S', orientation: 'viewer', stage: 'review', result: 'Made +1', names: BOTS, showHcp: true, chrome: B1_CHROME,
    panel: { narrative: 'All four hands, the auction and the result.' },
  },
  {
    id: 'b1-review-tricks', app: 'B1', phase: 'Review: the hands as dealt with trick numbers, the play trick by trick, double dummy', ...B1,
    auction: B1_AUCTION, played: FULL_PLAY, viewer: 'S', orientation: 'viewer', stage: 'review', names: BOTS, chrome: B1_CHROME,
    panel: { auction: false, dd: '88aabb9aab2433224332', ddPar: B1_PAR },
  },

  // ---------------- B2 / B3
  {
    id: 'b2-host', app: 'B3', phase: 'Host (B2), bidding', ...B2,
    auction: ['1H', 'X', 'XX', '2C'], viewer: 'N', orientation: 'viewer', show: ['you'], stage: 'bidding', names: { N: 'Rick', E: 'Bot', S: 'Ana', W: 'Bot' }, chrome: B2_CHROME,
    panel: { narrative: 'Your turn, Rick. Ana is your partner; bots sit East–West.', biddingBox: true },
  },
  {
    id: 'b3-bidding', app: 'B3', phase: 'Guest (B3), bidding', ...B2,
    auction: ['1H', 'X', 'XX', '2C'], viewer: 'N', orientation: 'viewer', show: ['you'], stage: 'bidding', names: CLASS, chrome: B3_CHROME,
    panel: { narrative: 'Your turn, Cal.', biddingBox: true },
  },
  {
    id: 'b3-defence', app: 'B3', phase: 'Defence, side dummy', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'W', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: CLASS, playable: true, chrome: B3_CHROME,
    panel: { narrative: 'Your ♠K held. Your lead again, Ben.' },
  },

  {
    id: 'b3-explained', app: 'B3', phase: 'Bot calls explained, an undo', ...B2,
    auction: ['1H', 'X', 'XX', '2C'], viewer: 'N', orientation: 'viewer', show: ['you'], stage: 'bidding', names: { N: 'Cal', E: 'Bot', S: 'Ana', W: 'Bot' }, chrome: B3_CHROME,
    notes: [null, { text: 'Takeout double: opening values, short in hearts' }, null, { text: 'Escape to clubs: 4+ clubs, weak', alert: true }],
    panel: { notices: [{ text: 'Ana undid the last call.' }], narrative: 'Your turn, Cal. Point at a bot’s call (or tap it) to see what it means.', biddingBox: true },
  },
  {
    id: 'b3-waiting', app: 'B3', phase: 'Before the first deal: the seats, nobody to act, no dealer', ...B1,
    auction: [], viewer: 'S', orientation: 'viewer', show: [], counts: { N: 0, E: 0, S: 0, W: 0 }, stage: 'waiting', names: { N: 'Cal', E: 'Bot', S: 'Ana', W: 'Bot' }, chrome: B3_CLASS_CHROME,
    panel: { narrative: 'Waiting for the first deal…' },
  },
  {
    id: 'b3-claim', app: 'B3', phase: 'Claiming the rest', ...B1,
    auction: B1_AUCTION, played: MID.slice(0, 16), viewer: 'S', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: { N: 'Cal', E: 'Bot', S: 'Ana', W: 'Bot' }, playable: true, chrome: B3_PLAY_CHROME,
    thinking: null,
    panel: { claim: { max: 9, chosen: 7 } },
  },
  {
    id: 'b3-class', app: 'B3', phase: 'Class table: Help!, chat; the auction and last trick hidden', ...B1,
    auction: B1_AUCTION, played: MID.slice(0, 16), viewer: 'S', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: { N: 'Cal', E: 'Bot', S: 'Ana', W: 'Bot' }, playable: true, chrome: B3_CLASS_CHROME,
    hideAuction: true, lastTrick: false,
    panel: { notices: [{ text: 'Your teacher has hidden the auction and the last trick.' }], narrative: 'Your turn to play, Ana.' },
  },
  {
    id: 'b3-review', app: 'B3', phase: 'Review: result, double dummy, your calls against BBA', ...B1,
    auction: B1_AUCTION, played: MID.slice(0, 16), viewer: 'S', orientation: 'viewer', stage: 'review', result: 'Made +1', names: { N: 'Cal', E: 'Bot', S: 'Ana', W: 'Bot' }, chrome: B3_CHROME,
    notes: [null, { text: 'Overcall: 5+ spades, 8–16 HCP' }, null, { text: 'Pass' }], diverged: { 4: '5C' },
    panel: { notices: [{ text: 'Ana claimed the rest: 10 tricks.', tone: 'ok' }], dd: '88aabb9aab2433224332', ddPar: B1_PAR },
  },

  // ---------------- C1
  {
    id: 'c1-console', app: 'C1', phase: 'Console: 4-up', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(4),
    panel: { tabs: C1_PANEL_TABS },
  },
  {
    id: 'c1-console-planned', app: 'C1', phase: 'Console with the planned ideas (dashed purple = not built yet)', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_PLANNED_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(4),
    panel: { tabs: C1_PANEL_TABS_PLANNED, tab: 'source' },
  },
  {
    id: 'c1-console-8', app: 'C1', phase: 'Console: 8 tables, 4-up (scrolls in fours)', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(8), panel: { tabs: C1_PANEL_TABS },
  },
  {
    id: 'c1-console-compact', app: 'C1', phase: 'Console, compact: one-line bar, chips, seating as small tables', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up', compact: true, boardPick: { current: 1, total: 24 },
    chrome: C1_COMPACT_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(4).map((t, i) => ({ ...t, bots: i === 1 ? 'stop' : 'run', botsLocal: i === 1, menu: [{ id: `remove-table:${i}`, label: 'Remove this table' }] })),
    panel: { tabs: [C1_LOBBY, C1_MESSAGES, C1_SOURCE_TAB, C1_TABLES_COMPACT, C1_BOTS], tab: 'tables' },
  },
  {
    id: 'c1-console-no-deal', app: 'C1', phase: 'Console before a deal source is loaded: empty tables, nobody to act', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up', compact: true,
    chrome: C1_COMPACT_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(2).map((t) => ({ ...t, noDeal: true, deal: null, auction: [], played: [], stage: undefined, result: undefined, bots: 'stop' })),
    panel: { tabs: [C1_LOBBY, C1_MESSAGES, C1_SOURCE_TAB, C1_TABLES_COMPACT, C1_BOTS], tab: 'source' },
  },
  {
    id: 'c1-console-18', app: 'C1', phase: 'Console: 18 tables, summary', kind: 'console', seating: true, board: 1, orientation: 'compass', density: 'summary',
    chrome: c1Chrome('Summary'), plannedIds: C1_UNBUILT,
    tables: consoleTables(18), panel: { tabs: C1_PANEL_TABS },
  },
  {
    id: 'c1-watch', app: 'C1', phase: 'Teacher watching a table', ...B1,
    auction: B1_AUCTION, played: MID, viewer: null, orientation: 'compass', show: ['all'], stage: 'play', names: CLASS, chrome: C1_TEACHER_CHROME,
    panel: { title: 'Table 1 · Board 1', narrative: 'Ana is declaring 3NT. Four tables in session.' },
  },
  {
    id: 'c1-record', app: 'C1', phase: 'Recording window (aliases)', planned: true, ...B1,
    auction: B1_AUCTION, played: MID, viewer: null, orientation: 'compass', show: ['all'], stage: 'play', names: CLASS, aliases: true, panel: false,
  },
  // ---------------- C1 polls (Present: the poll card over the teacher's page)
  {
    id: 'c1-poll-bid', app: 'C1', phase: 'Poll, student: What would you bid? (over the teacher’s page)', kind: 'poll', orientation: 'compass',
    backdrop: PAGE_1NT, poll: POLL_BID,
  },
  {
    id: 'c1-poll-card', app: 'C1', phase: 'Poll, student: What would you lead? (from the hand on the page)', kind: 'poll', orientation: 'compass',
    backdrop: PAGE_LEAD, poll: POLL_CARD,
  },
  {
    id: 'c1-poll-text', app: 'C1', phase: 'Poll, student: a typed answer', kind: 'poll', orientation: 'compass',
    backdrop: PAGE_FSF, poll: POLL_TEXT,
  },
  {
    id: 'c1-poll-plan-page', app: 'C1', phase: 'Poll, student: a plan for the hand on the teacher’s page (a suit contract: draw trumps first?)', kind: 'poll', orientation: 'compass',
    backdrop: PAGE_4H, poll: { ...POLL_PLAN_SUIT, draft: { ...plan(1, 0, null, null, 3, { Finesse: ['C'] }), trumps: true, notes: '' } },
  },
  {
    id: 'c1-poll-shown', app: 'C1', phase: 'Poll, student: answered, and the teacher has shown the class’s answers', kind: 'poll', orientation: 'compass',
    backdrop: PAGE_1NT, poll: { ...POLL_BID, answer: '2H', results: tallyPoll(POLL_BID, BID_ANSWERS, { names: false }) },
  },
  {
    id: 'c1-poll-plan', app: 'C1', phase: 'Poll, student: declarer’s plan in notrump (winners), half filled in', ...B1,
    auction: B1_AUCTION, played: ['SK'], viewer: 'S', orientation: 'viewer', oneSeat: true, show: ['you', 'dummy'], stage: 'play', names: CLASS,
    panel: { mode: 'reading', poll: { ...POLL_PLAN, draft: plan(2, 3, null, null, 9, { Promotion: ['C'] }) } },
  },
  {
    id: 'c1-poll-plan-suit', app: 'C1', phase: 'Poll, student: declarer’s plan in a suit contract (losers)', ...SUIT_BOARD,
    auction: ['1S', 'P', '3S', 'P', '4S', 'P', 'P', 'P'], played: ['CK'], viewer: 'N', orientation: 'viewer', oneSeat: true, show: ['you', 'dummy'], stage: 'play', names: { N: 'Ana', E: 'Bot', S: 'Cal', W: 'Bot' },
    panel: { mode: 'reading', poll: { id: 7, kind: 'plan', question: 'Plan the play: count your losers, then how you will get rid of the extra ones.', contract: { level: 4, strain: 'S' } } },
  },
  {
    id: 'c1-console-poll', app: 'C1', phase: 'Console, Poll tab: the class’s bids', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(4),
    panel: { tabs: [pollTab(POLL_BID, BID_ANSWERS), ...C1_PANEL_TABS], tab: 'poll' },
  },
  {
    id: 'c1-console-poll-text', app: 'C1', phase: 'Console, Poll tab: typed answers, grouped', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(4),
    panel: { tabs: [pollTab(POLL_TEXT, TEXT_ANSWERS), ...C1_PANEL_TABS], tab: 'poll' },
  },
  {
    id: 'c1-console-poll-plan', app: 'C1', phase: 'Console, Poll tab: declarer’s plans', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(4),
    panel: { tabs: [pollTab(POLL_PLAN, PLAN_ANSWERS), ...C1_PANEL_TABS], tab: 'poll' },
  },
  {
    id: 'c1-console-poll-plan-suit', app: 'C1', phase: 'Console, Poll tab: plans for a suit contract, with draw trumps and notes', kind: 'console', seating: true, board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(4),
    panel: { tabs: [pollTab(POLL_PLAN_SUIT, SUIT_PLAN_ANSWERS), ...C1_PANEL_TABS], tab: 'poll' },
  },
  {
    id: 'c1-student', app: 'C1', phase: 'Student, Play mode', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'E', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: CLASS, playable: true, chrome: C1_STUDENT_CHROME,
    panel: { narrative: 'Dee, it is your turn to follow.' },
  },
]

/** The second viewer seat the gallery shows for a viewer-oriented scene. */
export function altViewer(scene) {
  // `oneSeat`: the scene is about one seat (the declarer's plan), so no second view
  if (scene.orientation !== 'viewer' || !scene.viewer || scene.oneSeat) return null
  return scene.viewer === 'N' || scene.viewer === 'S' ? 'W' : 'S'
}
