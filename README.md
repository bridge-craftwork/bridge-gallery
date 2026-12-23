# bridge-gallery

Bridge table components in **two parallel implementations** — Vue 3 and plain
JavaScript — over **one shared core**, with a gallery of every app's scenes at
each supported layout.

**Live gallery: https://bridge-craftwork.github.io/bridge-gallery/** (rebuilt on every merge to `main`).

Package name: `@bridge-craftwork/bridge-components`. Consumed by git tag, the
way Bridge-Classroom takes convention-card:

```json
"@bridge-craftwork/bridge-components": "github:bridge-craftwork/bridge-gallery#v0.1.0"
```

```js
import { BridgeScene } from '@bridge-craftwork/bridge-components/vue'   // Vue apps
import { renderScene } from '@bridge-craftwork/bridge-components/js'    // anything else
import '@bridge-craftwork/bridge-components/css'
```

Repos without a build step copy `dist/bridge-components.js` and
`dist/bridge-components.css` (one dependency-free ES module and its CSS) and
record the tag they copied from.

## Decisions (2026-12-09)

**Three fixed layouts, plus a phone fallback.** Each is a logical canvas drawn
once and scaled to fit the window. Nothing reflows, so a scene has exactly one
rendering per layout and the gallery draws instantly.

| Layout | Canvas | For |
|---|---|---|
| `wide` | 1600 × 900 (16:9) | desktop, laptop full screen, projector, Zoom recording |
| `standard` | 1500 × 1000 (3:2) | iPad landscape, smaller laptops |
| `tall` | 900 × 1200 (3:4) | iPad portrait, laptop half-screen beside Zoom |

Each layout comes in three **panel modes**, chosen per scene:

| Mode | Wide / Standard | Tall | For |
|---|---|---|---|
| `compact` | 420 / 400 px panel on the right | 320 px at the bottom | B and C tables: a line or two of text, bidding box, auction |
| `reading` | 600 / 560 px on the right | 480 px at the bottom | A1: long lesson text that scrolls on its own |
| `none` | — | — | the projector and recording views: the whole canvas is table |

A scene can also carry **app chrome** — the bar above the table: A1's lesson
frame (back to lessons, lesson title, the board circles, Prev / Next), B1's
toolbar (deal source, invite friends, table settings), the B2 host's invite
link and table controls, the C1 Watch · Answer · Play switch. The bar takes a
fixed height (64 / 68 / 112 px; Tall allows two rows) and the table and panel
sit below it. Phones get a fallback, not a designed layout (not built yet).

**Planned controls.** A chrome piece with `planned: true`, and a console tile
control whose id is in the scene's `plannedIds` (`bid`, `claim`, `restart`,
`undo`, `help`, and the tile menu's `take-over` / `release` / `sync-here`), is
drawn with a dashed purple outline: designed, not built yet. The gallery's C1
scenes use it to tell the console as built from the ideas still to come.

**Two orientations.** `viewer`: your own seat at the bottom, partner opposite
(students: B1–B3, the C1 student page). `compass`: South at the bottom
whatever the viewer's seat (teacher views, the recording window, A1's
projector, matching the printed lessons). The gallery shows every
viewer-oriented scene from two seats, one North–South and one East–West.

**Size first.** Small cards and small calls are the users' first complaint
(mostly senior players), so everything is drawn as large as the space allows:
bidding-box cards match the playing cards, East–West hands are rows of
near-full-size cards that overlap row on row (IntoBridge's side dummy), the
bidding box is a fixed IntoBridge-like size rather than stretched to the panel,
and nameplates show the name (or BOT), the seat's relation to you, its role,
optional HCP and the dealer.

**Table conventions.** Hands are rows of cards; East–West hands, when shown,
are short rows per suit. Suits alternate colour, trumps on the left. Calls
stack in front of the player who made them, as bidding-box cards: right to
left, newest on top, the call printed at the right edge (PASS vertical, level
over strain, X red, XX blue), the dealer's first call ringed gold, the latest
outlined. Board marker with a bar per side (red = vulnerable) and D on the
dealer's side. L-shaped trick counter: your side upright, overlapping theirs,
each arm showing its target ("of 9" to make 3NT, "of 5" to set it) and turning
green when reached; the contract chip under it.

## How it fits together

```
src/core/    plain data and logic — cards, seats, auction, play, layouts, and
             buildPlan(scene, {layout, orientation, viewer}) → positioned items
src/css/     bridge.css — colours, borders, type; no geometry
src/vue/     Vue renderer: BridgeScene + one component per item type
src/js/      plain-JS renderer: renderScene / renderPlan + one function per item type
scenes/      gallery scenes, one per app and phase; components.js = the Components view's examples
gallery/     the gallery app (npm run dev) and the parity page
```

**All geometry lives in the plan.** Both renderers only turn plan items into
elements with the shared classes, so they cannot disagree about where anything
goes. `npm run parity` draws every scene × layout × viewer with both renderers
at scale 1 and fails on any pixel difference; CI runs it on every push.

## Gallery

The live gallery is at https://bridge-craftwork.github.io/bridge-gallery/. Locally, `npm run dev` serves the same thing.

**Components** (`#components`) shows each component on its own, in its states:
the bidding box, hands, auction grid, double dummy with par, polls and so on.
The examples in `scenes/components.js` are cut out of the scenes' own plans, so
they use the same sizes and data. `npm run parity` checks them too, and a test
fails if a new kind of piece has no example.

Under **Scenes**, every cell has an **open ↗** link to `view.html`, which shows that one scene
full-window, scaled to fit, without the gallery around it. C1 includes the
console view with several tables at once (each table a small full table with
East–West as text hands), and B1 includes the auction popped up from the
contract during play. The live auction is drawn in a framed box; the auction
grid colours your side and theirs and names each seat.

## Interaction

Clicks become events, the same in both implementations (`src/core/events.js`):
`card`, `call`, `action` (chrome buttons), `board` (board circles), `mode`
(Watch / Answer / Play), `watch` (a console table), `seat` (a nameplate). The
table handles a few things itself: choosing a bidding-box level, opening the
auction from the contract chip, the last trick and lighting up a trick in the
review (both below). Only legal cards are playable on your turn
(follow suit), with the rest dimmed; declarer also plays dummy's cards. X and
XX are offered only when they're legal.

**Last trick** (class feedback, 2026-12-22). Once a trick is finished, the
L-shaped trick counter is a button with a gold **Last trick** tag in its empty
corner. A tap (no hover needed, so it works on an iPad) shows the last finished
trick in the centre — its leader ringed gold, its winner ringed green — with a
"Trick 4: You won · Tap to go back" label; tapping the counter or the label goes
back, and so does the next card played. The table handles it itself (event
`{ type: 'lasttrick', value }`, `value` = cards played when it was asked for; the
view is on while `ui.lastTrick` equals the cards played), so the host needs no
code. A scene with `lastTrick: false` (the teacher hides the last trick) has no button.

**The review** (stage `review`, with `played`) shows the hands **as dealt**, every
played card tagged with its trick number (gold = won it, ringed = led it), and the
panel adds **The play, trick by trick** (block `tricklist`): one row per trick, the
four cards from the leader on, the winner in green, the tricks each side has so
far, in a scrolling list beside the double dummy. Tapping a row or a card lights
that trick up in the hands and the list (the `trick` event, handled inside).
`reviewDealt: false` keeps the old review (only the cards left, no list);
`panel.tricks: false` drops just the list.

On a console scene with `seating: true`, people can be dragged (mouse, touch or
pen; `src/core/drag.js`): a nameplate to another seat or to the side panel (the
lobby), or a waiting person (a panel line `{ text, lobby: sub, name }`) to a
seat. A drop anywhere on a tile goes to the nearest seat. The host gets
`{ type: 'seatmove', from, to }` and decides what it means.

```js
// plain JS
const t = createTable(el, scene, { layout: 'wide', viewer: 'S', width: 1200, on: (ev) => {
  if (ev.type === 'card') t.update(playCard(scene, ev.card))
} })
```
```vue
<!-- Vue -->
<BridgeScene :scene="scene" layout="wide" viewer="S" interactive @card="onCard" @call="onCall" />
```

The host owns the game: the components report what was clicked and draw the
scene they are given. In the gallery, **play ↗** opens a scene with a
placeholder driver (`gallery/driver.js`) so you can click through an auction
and the play; other seats pass and play their lowest legal card.

## Polls

The teacher asks the class a question and every student answers
(`src/core/poll.js`, 2026-12-14). Four kinds: **bid** (a bidding box; every
call open unless the poll carries an auction), **card** (the hand on the
teacher's page, or all 52), **text** (a typed line, grouped however it was
written: "Forcing", "forcing!") and **plan**, the declarer's-plan sheet from
pbn-to-pdf: the goal, a count per suit (sure winners in notrump, fast and slow
losers in a suit contract) and the techniques by suit (Promotion / Length /
Finesse / End Play, or Ruffs / Finesse / Pitch / Length).

- A student's poll is panel blocks (`pollBlocks`). In Present it floats over the
  teacher's page as a card: a `kind: 'poll'` scene draws just the card, sized to
  its contents, for the app to place. The declarer's plan can also sit beside its
  deal (a table scene with `panel.poll`), but students need to keep seeing the
  hand the teacher is presenting, so in class it should be a card too.
- **The declarer's plan card** (redesigned after the 2026-12-22 class, where nobody
  finished it in five minutes): numbered steps, every control live at once —
  ① the goal on a − / + stepper, starting at what the contract needs (3NT: at least
  9 winners; 4♠: at most 3 losers); ② a − / + stepper per suit, and the total;
  ③ a grid of suit buttons per technique; ④ Draw trumps first? (suit contracts);
  then the notes line and one **Send my plan**. Two shapes: `card` (460 wide, for
  the right of a landscape window) and `strip` (860 wide, two columns, along the
  bottom of a portrait window). Pass `{ shape }` to `buildPlan` (or set
  `scene.shape`); the plan's `meta` gives `{ shape, dock: 'right' | 'bottom' }`.
  Scale it to at most about 40% of the window's width (card) or height (strip).
- `pollReduce(poll, event)` turns the student's clicks into the answer to send.
  The answer's shape is unchanged; the goal shown is sent even if left alone.
- The teacher's side is the console's Poll tab: a line for the question
  (blank for the usual one) with a button per kind, then `tallyBlock(tallyPoll(...))`:
  a bar per answer with who gave it, and who hasn't answered. Show the class sends
  the tally without names; only the latest poll is kept.

## The C1 console

The teacher's view of every table differs from a player's (Rick, 2026-12-09):

- **Auction as a grid** (teachers read grids), with calls that differ from the
  source file outlined and the source call shown struck through beneath.
- **All 52 cards stay on view** through the play: played cards are dimmed and
  tagged with their trick number — gold if it won the trick, ringed if it led,
  orange if it differs from the source file's play.
- **Two layouts, as Shark has**, switchable in the toolbar: **4-up** (four
  tables fill the desk with North–South as card rows; more tables scroll on in
  fours) and **Summary** (small tiles, North–South one line of text each,
  East–West four short lines, a narrow auction grid — 16 tables visible on a
  16:9 screen, more scroll). Summary is the default above four tables.
- **East–West as text** in fixed ♠ ♥ ♦ ♣ order: the suits are already on
  separate lines, so colours don't alternate.
- **Thinking time:** after 30 seconds a tile shows who is to act and for how
  long; amber after a minute, red after two.
- **The teacher can act for a table:** the seat to act's legal cards are
  clickable in the tile, **Bid…** opens a bidding box sized to the tile, and
  **Claim** (during play) claims for that table. Events carry `table`.
- **One bar at the top:** the class, the deal source and board ("Opening Leads
  Against NT · Board 1 of 24"), Next board, Restart deal, the 4-up / Summary
  switch, Watch · Answer · Play, the recording window (🎥 ↗), More, End.
  Everything else sits in the panel's tabs — **Hand** (the PBN narrative for
  this board), **Lobby**, **Source** (with the board script and the
  hot seat) — or in a table's ⋯ menu.
- **Each table:** Bid… / Claim, ↺ restart this deal, ↶ undo, and ⋯ for Watch
  full size, **Take over this table** and then **Sync all tables to here** (a
  one-time action; no separate teacher's table), Restart. Tricks are a small L
  in the tile, not text in the header; no board number (every table plays the
  same board, each at its own pace).
- **Status grid** at the top of the panel: one box per table — `A-E` (East to
  bid), `T4-S` (South to play to trick 4), `=`, `+1`, `-2` when done — coloured
  by stage, striped red if someone has been thinking over a minute, ringed
  orange for Help. Clicking a box scrolls to that table and rings it.
- **Tricks:** click any played card to highlight that whole trick round the
  table; cards in the trick being played are tinted blue in the hands.
- **Help!** on the student's page lights the table up for the teacher (an
  orange pill and outline) so the teacher can click the call or card, or talk
  to them on Zoom. (No bot start / pause.)

## Commands

```sh
npm run dev            # the gallery at http://localhost:5173
npm test               # core unit tests, including "every item inside the canvas"
npm run parity         # Vue and plain JS draw identical pixels
npm run interact       # the same clicks give the same events and pixels in both
npm run build:vendor   # dist/bridge-components.{js,css}
npm run build:gallery  # static gallery in dist-gallery/ (CI publishes it to Pages)
```

## Adding a scene

Add an object to `scenes/index.js`: the deal (PBN), dealer, vulnerability,
auction, cards played, who's viewing, which hands are shown (`'you'`,
`'partner'`, `'dummy'`, `'declarer'`, `'all'` or seats), the stage
(`bidding` / `play` / `review`) and panel content. It appears in the gallery at
every layout and in the parity check automatically.

## Adding a component

1. Put its geometry in `buildPlan` (a new item type with x, y, w, h and font).
2. Style it in `bridge.css` (no sizes).
3. Render it in **both** `src/vue/` and `src/js/` with the same markup.
4. `npm run parity` must pass.
