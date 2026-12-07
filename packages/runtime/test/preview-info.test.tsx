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
