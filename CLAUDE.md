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

## Roadmap

The roadmap for the component gallery and the Bridge-Classroom migration is `~/Library/Mobile Documents/com~apple~CloudDocs/Claude Roadmaps/bridge-classroom/tasks.toml` (schema and rules: `~/Library/Mobile Documents/com~apple~CloudDocs/Claude Roadmaps/README.md`);
your tasks there have owner `gallery`. Update it when a task starts, finishes, slips
or blocks; add a line to `worklog.jsonl` beside it when something finishes; then run
`~/bin/rusty-gantt`. Name PRs as `gallery #N`. Questions and approvals for Rick go
in `[[hold]]` entries. The Stop hook `~/bin/roadmap-check --hook` lists drift and
blocks a stop once per new finding: fix what it lists before finishing.
