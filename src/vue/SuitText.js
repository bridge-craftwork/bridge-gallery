// Running text with its ♥ and ♦ in red.
import { h } from 'vue'
import { suitRuns } from '../core/index.js'

export default function SuitText({ text }) {
  return suitRuns(text).map((r) => (r.red ? h('span', { class: 'rs' }, r.text) : r.text))
}
SuitText.props = ['text']
