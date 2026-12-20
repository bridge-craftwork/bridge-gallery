// Dragging people between seats (the console), shared by both renderers.
// Anything with data-drag can be picked up: "seat" (a person's nameplate) or
// "lobby" (a name in the Lobby tab, data-sub). It can be dropped on a seat (a
// nameplate, or anywhere on a tile: the nearest nameplate takes it), and a
// seated person on the side panel, which is the lobby. One event comes out:
//
//   { type: 'seatmove', from: { table, seat } | { lobby: sub }, to: { table, seat } | { lobby: true } }
//
// Mouse, touch and pen. A press that doesn't move is still a click; Escape
// puts the person back.

const START = 6 // px before a press becomes a drag
const EDGE = 48 // px from the desk's top or bottom where it scrolls

/** Where a drop at (x, y) would go, and the element to light up; null = nowhere. */
export function dropAt(root, x, y, from) {
  const hit = document.elementFromPoint(x, y)
  if (!hit || !root.contains(hit)) return null
  if (hit.closest('.bg-panel')) return from.lobby ? null : { to: { lobby: true }, el: hit.closest('.bg-panel') }
  if (!hit.closest('.bg-desk')) return null
  let label = hit.closest('.bg-label')
  if (!label) {
    const inside = (r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom
    const tile = [...root.querySelectorAll('.bg-tilebody')].find((t) => inside(t.getBoundingClientRect()))
    if (!tile) return null
    let best = Infinity
    for (const l of root.querySelectorAll('.bg-desk .bg-label')) {
      if (l.dataset.table !== tile.dataset.table) continue
      const r = l.getBoundingClientRect()
      const d = Math.hypot((r.left + r.right) / 2 - x, (r.top + r.bottom) / 2 - y)
      if (d < best) { best = d; label = l }
    }
  }
  if (!label) return null
  const to = { table: label.dataset.table, seat: label.dataset.seat }
  return to.table === from.table && to.seat === from.seat ? null : { to, el: label }
}

/** Listen for drags inside `root`; `emit(event)` on a drop. Returns a function that stops. */
export function seatDrag(root, emit) {
  let drag = null
  let eatClick = false

  const light = (el) => {
    if (drag.lit && drag.lit !== el) drag.lit.classList.remove('drop')
    if (el) el.classList.add('drop')
    drag.lit = el
  }
  const end = () => {
    if (!drag) return
    if (drag.ghost) {
      light(null)
      drag.ghost.remove()
      clearInterval(drag.timer)
      window.removeEventListener('keydown', onKey, true)
    }
    drag = null
  }
  const over = () => {
    const hit = dropAt(root, drag.x, drag.y, drag.from)
    light(hit ? hit.el : null)
    drag.ghost.classList.toggle('ok', !!hit)
    return hit
  }
  const lift = () => {
    drag.ghost = document.createElement('div')
    drag.ghost.className = 'bg-ghost'
    drag.ghost.textContent = drag.name
    document.body.append(drag.ghost)
    // the root keeps the pointer even if a redraw replaces what was pressed
    try { root.setPointerCapture(drag.id) } catch { /* the pointer has gone */ }
    window.addEventListener('keydown', onKey, true)
    // near the top or bottom of the desk, scroll to the other tables
    drag.timer = setInterval(() => {
      const desk = root.querySelector('.bg-desk')
      if (!desk) return
      const r = desk.getBoundingClientRect()
      if (drag.x < r.left || drag.x > r.right) return
      const step = drag.y < r.top + EDGE ? -14 : drag.y > r.bottom - EDGE ? 14 : 0
      if (step) { desk.scrollTop += step; over() }
    }, 30)
  }

  const onDown = (e) => {
    eatClick = false
    if (drag || e.button > 0 || e.isPrimary === false) return
    const el = e.target.closest?.('[data-drag]')
    if (!el) return
    const d = el.dataset
    const from = d.drag === 'lobby' ? { lobby: d.sub } : { table: d.table, seat: d.seat }
    drag = { id: e.pointerId, from, name: d.name || '', x0: e.clientX, y0: e.clientY, x: e.clientX, y: e.clientY, ghost: null, lit: null }
  }
  const onMove = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    drag.x = e.clientX
    drag.y = e.clientY
    if (!drag.ghost) {
      if (Math.hypot(drag.x - drag.x0, drag.y - drag.y0) < START) return
      lift()
    }
    e.preventDefault()
    drag.ghost.style.left = `${drag.x}px`
    drag.ghost.style.top = `${drag.y}px`
    over()
  }
  const onUp = (e) => {
    if (!drag || e.pointerId !== drag.id) return
    const hit = drag.ghost ? over() : null
    eatClick = !!drag.ghost // the click that follows a drag isn't a click
    const { from } = drag
    end()
    if (hit) emit({ type: 'seatmove', from, to: hit.to })
  }
  const onCancel = (e) => { if (drag && e.pointerId === drag.id) end() }
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); end(); eatClick = true } }
  const onClick = (e) => { if (eatClick) { eatClick = false; e.stopPropagation(); e.preventDefault() } }

  root.addEventListener('pointerdown', onDown)
  root.addEventListener('pointermove', onMove)
  root.addEventListener('pointerup', onUp)
  root.addEventListener('pointercancel', onCancel)
  root.addEventListener('click', onClick, true)
  return () => {
    end()
    root.removeEventListener('pointerdown', onDown)
    root.removeEventListener('pointermove', onMove)
    root.removeEventListener('pointerup', onUp)
    root.removeEventListener('pointercancel', onCancel)
    root.removeEventListener('click', onClick, true)
  }
}
