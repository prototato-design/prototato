# @cogitato/contract

## 0.3.0

### Minor Changes

- cc3ffc6: Cogitato is now Prototato (ADR 018). The packages are `@prototato/*`, `npm create prototato` starts a design workspace, and the Claude Code plugin is `prototato@prototato`. Workspaces made with `@cogitato/*` aren't migrated: start a new one with `npm create prototato@latest`.

## 0.2.0

### Minor Changes

- 6bbb38b: Design workspaces: one design kit (`design/contract/`, `kit/`) shared by a folder per prototype (`prototypes/<name>/`). `npm create cogitato` makes a workspace; `kit new-prototype`, `kit prototypes`, `kit dev` and `--prototype` are new; `kit save` links a preview per changed prototype; `@cogitato/kit-cli/hosting` exports `previewHost` and `affectedPrototypes`. See ADR 017.

### Patch Changes

- af84375: The repository moved to the `cogitato` GitHub organization: package links and the template's plugin marketplace now point at `cogitato/cogitato`.
