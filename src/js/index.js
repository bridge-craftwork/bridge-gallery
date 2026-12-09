// Plain-JavaScript renderer. No framework: builds DOM from a render plan.
// The Vue renderer (src/vue) is its twin; both use src/css/bridge.css and the
// plan from src/core, and the parity check compares their screenshots.
//
//   import { renderScene } from '@bridge-craftwork/bridge-components/js'
//   renderScene(el, scene, { layout: 'wide', orientation: 'viewer', viewer: 'W', width: 800 })

import { buildPlan, box, DEALER_SPOT, fitScale } from '../core/index.js'

function el(tag, cls, style, text) {
  const e = document.createElement(tag)
  if (cls) e.className = cls
  if (style) Object.assign(e.style, style)
  if (text != null) e.textContent = text
  return e
}

function cardIndex(c, font) {
  const idx = el('div', 'bg-idx', { width: `${c.iw}px`, fontSize: `${font}px` })
  idx.append(el('span', 'r', null, c.rank), el('span', 's', null, c.symbol))
  return idx
}

export function renderCard(c, font, cls = 'bg-card') {
  const e = el('div', `${cls} bg-abs${c.red ? ' red' : ''}${c.playable ? ' playable' : ''}`, box(c))
  e.dataset.card = c.suit + c.rank
  e.append(cardIndex(c, font))
  return e
}

export function renderLabel(it) {
  const e = el('div', `bg-label bg-abs${it.vul ? ' vul' : ''}${it.active ? ' active' : ''}${it.alignRight ? ' right' : ''}`, box({ x: it.x, y: it.y, h: it.h }))
  e.append(el('span', 'seat', null, it.seat))
  if (it.name) e.append(el('span', 'name', null, it.name))
  if (it.sub) e.append(el('span', 'sub', null, it.sub))
  if (it.dealer) e.append(el('span', 'dlr', null, 'D'))
  return e
}

export function renderBid(it) {
  const f = it.face
  const e = el('div', `bg-bid bg-abs ${f.kind}${f.red ? ' red' : ''}${it.first ? ' first' : ''}${it.latest ? ' latest' : ''}`, box(it, { fontSize: `${it.font}px`, zIndex: it.z }))
  const face = el('div', 'face')
  f.lines.forEach((line, i) => face.append(el('span', i === 1 && f.nt ? 'nt' : null, null, line)))
  e.append(face)
  return e
}

export function renderTrick(it) {
  const e = el('div', `bg-trick bg-abs${it.red ? ' red' : ''}${it.lead ? ' lead' : ''}`, box(it, { fontSize: `${it.font}px`, zIndex: it.z }))
  e.append(el('span', 'r', null, it.rank), el('span', 's', null, it.symbol))
  return e
}

export function renderBoard(it) {
  const e = el('div', 'bg-board', box(it, { fontSize: `${it.font}px` }))
  for (const p of ['top', 'right', 'bottom', 'left']) e.append(el('div', `bar ${p}${it.bars[p] ? ' vul' : ''}`))
  e.append(el('div', 'num', null, String(it.number)))
  e.append(el('div', 'd', { ...DEALER_SPOT[it.dealerPos], fontSize: `${Math.round(it.font * 0.6)}px` }, 'D'))
  return e
}

export function renderCounter(it) {
  const e = el('div', 'bg-counter bg-abs', box(it, { fontSize: `${it.font}px` }))
  for (const key of ['them', 'us']) {
    const a = it[key]
    const arm = el('div', `arm ${key}${a.reached ? ' reached' : ''}`, box(a, { paddingBottom: `${a.padBottom}px`, ...(a.padLeft ? { paddingLeft: `${a.padLeft}px` } : {}) }))
    arm.append(el('span', 'n', null, String(a.count)), el('span', 'of', null, `of ${a.need}`))
    e.append(arm)
  }
  return e
}

export function renderChip(it) {
  const e = el('div', 'bg-chip bg-abs', box({ x: it.x, y: it.y, h: it.h }, { fontSize: `${it.font}px` }))
  e.append(el('span', 'level', null, it.level), el('span', `strain${it.red ? ' red' : ''}${it.nt ? ' nt' : ''}`, null, it.strain))
  if (it.doubled) e.append(el('span', 'dbl', null, it.doubled))
  e.append(el('span', 'decl', null, it.declarer))
  return e
}

export function renderResult(it) {
  const e = el('div', 'bg-result bg-abs', box(it))
  const c = el('div', 'c')
  c.append(document.createTextNode(it.contract.level), el('span', it.contract.red ? 'red' : null, null, it.contract.strain), document.createTextNode(` ${it.contract.declarer}`))
  e.append(c, el('div', 't', null, it.text))
  return e
}

function renderPanelBlock(b) {
  if (b.type === 'title') return el('h3', null, null, b.text)
  if (b.type === 'text') {
    const d = el('div', 'text')
    b.paragraphs.forEach((para) => d.append(el('p', null, null, para)))
    return d
  }
  if (b.type === 'auction') {
    const t = el('table', 'auction')
    const body = el('tbody')
    t.append(body)
    const hr = el('tr')
    b.columns.forEach((c) => hr.append(el('th', null, null, c)))
    body.append(hr)
    for (const row of b.rows) {
      const tr = el('tr')
      for (let i = 0; i < 4; i++) {
        const c = row[i]
        const td = el('td', c ? (c.kind === 'pass' ? 'pass' : c.red ? 'red' : null) : null)
        if (c) td.textContent = c.kind === 'pass' ? 'Pass' : c.lines.join('')
        tr.append(td)
      }
      body.append(tr)
    }
    return t
  }
  if (b.type === 'biddingbox') {
    const w = el('div', 'bg-bbox')
    const lv = el('div', 'rowb levels')
    b.levels.forEach((l) => lv.append(el('span', l < b.minLevel ? 'off' : null, null, String(l))))
    const st = el('div', 'rowb strains')
    b.strains.forEach((s) => st.append(el('span', s.red ? 'red' : null, null, s.symbol)))
    const calls = el('div', 'rowb calls')
    calls.append(el('span', 'pass', null, 'Pass'), el('span', 'double', null, 'X'), el('span', 'redouble off', null, 'XX'))
    w.append(lv, st, calls)
    return w
  }
  return el('div')
}

function renderPiece(p) {
  switch (p.t) {
    case 'brand': return el('span', 'brand', null, p.text)
    case 'title': {
      const e = el('span', 'title')
      e.append(el('b', null, null, p.text))
      if (p.sub) e.append(el('span', 'sub', null, p.sub))
      return e
    }
    case 'circles': {
      const e = el('span', 'circles')
      if (p.label) e.append(el('span', 'clabel', null, p.label))
      p.marks.forEach((m) => e.append(el('i', `dot ${m}`)))
      return e
    }
    case 'button': return el('span', `btn ${p.style || 'plain'}`, null, p.text)
    case 'badge': return el('span', `badge ${p.tone || 'info'}`, null, p.text)
    case 'url': return el('span', 'url', null, p.text)
    case 'avatar': return el('span', 'avatar', null, p.text)
    case 'tabs': {
      const e = el('span', 'tabs')
      p.items.forEach((x) => e.append(el('span', x === p.active ? 'tab on' : 'tab', null, x)))
      return e
    }
    default: return el('span')
  }
}

export function renderChrome(it) {
  const e = el('div', `bg-chrome bg-abs ${it.layout}`, box(it))
  for (const side of ['left', 'right']) {
    const g = el('div', `grp ${side}`)
    it[side].forEach((p) => g.append(renderPiece(p)))
    e.append(g)
  }
  return e
}

const ITEM = {
  chrome: renderChrome,
  felt: (it) => el('div', 'bg-felt bg-abs', box(it)),
  row: (it) => it.cards.map((c) => renderCard(c, it.font)),
  side: (it) => it.cards.map((c) => renderCard(c, it.font, 'bg-mini')),
  backs: (it) => el('div', 'bg-backs bg-abs', box(it)),
  label: renderLabel,
  bid: renderBid,
  trick: renderTrick,
  board: renderBoard,
  counter: renderCounter,
  chip: renderChip,
  result: renderResult,
}

/** Render a plan into `container`. `width` (CSS px) scales the canvas to fit. */
export function renderPlan(container, plan, { width, height } = {}) {
  const scale = width ? fitScale(plan.canvas, width, height ?? Infinity) : 1
  const outer = el('div', 'bg-outer', { width: `${plan.canvas.w * scale}px`, height: `${plan.canvas.h * scale}px`, overflow: 'hidden' })
  const stage = el('div', `bg-stage${plan.panel && plan.panel.y > 0 ? ' panel-bottom' : ''}`, { width: `${plan.canvas.w}px`, height: `${plan.canvas.h}px`, transform: `scale(${scale})` })
  for (const it of plan.items) {
    const out = ITEM[it.type] ? ITEM[it.type](it) : null
    if (Array.isArray(out)) stage.append(...out)
    else if (out) stage.append(out)
  }
  if (plan.panel) {
    const p = el('div', 'bg-panel bg-abs', box(plan.panel))
    plan.panel.blocks.forEach((b) => p.append(renderPanelBlock(b)))
    stage.append(p)
  }
  outer.append(stage)
  container.replaceChildren(outer)
  return outer
}

/** Build the plan and render it. */
export function renderScene(container, scene, opts) {
  return renderPlan(container, buildPlan(scene, opts), opts)
}
