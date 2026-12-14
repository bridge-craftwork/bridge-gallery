// A tiny game driver for the gallery's "play" pages: it applies the events the
// components emit, so you can click through an auction and play a few tricks.
// Seats the viewer doesn't control are played by a placeholder bot (passes in
// the auction, lowest legal card in the play). Not part of the library.
import { finalContract, isComplete, legalCards, parseDeal, pollReduce, remainingHands, replay, partnerOf, nextSeat, SEATS } from '../src/core/index.js'

export function controlled(scene, viewer) {
  const s = new Set([viewer])
  const auction = scene.auction || []
  if (isComplete(auction)) {
    const c = finalContract(auction, scene.dealer)
    if (c && c.declarer === viewer) s.add(partnerOf(viewer))
  }
  return s
}

function toAct(scene) {
  const auction = scene.auction || []
  if (!isComplete(auction)) return nextSeat(scene.dealer, auction.length)
  const c = finalContract(auction, scene.dealer)
  if (!c) return null
  const p = replay(c, scene.played || [])
  return (scene.played || []).length >= 52 ? null : p.next
}

function botMove(scene) {
  const auction = scene.auction || []
  if (!isComplete(auction)) return { ...scene, auction: [...auction, 'P'] }
  const c = finalContract(auction, scene.dealer)
  const p = replay(c, scene.played || [])
  const hands = remainingHands(parseDeal(scene.deal), p.bySeat)
  const legal = legalCards(hands[p.next], p.current)
  return { ...scene, played: [...(scene.played || []), legal[legal.length - 1]] }
}

/** Apply a component event; returns the next scene (or the same one). */
export function apply(scene, ev, viewer) {
  // a poll: answer it (the declarer's plan sits on a table, so its other clicks still play)
  const poll = scene.kind === 'poll' ? scene.poll : scene.panel?.poll
  if (poll) {
    const r = pollReduce(poll, ev)
    if (r) return scene.kind === 'poll' ? { ...scene, poll: r.poll } : { ...scene, panel: { ...scene.panel, poll: r.poll } }
    if (scene.kind === 'poll' || poll.kind === 'plan') return scene
  }
  // console: the teacher acts for one table — no bots move afterwards
  if (scene.kind === 'console') {
    if (!ev.table || (ev.type !== 'call' && ev.type !== 'card')) return scene
    return {
      ...scene,
      tables: scene.tables.map((t) => {
        if (t.name !== ev.table) return t
        if (ev.type === 'call') return { ...t, auction: [...(t.auction || []), ev.call] }
        return { ...t, played: [...(t.played || []), ev.card], waitingSec: 0 }
      }),
    }
  }
  let next = scene
  if (ev.type === 'call') next = { ...scene, auction: [...(scene.auction || []), ev.call] }
  else if (ev.type === 'card') next = { ...scene, played: [...(scene.played || []), ev.card], stage: 'play' }
  else return scene
  // let the bots move until it's the viewer's turn again
  const mine = controlled(next, viewer)
  for (let guard = 0; guard < 60; guard++) {
    const who = toAct(next)
    if (!who || mine.has(who)) break
    next = botMove(next)
    if (isComplete(next.auction || []) && next.stage === 'bidding') next = { ...next, played: next.played || [], stage: 'play' }
  }
  if (isComplete(next.auction || []) && next.stage === 'bidding') next = { ...next, stage: 'play', played: next.played || [] }
  // once the auction is over, dummy goes face up for everyone
  if (isComplete(next.auction || []) && !(next.show || []).includes('dummy') && !(next.show || []).includes('all')) next = { ...next, show: [...(next.show || ['you']), 'dummy'] }
  if ((next.played || []).length >= 52) next = { ...next, stage: 'review' }
  return next
}

export { SEATS }
