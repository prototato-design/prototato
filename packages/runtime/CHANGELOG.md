# @cogitato/runtime

## 0.4.0

### Minor Changes

- dd4147e: Hosted previews can say they're showing another branch's build: `__kit-data/preview.json` (a new format, `preview.schema.json`), and the runtime shows a "same as main" banner when it's there.

### Patch Changes

- Updated dependencies [dd4147e]
  - @prototato/contract@0.4.0
  - @prototato/canvas@0.4.0

## 0.3.0

### Minor Changes

- cc3ffc6: Cogitato is now Prototato (ADR 018). The packages are `@prototato/*`, `npm create prototato` starts a design workspace, and the Claude Code plugin is `prototato@prototato`. Workspaces made with `@cogitato/*` aren't migrated: start a new one with `npm create prototato@latest`.

### Patch Changes

- Updated dependencies [cc3ffc6]
  - @prototato/contract@0.3.0
  - @prototato/canvas@0.3.0

## 0.2.0

### Minor Changes

- 6bbb38b: Design workspaces: one design kit (`design/contract/`, `kit/`) shared by a folder per prototype (`prototypes/<name>/`). `npm create cogitato` makes a workspace; `kit new-prototype`, `kit prototypes`, `kit dev` and `--prototype` are new; `kit save` links a preview per changed prototype; `@cogitato/kit-cli/hosting` exports `previewHost` and `affectedPrototypes`. See ADR 017.

### Patch Changes

- Updated dependencies [af84375]
- Updated dependencies [6bbb38b]
  - @cogitato/contract@0.2.0
  - @cogitato/canvas@0.2.0
