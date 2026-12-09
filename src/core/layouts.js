// The supported layouts (decided 2026-12-09): three fixed designs plus a phone
// fallback. Each is a logical canvas in px. A layout is drawn once at its
// logical size and the whole canvas is scaled to fit the window — nothing
// reflows, so a scene has exactly one rendering per layout.
//
//   wide      16:9   desktop, laptop full screen, projector, Zoom recording
//   standard  3:2    iPad landscape, smaller laptops
//   tall      3:4    iPad portrait, laptop half-screen beside Zoom
//
// Each layout has three panel modes, chosen per scene:
//   'compact'  narrative, bidding box, auction — B and C tables
//   'reading'  a wider (or taller) panel for long, scrolling lesson text — A1
//   'none'     the whole canvas is table — the projector and recording views
// The panel's text scrolls on its own; the table never moves.

export const LAYOUTS = {
  wide: { label: 'Wide 16:9', w: 1600, h: 900, side: 'right', panel: { compact: 420, reading: 600 } },
  standard: { label: 'Standard 3:2', w: 1500, h: 1000, side: 'right', panel: { compact: 400, reading: 560 } },
  tall: { label: 'Tall 3:4', w: 900, h: 1200, side: 'bottom', panel: { compact: 320, reading: 480 } },
}

export const PANEL_MODES = ['compact', 'reading', 'none']

// App chrome (title, status circles, toolbar buttons) sits in a bar across the
// top of the canvas when a scene has one. Tall allows two rows of buttons.
export const CHROME_H = { wide: 64, standard: 68, tall: 112 }

export const LAYOUT_KEYS = Object.keys(LAYOUTS)

/** The canvas rects for a layout and panel mode. */
export function canvasFor(key, { panel = 'compact', chrome = false } = {}) {
  const L = LAYOUTS[key]
  if (!L) throw new Error(`unknown layout: ${key}`)
  const top = chrome ? CHROME_H[key] : 0
  const H = L.h - top
  const base = { label: L.label, w: L.w, h: L.h, chrome: chrome ? { x: 0, y: 0, w: L.w, h: top } : null }
  if (panel === 'none' || panel === false) return { ...base, table: { x: 0, y: top, w: L.w, h: H }, panel: null, corners: 'table' }
  const size = L.panel[panel] ?? L.panel.compact
  if (L.side === 'right') {
    return { ...base, table: { x: 0, y: top, w: L.w - size, h: H }, panel: { x: L.w - size, y: top, w: size, h: H }, corners: 'table' }
  }
  // bottom panel: too narrow for corner boxes beside a 13-card row, so they go in the panel
  return { ...base, table: { x: 0, y: top, w: L.w, h: H - size }, panel: { x: 0, y: L.h - size, w: L.w, h: size }, corners: 'panel' }
}

/** Fit a canvas into a box (CSS px): the scale to apply. */
export function fitScale(canvas, boxW, boxH = Infinity) {
  return Math.min(boxW / canvas.w, boxH / canvas.h)
}
