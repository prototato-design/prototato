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
