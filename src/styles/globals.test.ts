import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Source order decides the winner between equal-specificity rules. On phones the
// sticky headers must stay opaque, so the mobile override has to come after the base rule.
describe("globals.css phone header opacity", () => {
  const css = readFileSync(resolve(__dirname, "globals.css"), "utf8");

  it("declares the mobile .page-header background after the base .page-header rule", () => {
    const baseIndex = css.indexOf(".page-header {\n  position: sticky;");
    const mobileIndex = css.indexOf(
      "@media (max-width: 1023px) {\n  .app-topbar",
    );

    expect(baseIndex).toBeGreaterThan(-1);
    expect(mobileIndex).toBeGreaterThan(baseIndex);
  });
});
