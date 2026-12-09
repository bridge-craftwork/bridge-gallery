// The supported layouts (decided 2026-12-09): three fixed designs plus a phone
// fallback. Each is a logical canvas in px. A layout is drawn once at its
// logical size and the whole canvas is scaled to fit the window — nothing
// reflows, so a scene has exactly one rendering per layout.
//
//   wide      16:9   desktop, laptop full screen, projector, Zoom recording
//   standard  3:2    iPad landscape, smaller laptops
//   tall      3:4    iPad portrait, laptop half-screen beside Zoom
//
// Each canvas has a table rect and a panel rect (narrative, bidding box,
// auction grid). A scene with `panel: false` gives the whole canvas to the
// table (the projector / recording view).

export const LAYOUTS = {
  wide: {
    label: 'Wide 16:9', w: 1600, h: 900,
    table: { x: 0, y: 0, w: 1180, h: 900 }, panel: { x: 1180, y: 0, w: 420, h: 900 },
    corners: 'table',
  },
  standard: {
    label: 'Standard 3:2', w: 1500, h: 1000,
    table: { x: 0, y: 0, w: 1100, h: 1000 }, panel: { x: 1100, y: 0, w: 400, h: 1000 },
    corners: 'table',
  },
  tall: {
    label: 'Tall 3:4', w: 900, h: 1200,
    table: { x: 0, y: 0, w: 900, h: 880 }, panel: { x: 0, y: 880, w: 900, h: 320 },
    corners: 'panel', // too narrow for corner boxes beside a 13-card row
  },
}

export const LAYOUT_KEYS = Object.keys(LAYOUTS)

/** The canvas rects for a layout, with or without the panel. */
export function canvasFor(key, { panel = true } = {}) {
  const L = LAYOUTS[key]
  if (!L) throw new Error(`unknown layout: ${key}`)
  if (panel) return { ...L, panelOn: true }
  // no panel: the table takes the canvas; corners always fit then
  return { ...L, table: { x: 0, y: 0, w: L.w, h: L.h }, panel: null, panelOn: false, corners: 'table' }
}

/** Fit a canvas into a box (CSS px): the scale to apply. */
export function fitScale(canvas, boxW, boxH = Infinity) {
  return Math.min(boxW / canvas.w, boxH / canvas.h)
}
