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
