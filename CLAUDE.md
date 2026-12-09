# Notes for Claude

- Read README.md first: the layout set (wide / standard / tall + phone fallback)
  and the two orientations (viewer / compass) were decided by Rick on
  2026-12-09. Don't add layouts or reflow logic without asking.
- **Geometry only in `src/core/plan.js`.** Renderers never compute sizes. If a
  renderer needs a number, add it to the plan item.
- **Every change to one renderer is made to the other**, with identical markup
  (same elements, classes, order, text nodes). `npm run parity` must pass.
- Vue templates: keep sibling elements on separate lines (Vue condenses that
  whitespace away, matching the JS renderer, which adds no text nodes).
- `dist/` is committed so repos without a build step can copy it from a tag.
  Run `npm run build:vendor` before tagging.
- Consumers: Bridge-Classroom (Vue), lesson-studio (Vue), lesson-stage popout
  (Vue in a WKWebView), and plain-JS apps via `dist/`.
