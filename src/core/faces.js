// Small shared shapes: a call as a bidding-box face, a contract as chip text.
import { SYMBOL, isRed } from './cards.js'
import { seatedCalls } from './auction.js'
import { SEATS, sideOf } from './seats.js'

export function callFace(c) {
  if (c.kind === 'pass') return { kind: 'pass', lines: ['PASS'], vertical: true }
  if (c.kind === 'double') return { kind: 'double', lines: ['X'] }
  if (c.kind === 'redouble') return { kind: 'redouble', lines: ['X', 'X'] }
  return { kind: 'bid', lines: [String(c.level), SYMBOL[c.strain]], red: isRed(c.strain), nt: c.strain === 'NT' }
}

export function chipText(contract) {
  return { level: String(contract.level), strain: SYMBOL[contract.strain], red: isRed(contract.strain), nt: contract.strain === 'NT', declarer: contract.declarer, doubled: ['', 'X', 'XX'][contract.doubled] }
}

/** The bidding box: legal levels and strains, and whether X / XX are allowed. */
export function biddingBoxState(auction, dealer, chosen) {
  const calls = seatedCalls(auction, dealer)
  const lastBid = [...calls].reverse().find((c) => c.kind === 'bid')
  const minLevel = lastBid ? lastBid.level + (lastBid.strain === 'NT' ? 1 : 0) : 1
  const level = chosen && chosen >= minLevel ? chosen : Math.min(7, minLevel)
  const order = ['C', 'D', 'H', 'S', 'NT']
  const strains = order.map((s) => ({
    s, call: `${level}${s}`, symbol: SYMBOL[s], red: isRed(s), nt: s === 'NT', level,
    off: lastBid && level === lastBid.level && order.indexOf(s) <= order.indexOf(lastBid.strain),
  }))
  // a double is of the last bid, by its opponents; a redouble of a double, by the doubled side
  const lastNonPass = [...calls].reverse().find((c) => c.kind !== 'pass')
  const nextSeat = SEATS[(SEATS.indexOf(dealer) + calls.length) % 4]
  const canDouble = lastNonPass?.kind === 'bid' && sideOf(lastNonPass.seat) !== sideOf(nextSeat)
  const canRedouble = lastNonPass?.kind === 'double' && sideOf(lastNonPass.seat) !== sideOf(nextSeat)
  return { minLevel, level, levels: [1, 2, 3, 4, 5, 6, 7], strains, canDouble, canRedouble }
}

/**
 * A double-dummy table from the solver's 20-character `ddtricks` string
 * (seats N, S, E, W; strains NT, ♠, ♥, ♦, ♣ in that order; hex digits).
 * Rows of a partnership that agree collapse to one ("NS", "EW"), as in Bridge-Classroom.
 * Columns are shown ♣ ♦ ♥ ♠ NT. `contract` marks its cell.
 */
export function ddTable(ddtricks, contract = null) {
  if (!ddtricks || ddtricks.length < 20) return null
  const STR = ['NT', 'S', 'H', 'D', 'C']
  const COLS = ['C', 'D', 'H', 'S', 'NT']
  const at = (seat, strain) => parseInt(ddtricks[['N', 'S', 'E', 'W'].indexOf(seat) * 5 + STR.indexOf(strain)], 16)
  const row = (seat) => COLS.map((s) => at(seat, s))
  const rows = []
  for (const [a, b, pair] of [['N', 'S', 'NS'], ['E', 'W', 'EW']]) {
    const ra = row(a)
    const rb = row(b)
    if (ra.every((v, i) => v === rb[i])) rows.push({ seat: pair, cells: ra })
    else rows.push({ seat: a, cells: ra }, { seat: b, cells: rb })
  }
  const mark = contract ? { strain: contract.strain, seat: contract.declarer } : null
  return {
    columns: COLS.map((s) => ({ s, symbol: SYMBOL[s], red: isRed(s) })),
    rows: rows.map((r) => ({ ...r, cells: r.cells.map((v, i) => ({ v, hit: !!mark && COLS[i] === mark.strain && r.seat.includes(mark.seat) })) })),
  }
}
