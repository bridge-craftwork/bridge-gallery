import { describe, expect, it } from 'vitest'
import { buildPlan } from '../src/core/index.js'
import { SCENES } from '../scenes/index.js'
import { COMPONENTS, GROUPS, examplePlan } from '../scenes/components.js'

const examples = COMPONENTS.flatMap((c) => c.examples.map((ex) => [`${c.id}: ${ex.label}`, ex]))

describe('the Components view', () => {
  it.each(examples)('%s draws something', (_, ex) => {
    const p = examplePlan(ex)
    if (p.panel) expect(p.panel.blocks.length).toBeGreaterThan(0)
    else {
      expect(p.items.length).toBeGreaterThan(1)
      expect(p.canvas.w).toBeGreaterThan(32)
      expect(p.canvas.h).toBeGreaterThan(32)
      expect(JSON.stringify(p.canvas)).not.toContain('null')
    }
  })
  it('has an example of every kind of piece the scenes draw', () => {
    const kinds = (p) => [...p.items, ...(p.panel?.blocks || [])].map((x) => x.type)
    const background = ['felt', 'frame', 'desk', 'page']
    const shown = new Set([...background, ...examples.flatMap(([, ex]) => kinds(examplePlan(ex)))])
    const used = new Set(SCENES.flatMap((s) => kinds(buildPlan(s, { layout: 'wide' }))))
    expect([...used].filter((k) => !shown.has(k))).toEqual([])
  })
  it('puts each component in a known group', () => {
    expect(COMPONENTS.filter((c) => !GROUPS.some((g) => g.key === c.group))).toEqual([])
  })
})
