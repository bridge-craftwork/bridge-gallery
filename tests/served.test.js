import { describe, expect, it } from 'vitest'
import { buildPlan } from '../src/core/index.js'
import { SCENES } from '../scenes/index.js'

const scene = (id) => SCENES.find((s) => s.id === id)
const plan = (s, opts = {}) => buildPlan(s, { layout: 'wide', ...opts })

describe('served tables (B3)', () => {
  it('a bot call carries its meaning, alerted calls are flagged, and both can be tapped', () => {
    const bids = plan(scene('b3-explained')).items.filter((i) => i.type === 'bid')
    const dbl = bids.find((b) => b.face.kind === 'double')
    expect(dbl.tip).toMatch(/Takeout/)
    expect(dbl.info).toBe(1)
    const twoC = bids.find((b) => b.face.lines.join('') === '2♣')
    expect(twoC.alert).toBe(true)
    expect(bids.find((b) => b.face.lines.join('') === '1♥').info).toBeUndefined()
  })
  it('notices come first in the panel', () => {
    const blocks = plan(scene('b3-explained')).panel.blocks
    expect(blocks[0]).toMatchObject({ type: 'notice', tone: 'info', text: 'Ana undid the last call.' })
  })
  it('the claim panel offers 0..max and names the choice', () => {
    const b = plan(scene('b3-claim')).panel.blocks.find((x) => x.type === 'claim')
    expect(b.options.map((o) => o.value)).toEqual(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'])
    expect(b.options.find((o) => o.on).value).toBe('7')
    expect(b.send).toBe('Claim 7')
    const checking = plan({ ...scene('b3-claim'), panel: { claim: { max: 9, checking: true, error: 'Not yet: East still has a trump.' } } }).panel.blocks.find((x) => x.type === 'claim')
    expect(checking.send).toBe('Checking…')
    expect(checking.chosen).toBe(9)
    expect(checking.error).toMatch(/trump/)
  })
  it('review: double dummy, and your call against BBA in the auction', () => {
    const blocks = plan(scene('b3-review')).panel.blocks
    expect(blocks.find((b) => b.type === 'dd').rows.length).toBeGreaterThan(0)
    const cells = blocks.find((b) => b.type === 'auction').rows.flat()
    const mine = cells.find((c) => c.info === 4)
    expect(mine).toMatchObject({ diverged: true, bba: '5♣' })
    expect(mine.tip).toBe('BBA would bid 5♣')
  })
  it('a bot that is thinking says so on its nameplate', () => {
    const s = { ...scene('b3-explained'), auction: ['1H'], thinking: 'E', panel: { biddingBox: true } }
    const east = plan(s).items.find((i) => i.type === 'label' && i.seat === 'E')
    expect(east.thinking).toBe(true)
    expect(east.sub).toMatch(/thinking…/)
  })
  it('hidden hands: a deal may leave them empty, and a seat with no cards left draws no backs', () => {
    const s = {
      ...scene('b3-claim'),
      deal: 'N:63.AJ3.K52.KQJ62 ... AJ5.KQ4.AQJ.T987 ...',
      played: ['SK', 'S3', 'S7', 'S5'],
      counts: { N: 12, E: 12, S: 12, W: 0 },
      panel: {},
    }
    const items = plan(s).items
    expect(items.filter((i) => i.type === 'backs').length).toBe(1) // East only
    expect(items.some((i) => i.type === 'label' && i.seat === 'W')).toBe(true)
  })
})
