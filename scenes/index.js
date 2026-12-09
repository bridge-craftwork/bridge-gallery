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

const CLASS = { N: 'Cal', E: 'Dee', S: 'Ana', W: 'Ben' }
const BOTS = { N: 'Bot', E: 'Bot', W: 'Bot' }

export const APPS = [
  { key: 'A1', title: 'A1 · Scenario Mastery', note: 'Lessons from PBN. South at the bottom, as in the printed lessons; hands shown are the ones the lesson names.' },
  { key: 'B1', title: 'B1 · Practice table', note: 'Solo practice against bots. Your seat at the bottom.' },
  { key: 'B3', title: 'B2 / B3 · Shared tables', note: 'A table with friends or a class. Your seat at the bottom; names on every seat.' },
  { key: 'C1', title: 'C1 · Teacher console', note: 'The teacher watching one table, the anonymised recording window, and a student at the class page.' },
]

export const SCENES = [
  // ---------------- A1
  {
    id: 'a1-bidding', app: 'A1', phase: 'Bidding exercise', ...B1,
    auction: ['1C', '1S', '3C', 'P'], viewer: 'S', orientation: 'compass', show: ['S'], stage: 'bidding',
    panel: { title: 'What do you bid?', narrative: 'Partner raised your clubs to 3♣, invitational. With 17 points and the spades stopped, what do you bid now?', biddingBox: true },
  },
  {
    id: 'a1-cardplay', app: 'A1', phase: 'Cardplay exercise', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['N', 'S'], stage: 'play',
    panel: { title: 'Trick one', narrative: 'West led the ♠K and you ducked. How many spade stoppers do you have now, and when do you take the ace?' },
  },
  {
    id: 'a1-review', app: 'A1', phase: 'Review', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['all'], stage: 'review', result: 'Made exactly',
    panel: { title: 'Review', narrative: 'Duck the first spade, win the second, and knock out the ♣A. West has no entry left to cash the spades.' },
  },
  {
    id: 'a1-projector', app: 'A1', phase: 'Projector (no panel)', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'S', orientation: 'compass', show: ['N', 'S'], stage: 'play', panel: false,
  },

  // ---------------- B1
  {
    id: 'b1-bidding', app: 'B1', phase: 'Bidding', ...B2,
    auction: ['1H', 'X'], viewer: 'S', orientation: 'viewer', show: ['you'], stage: 'bidding', names: BOTS,
    panel: { narrative: 'Partner opened 1♥ and East doubled. Your call.', biddingBox: true },
  },
  {
    id: 'b1-cardplay', app: 'B1', phase: 'Cardplay', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'S', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: BOTS, playable: true,
    panel: { narrative: 'Trick five. You led the ♣8 and won with dummy\'s ♣K. East to play.' },
  },
  {
    id: 'b1-review', app: 'B1', phase: 'Review', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'S', orientation: 'viewer', stage: 'review', result: 'Made +1', names: BOTS,
    panel: { narrative: 'All four hands, the auction and the result.' },
  },

  // ---------------- B2 / B3
  {
    id: 'b3-bidding', app: 'B3', phase: 'Bidding', ...B2,
    auction: ['1H', 'X', 'XX', '2C'], viewer: 'N', orientation: 'viewer', show: ['you'], stage: 'bidding', names: CLASS,
    panel: { narrative: 'Your turn, Cal.', biddingBox: true },
  },
  {
    id: 'b3-defence', app: 'B3', phase: 'Defence, side dummy', ...B1,
    auction: B1_AUCTION, played: TRICK1, viewer: 'W', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: CLASS, playable: true,
    panel: { narrative: 'Your ♠K held. Your lead again, Ben.' },
  },

  // ---------------- C1
  {
    id: 'c1-watch', app: 'C1', phase: 'Teacher watching a table', ...B1,
    auction: B1_AUCTION, played: MID, viewer: null, orientation: 'compass', show: ['all'], stage: 'play', names: CLASS,
    panel: { title: 'Table 1 · Board 1', narrative: 'Ana is declaring 3NT. Four tables in session.' },
  },
  {
    id: 'c1-record', app: 'C1', phase: 'Recording window (aliases)', ...B1,
    auction: B1_AUCTION, played: MID, viewer: null, orientation: 'compass', show: ['all'], stage: 'play', names: CLASS, aliases: true, panel: false,
  },
  {
    id: 'c1-student', app: 'C1', phase: 'Student, Play mode', ...B1,
    auction: B1_AUCTION, played: MID, viewer: 'E', orientation: 'viewer', show: ['you', 'dummy'], stage: 'play', names: CLASS, playable: true,
    panel: { narrative: 'Dee, it is your turn to follow.' },
  },
]

/** The second viewer seat the gallery shows for a viewer-oriented scene. */
export function altViewer(scene) {
  if (scene.orientation !== 'viewer' || !scene.viewer) return null
  return scene.viewer === 'N' || scene.viewer === 'S' ? 'W' : 'S'
}
