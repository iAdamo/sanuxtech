import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildSnapshot, serializeSnapshot } from "./snapshot.ts";

describe("runtime content snapshot", () => {
  it("matches content/ (run `pnpm content:snapshot` if this fails)", () => {
    const file = path.join(process.cwd(), "services/content/snapshot.generated.json");
    expect(fs.readFileSync(file, "utf8")).toBe(serializeSnapshot(buildSnapshot()));
  });

  it("carries no product bodies, only what request-time code needs", () => {
    const snap = buildSnapshot();
    for (const p of snap.products) expect(p).not.toHaveProperty("body");
    expect(snap.packages.some((p) => p.kind === "fixed")).toBe(true);
  });
});
