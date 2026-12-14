// Gallery scenes: one per app and phase. Data only — every renderer and every
// layout draws from these. `orientation: 'viewer'` scenes are also shown from
// a second seat in the gallery (an East–West seat if the viewer is North–South,
// and the reverse).

// Board 1: 3NT by South after West's spade overcall (from the A1 cardplay scene).
const B1 = {
  board: 1, dealer: 'S', vul: 'None',
  deal: 'N:63.AJ3.K52.KQJ62 742.8762.9763.54 AJ5.KQ4.AQJ.T987 KQT98.T95.T84.A3',
}
const B1_AUCTION = ['1C', '1S', '3C', 'P', '3NT', 'P', 'P', 'P']
const TRICK1 = ['SK', 'S3', 'S7', 'S5']
const MID = [...TRICK1, 'SQ', 'S6', 'S4', 'SA', 'C7', 'CA', 'C2', 'C4', 'ST', 'H3', 'S2', 'SJ', 'C8', 'C3', 'CK']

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
const C1_LOBBY = { id: 'lobby', label: 'Lobby', count: 2, lines: ['Ned — waiting', 'Ola — waiting'], buttons: [{ id: 'seat-waiting', label: 'Seat waiting students (2)', style: 'primary' }, { id: 'wait-to-seat', label: '☐ Wait to seat' }] }
// The board script (built): how each board's auction and play run, from the source file.
const C1_SCRIPT = [
  { head: 'Auction', act: 'script-auction', note: 'BBA bids a board with no auction in the file.',
    options: [{ label: 'The students bid it', value: 'bid' }, { label: 'Use the file’s auction: go straight to the play', value: 'file', on: true }, { label: 'The students must bid the file’s auction', value: 'must' }] },
  { head: 'Play', act: 'script-play', note: 'For third-hand lessons: the file’s opening lead is played for the leader, and the student plays third hand.',
    options: [{ label: 'Play it out', value: 'free' }, { label: 'Play the file’s opening lead, then play it out', value: 'lead', on: true }, { label: 'The students must play the file’s cards', value: 'must' }, { label: 'No play: stop at the contract', value: 'none' }] },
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
// Planned: the Hand tab (the board's lesson text and double dummy) and Rotation.
const C1_HAND = { id: 'hand', label: 'Hand', planned: true, title: 'Board 1 · 3NT by South', dd: '88aabb9aab2433224332', ddContract: { auction: B1_AUCTION, dealer: 'S' }, narrative: `West leads the ♠K. Count your sure tricks before you play from dummy: two spades once the ace goes, three hearts, three diamonds — eight. The ninth must come from clubs, and the ♣A is the defenders' entry.

Duck the first spade, and the second if West continues. When West leads a third, East has none left to return after winning the ♣A.` }
const C1_ROTATION = { id: 'rotation', label: 'Rotation', planned: true, act: 'rotation', options: [{ label: 'Declarer between the humans', on: true }, { label: 'Dealer' }, { label: 'Opening leader' }, { label: 'Third hand' }, { label: 'No rotation' }] }
const C1_PANEL_TABS_PLANNED = [C1_HAND, C1_LOBBY, C1_MESSAGES, C1_SOURCE_TAB, C1_TABLES, C1_BOTS, C1_ROTATION]
const C1_STUDENT_CHROME = {
  left: [{ t: 'brand', text: '♠ Rick’s class' }, { t: 'tabs', items: ['Watch', 'Answer', 'Play'], active: 'Play', planned: true }],
  right: [{ t: 'button', text: 'Help!', style: 'help', id: 'help', planned: true }, { t: 'badge', text: 'CONNECTED', tone: 'ok' }, { t: 'button', text: 'Undo' }, { t: 'avatar', text: 'D' }],
}

const LESSON = `West leads the ♠K against your 3NT. Before you play from dummy, count your winners: two in spades once the ace is played, three hearts, three diamonds. That is eight. The ninth has to come from clubs, and to set up clubs you must give up the lead to the ♣A.

That is the danger. If you win the first spade, West will hold up the ♣A until the second round, win it, and run the spades: four spade tricks and the ♣A sink the contract.

So duck the first spade. Duck the second too if West continues. When West leads a third spade, East has none left. Now knock out the ♣A: if East has it, East has no spade to return, and if West has it, West started with only five spades and you have lost just two spades and a club.

This is the hold-up play. Count the tricks you can afford to lose, and use the spare ones to cut the defenders' communications.`

const CLASS = { N: 'Cal', E: 'Dee', S: 'Ana', W: 'Ben' }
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
    panel: { notices: [{ text: 'Ana claimed the rest: 10 tricks.', tone: 'ok' }], dd: '88aabb9aab2433224332' },
  },

  // ---------------- C1
  {
    id: 'c1-console', app: 'C1', phase: 'Console: 4-up', kind: 'console', board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(4),
    panel: { tabs: C1_PANEL_TABS },
  },
  {
    id: 'c1-console-planned', app: 'C1', phase: 'Console with the planned ideas (dashed purple = not built yet)', kind: 'console', board: 1, orientation: 'compass', density: '4up',
    chrome: C1_PLANNED_CHROME, plannedIds: C1_UNBUILT,
    tables: consoleTables(4),
    panel: { tabs: C1_PANEL_TABS_PLANNED, tab: 'source' },
  },
  {
    id: 'c1-console-8', app: 'C1', phase: 'Console: 8 tables, 4-up (scrolls in fours)', kind: 'console', board: 1, orientation: 'compass', density: '4up',
    chrome: C1_TEACHER_CHROME, plannedIds: C1_UNBUILT, tables: consoleTables(8), panel: { tabs: C1_PANEL_TABS },
  },
  {
    id: 'c1-console-18', app: 'C1', phase: 'Console: 18 tables, summary', kind: 'console', board: 1, orientation: 'compass', density: 'summary',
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
  {
    id: 'c1-student', app: 'C1', phase: 'Student, Play mode', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'E', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: CLASS, playable: true, chrome: C1_STUDENT_CHROME,
    panel: { narrative: 'Dee, it is your turn to follow.' },
  },
]

/** The second viewer seat the gallery shows for a viewer-oriented scene. */
export function altViewer(scene) {
  if (scene.orientation !== 'viewer' || !scene.viewer) return null
  return scene.viewer === 'N' || scene.viewer === 'S' ? 'W' : 'S'
}
