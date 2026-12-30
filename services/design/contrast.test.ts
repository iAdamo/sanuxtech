import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { loadProducts } from "../content/load.ts";
import { AA_LARGE, AA_TEXT, contrastRatio, hexToRgb, readTokens } from "./contrast.ts";

const css = fs.readFileSync(path.join(process.cwd(), "app/globals.css"), "utf8");
const themes = {
  light: readTokens(css, ":root"),
  dark: { ...readTokens(css, ":root"), ...readTokens(css, ':root[data-theme="dark"]') },
};

/** [foreground, background, minimum] for every token pair the CSS uses as text or a UI part. */
const PAIRS: [string, string, number][] = [
  ["ink", "paper", AA_TEXT],
  ["ink", "surface", AA_TEXT],
  ["graphite", "paper", AA_TEXT],
  ["graphite", "surface", AA_TEXT],
  ["accent", "paper", AA_TEXT], // links and active nav
  ["accent", "surface", AA_TEXT],
  ["accent-ink", "accent", AA_TEXT], // primary button
  ["accent-ink", "accent-strong", AA_TEXT], // primary button, hover and pressed
  ["ink", "wash", AA_TEXT], // selected chips, highlighted panels
  ["accent", "wash", AA_TEXT],
  ["band-ink", "band", AA_TEXT], // indigo brand band (home stage, product hero)
  ["band-soft", "band", AA_TEXT],
  ["danger", "paper", AA_TEXT],
  ["danger", "surface", AA_TEXT],
  ["success", "paper", AA_TEXT],
  ["status-live", "paper", AA_TEXT],
  ["status-beta", "paper", AA_TEXT],
  ["status-coming-soon", "paper", AA_TEXT],
  ["status-building", "paper", AA_TEXT],
  ["status-concept", "paper", AA_TEXT],
  ["status-live", "surface", AA_TEXT],
  ["status-beta", "surface", AA_TEXT],
  ["status-coming-soon", "surface", AA_TEXT],
  ["status-building", "surface", AA_TEXT],
  ["status-concept", "surface", AA_TEXT],
  ["focus", "paper", AA_LARGE], // focus ring is a UI part (1.4.11)
  ["focus", "surface", AA_LARGE],
  ["control-border", "surface", AA_LARGE], // input and filter chip borders (1.4.11)
  ["control-border", "paper", AA_LARGE],
  // Inverted "Build with Sanux" band on the home page: background ink, text paper.
  ["paper", "ink", AA_TEXT],
];

describe("contrast helpers", () => {
  it("matches the WCAG reference values", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBeCloseTo(1, 5);
    // WebAIM: #767676 on white is 4.54:1, the lightest grey that passes AA.
    expect(contrastRatio("#767676", "#ffffff")).toBeCloseTo(4.54, 2);
    expect(contrastRatio("#ffffff", "#767676")).toBeCloseTo(4.54, 2);
  });

  it("parses hex and rejects junk", () => {
    expect(hexToRgb("#2448ff")).toEqual([0x24, 0x48, 0xff]);
    expect(() => hexToRgb("#fff")).toThrow();
    expect(() => hexToRgb("blue")).toThrow();
  });

  it("finds every token it needs in both themes", () => {
    for (const theme of Object.values(themes)) {
      for (const [fg, bg] of PAIRS) {
        expect(theme[fg], fg).toMatch(/^#[0-9a-f]{6}$/);
        expect(theme[bg], bg).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });
});

for (const [name, tokens] of Object.entries(themes)) {
  describe(`${name} theme meets WCAG 2.1 AA`, () => {
    for (const [fg, bg, min] of PAIRS) {
      it(`--${fg} on --${bg} >= ${min}:1`, () => {
        const ratio = contrastRatio(tokens[fg]!, tokens[bg]!);
        expect(ratio, `${tokens[fg]} on ${tokens[bg]} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(min);
      });
    }
  });
}

describe("product brand pairs", () => {
  for (const p of loadProducts()) {
    it(`${p.name}: onColor on color >= 4.5:1`, () => {
      const ratio = contrastRatio(p.brand.onColor, p.brand.color);
      expect(ratio, `${p.brand.onColor} on ${p.brand.color} is ${ratio.toFixed(2)}:1`).toBeGreaterThanOrEqual(AA_TEXT);
    });
  }
});

describe("Build band (app/page.module.css)", () => {
  it("uses exactly the dark theme's tokens, so it inherits every check above", () => {
    const page = fs.readFileSync(path.join(process.cwd(), "app/page.module.css"), "utf8");
    const band = readTokens(page, ".build");
    expect(Object.keys(band).length).toBeGreaterThan(5);
    for (const [name, value] of Object.entries(band)) expect(value, `--${name}`).toBe(themes.dark[name]);
  });
});
