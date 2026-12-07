# "Same as main" Banner Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A hosted preview that shows another branch's build tells the viewer so, with a small banner, driven by a new `__kit-data/preview.json` format.

**Architecture:** The hosted platform's edge answers `/__kit-data/preview.json` itself when it serves the default branch's build for a prototype a branch didn't change (platform spec, "Same as main" banner). This repo defines the format (a JSON Schema in `@prototato/contract`, with generated types) and teaches `@prototato/runtime` to read it and show the banner. Locally, and on normal builds, the file doesn't exist, so nothing changes.

**Tech Stack:** TypeScript, JSON Schema 2020-12 with `json-schema-to-typescript`, React 18, Vitest with jsdom, Changesets.

## Global Constraints
- Formats in `interfaces.md` are contracts: a new format gets a schema, a `schemaVersion`, and generated types. Types are generated, never hand-written (CLAUDE.md).
- Internal names stay brand-free: `__kit-data/`, `kit-ui-*`, `data-kit-*` (ADR 016, kept by ADR 018). The packages are `@prototato/*`.
- Every user-facing message must be understandable by a non-technical designer.
- The banner text, exactly: `This prototype hasn't changed on this branch. You're seeing the version on {sameAs}.`
- Never show the banner in frame mode (`?kit-frame=1`), so canvas frames and snapshots don't include it.
- Anything that isn't a valid `preview.json` (404, the `index.html` fallback, bad JSON, an unknown `schemaVersion`) means "no banner". It never shows an error.
- Changes that reach npm need a changeset.

---

### Task 1: The `preview.json` format in `@prototato/contract`

**Files:**
- Create: `packages/contract/schema/preview.schema.json`
- Modify: `packages/contract/src/schemas.ts` (the `formatSchemas` and `SCHEMA_VERSIONS` objects)
- Modify: `packages/contract/scripts/gen-lib.ts` (the `rootSchemas` list)
- Regenerate: `packages/contract/src/generated/types.ts`
- Test: `packages/contract/test/preview.test.ts`

**Interfaces:**
- Produces: the type `PreviewInfo` (`{ $schema?: string; schemaVersion: number; sameAs: string }`), exported from `@prototato/contract` and `@prototato/contract/browser`, plus `validateFormat("preview", data)`.

- [ ] **Step 1: Write the failing test**

`packages/contract/test/preview.test.ts`:
```ts
import { describe, expect, it } from "vitest";
import { validateFormat, type PreviewInfo } from "../src/index.js";

describe("preview.json", () => {
  it("accepts a same-as file", () => {
    const info: PreviewInfo = { schemaVersion: 1, sameAs: "main" };
    expect(validateFormat("preview", info).ok).toBe(true);
  });

  it("needs a branch name", () => {
    expect(validateFormat("preview", { schemaVersion: 1 }).ok).toBe(false);
    expect(validateFormat("preview", { schemaVersion: 1, sameAs: "" }).ok).toBe(false);
  });

  it("refuses unknown fields", () => {
    expect(validateFormat("preview", { schemaVersion: 1, sameAs: "main", extra: true }).ok).toBe(false);
  });

  it("refuses a newer schemaVersion", () => {
    expect(validateFormat("preview", { schemaVersion: 2, sameAs: "main" }).ok).toBe(false);
  });
});
```

- [ ] **Step 2: Run the test to check it fails**

Run: `pnpm --filter @prototato/contract test -- preview`
Expected: FAIL. TypeScript or Vitest reports that `"preview"` isn't a `FormatName`, or `Schema for "preview" is not registered`.

- [ ] **Step 3: Add the schema**

`packages/contract/schema/preview.schema.json`:
```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://kit.local/schema/preview.schema.json",
  "title": "PreviewInfo",
  "description": "__kit-data/preview.json on a hosted preview. Never built: the hosted platform's edge serves it when it shows another branch's build because this prototype hasn't changed on this branch. Without it (404), the preview is this branch's own build.",
  "type": "object",
  "required": ["schemaVersion", "sameAs"],
  "additionalProperties": false,
  "properties": {
    "$schema": { "type": "string" },
    "schemaVersion": { "$ref": "common.schema.json#/$defs/schemaVersion" },
    "sameAs": {
      "description": "The branch whose build is shown, usually the default branch.",
      "type": "string",
      "minLength": 1,
      "maxLength": 255
    }
  }
}
```

- [ ] **Step 4: Register it**

In `packages/contract/src/schemas.ts`, add a line at the end of `formatSchemas` and of `SCHEMA_VERSIONS`:
```ts
  snapshots: "snapshots.schema.json",
  preview: "preview.schema.json",
} as const;
```
```ts
  snapshots: 1,
  preview: 1,
} as const;
```

In `packages/contract/scripts/gen-lib.ts`, add at the end of `rootSchemas`:
```ts
  "snapshots.schema.json",
  "preview.schema.json",
] as const;
```

- [ ] **Step 5: Regenerate the types**

Run: `pnpm --filter @prototato/contract gen`
Expected: `Wrote …/src/generated/types.ts`, and the file now contains `export interface PreviewInfo` with `schemaVersion: SchemaVersion;` and `sameAs: string;`.

- [ ] **Step 6: Run the package's tests**

Run: `pnpm --filter @prototato/contract test && pnpm --filter @prototato/contract typecheck`
Expected: PASS, including `preview.test.ts` and `generated.test.ts` ("are up to date with the schemas").

- [ ] **Step 7: Commit**

```bash
git add packages/contract/schema/preview.schema.json packages/contract/src/schemas.ts packages/contract/scripts/gen-lib.ts packages/contract/src/generated/types.ts packages/contract/test/preview.test.ts
git commit -m "contract: preview.json, which says a hosted preview shows another branch's build"
```

---

### Task 2: The runtime reads `preview.json` and shows the banner

**Files:**
- Create: `packages/runtime/src/preview-info.tsx`
- Modify: `packages/runtime/src/app.tsx` (`PrototypeRoutes`)
- Modify: `packages/runtime/src/styles.ts` (`UI_CSS`)
- Test: `packages/runtime/test/preview-info.test.tsx`

**Interfaces:**
- Consumes: `PreviewInfo` from `@prototato/contract/browser` (Task 1). The runtime depends on `@prototato/contract` as `workspace:*`, so it sees the new type at once.
- Produces: `PREVIEW_INFO_URL`, `fetchPreviewInfo(fetchImpl?)` and `PreviewBanner`. They're internal to the runtime and not exported from `src/index.ts`.

- [ ] **Step 1: Write the failing tests**

`packages/runtime/test/preview-info.test.tsx`:
```tsx
import { cleanup, render, screen as view, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PrototypeRoutes, ROUTER_FUTURE, defineScreen } from "../src/index.js";
import { PREVIEW_INFO_URL, fetchPreviewInfo } from "../src/preview-info.js";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
const html = () => new Response("<!doctype html><title>x</title>", { headers: { "content-type": "text/html" } });

const home = defineScreen({
  id: "home",
  route: "/home",
  title: "Home",
  fixtures: { default: { data: {} } },
  component: () => <p>Home screen</p>,
});

const renderAt = (url: string) =>
  render(
    <MemoryRouter initialEntries={[url]} future={ROUTER_FUTURE}>
      <PrototypeRoutes screens={[home]} />
    </MemoryRouter>,
  );

const BANNER = "This prototype hasn't changed on this branch. You're seeing the version on main.";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("fetchPreviewInfo", () => {
  it("reads a same-as file", async () => {
    const fetchImpl = vi.fn(async () => json({ schemaVersion: 1, sameAs: "main" }));
    expect(await fetchPreviewInfo(fetchImpl)).toEqual({ schemaVersion: 1, sameAs: "main" });
    expect(fetchImpl).toHaveBeenCalledWith(PREVIEW_INFO_URL, { cache: "no-store" });
  });

  it.each([
    ["a 404", async () => json({}, 404)],
    ["the index.html fallback", async () => html()],
    ["a newer schemaVersion", async () => json({ schemaVersion: 2, sameAs: "main" })],
    ["no branch name", async () => json({ schemaVersion: 1, sameAs: "" })],
    ["bad JSON", async () => new Response("{", { headers: { "content-type": "application/json" } })],
    ["a network error", async () => Promise.reject(new TypeError("offline"))],
  ])("means no banner for %s", async (_name, impl) => {
    expect(await fetchPreviewInfo(vi.fn(impl) as unknown as typeof fetch)).toBeNull();
  });
});

describe("the banner", () => {
  it("shows on a screen when the preview is another branch's build", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => json({ schemaVersion: 1, sameAs: "main" })));
    renderAt("/home");
    expect(await view.findByText(BANNER)).toBeTruthy();
    expect(view.getByRole("status").textContent).toBe(BANNER);
  });

  it("doesn't show without preview.json", async () => {
    const fetchMock = vi.fn(async () => json({}, 404));
    vi.stubGlobal("fetch", fetchMock);
    renderAt("/home");
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(view.queryByRole("status")).toBeNull();
  });

  it("never shows in frame mode, and doesn't even ask", async () => {
    const fetchMock = vi.fn(async () => json({ schemaVersion: 1, sameAs: "main" }));
    vi.stubGlobal("fetch", fetchMock);
    renderAt("/home?kit-frame=1");
    await new Promise((r) => setTimeout(r, 20));
    expect(view.queryByText(BANNER)).toBeNull();
    expect(fetchMock).not.toHaveBeenCalledWith(PREVIEW_INFO_URL, expect.anything());
  });
});
```

- [ ] **Step 2: Run the tests to check they fail**

Run: `pnpm --filter @prototato/runtime test -- preview-info`
Expected: FAIL with `Failed to load url ../src/preview-info.js` (or "Cannot find module").

- [ ] **Step 3: Write `preview-info.tsx`**

`packages/runtime/src/preview-info.tsx`:
```tsx
// Hosted previews only: when the platform shows the default branch's build for a prototype this
// branch didn't change, its edge serves __kit-data/preview.json (interfaces.md, "Preview info").
// Locally and on a branch's own build the file doesn't exist, and nothing is shown.
import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import type { PreviewInfo } from "@prototato/contract/browser";
import { isFrameMode } from "./frame.js";

export const PREVIEW_INFO_URL = "/__kit-data/preview.json";

/** The preview's info, or null for anything that isn't a valid file (404, index.html, bad JSON). */
export async function fetchPreviewInfo(fetchImpl: typeof fetch = fetch): Promise<PreviewInfo | null> {
  try {
    const res = await fetchImpl(PREVIEW_INFO_URL, { cache: "no-store" });
    if (!res.ok || !(res.headers.get("content-type") ?? "").includes("application/json")) return null;
    const data: unknown = await res.json();
    if (!data || typeof data !== "object") return null;
    const { schemaVersion, sameAs } = data as Record<string, unknown>;
    if (schemaVersion !== 1 || typeof sameAs !== "string" || sameAs === "") return null;
    return { schemaVersion, sameAs };
  } catch {
    return null;
  }
}

function Banner() {
  const [info, setInfo] = useState<PreviewInfo | null>(null);
  useEffect(() => {
    let live = true;
    void fetchPreviewInfo().then((i) => {
      if (live) setInfo(i);
    });
    return () => {
      live = false;
    };
  }, []);
  if (!info) return null;
  return (
    <div className="kit-ui kit-ui-banner" role="status" data-kit-banner="">
      This prototype hasn't changed on this branch. You're seeing the version on {info.sameAs}.
    </div>
  );
}

/** The "same as main" banner, outside frame mode only. */
export function PreviewBanner() {
  const { search } = useLocation();
  return isFrameMode(search) ? null : <Banner />;
}
```

- [ ] **Step 4: Render it in `PrototypeRoutes`**

In `packages/runtime/src/app.tsx`, add the import next to the other local imports:
```tsx
import { PreviewBanner } from "./preview-info.js";
```
and render it right after the `<style>` element in `PrototypeRoutes`:
```tsx
    <AppContext.Provider value={{ screens }}>
      <style>{UI_CSS}</style>
      <PreviewBanner />
      <Routes>
```

- [ ] **Step 5: Style it**

In `packages/runtime/src/styles.ts`, add this rule inside the `UI_CSS` template string, after the `.kit-ui-chrome-label` rule. It sits bottom-left, clear of the dev chrome at bottom-right:
```css
.kit-ui-banner { position: fixed; left: 12px; bottom: 12px; z-index: 2147483000; max-width: 360px; padding: 8px 12px; border: 1px solid #fcd34d; border-radius: 8px; background: #fef3c7; color: #78350f; font-size: 13px; line-height: 1.4; }
```

- [ ] **Step 6: Run the runtime's tests**

Run: `pnpm --filter @prototato/runtime test && pnpm --filter @prototato/runtime typecheck`
Expected: PASS. That includes the new file and the existing `runtime.test.tsx`, where jsdom's `fetch` of a relative URL throws and `fetchPreviewInfo` returns `null`, so no banner appears.

- [ ] **Step 7: Commit**

```bash
git add packages/runtime/src/preview-info.tsx packages/runtime/src/app.tsx packages/runtime/src/styles.ts packages/runtime/test/preview-info.test.tsx
git commit -m "runtime: a 'same as main' banner when a hosted preview shows another branch's build"
```

---

### Task 3: Document the format and add a changeset

**Files:**
- Modify: `docs/architecture/interfaces.md` (a new `### Preview info` section after `### Affected prototypes`)
- Create: `.changeset/preview-info.md`

- [ ] **Step 1: Add the section to `interfaces.md`**

Insert after the `### Affected prototypes` list, before the "Source of truth" note:
~~~markdown
### Preview info — `__kit-data/preview.json` (hosted previews only)
Never built into a prototype. The hosted platform's edge serves it when a branch didn't change a prototype and the preview shows the default branch's build instead:

```json
{ "schemaVersion": 1, "sameAs": "main" }
```

The runtime reads it outside frame mode and shows: "This prototype hasn't changed on this branch. You're seeing the version on main." With no file (404), or anything that isn't a valid file, nothing is shown. Schema: `preview.schema.json`.
~~~

- [ ] **Step 2: Add the changeset**

`.changeset/preview-info.md`:
```markdown
---
"@prototato/contract": minor
"@prototato/runtime": minor
---

Hosted previews can say they're showing another branch's build: `__kit-data/preview.json` (a new format, `preview.schema.json`), and the runtime shows a "same as main" banner when it's there.
```

- [ ] **Step 3: Check the whole repo**

Run: `pnpm typecheck && pnpm test && pnpm check:packages`
Expected: all PASS.

- [ ] **Step 4: Check it in a running prototype**

This stands in for the edge: build the template prototype, drop a `preview.json` into its output, and serve it statically.
```bash
pnpm --filter @prototato/template-checkout build
```
```bash
node -e "require('fs').writeFileSync('templates/workspace-react/prototypes/checkout/dist/__kit-data/preview.json', JSON.stringify({schemaVersion:1,sameAs:'main'}))"
```
```bash
pnpm --filter @prototato/template-checkout exec vite preview --port 4173 --strictPort
```
In the browser pane, check three pages:
- `http://localhost:4173/home` shows the banner, bottom-left: "This prototype hasn't changed on this branch. You're seeing the version on main."
- `http://localhost:4173/home?kit-frame=1` shows no banner.
- `http://localhost:4173/__canvas`: the canvas page itself shows the banner, and none of its frames do.

Then delete `dist/__kit-data/preview.json`, reload `/home`, and check the banner is gone. The `index.html` fallback is served there, and it must not show the banner.

- [ ] **Step 5: Commit**

```bash
git add docs/architecture/interfaces.md .changeset/preview-info.md
git commit -m "Docs and changeset: preview.json and the 'same as main' banner"
```

Releasing follows ADR 016, from `prototato-design/prototato`: merge the "Version packages" PR, CI stages it, and a maintainer runs `pnpm release:approve`. With the `minor` changeset, this ships as 0.4.0, since 0.3.0 was the rename release (ADR 018). The platform's edge plan (preview core) needs this released before the exit test, not before it starts.
