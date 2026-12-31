import { describe, expect, it } from "vitest";
import { loadProducts, loadSite, loadLabPosts } from "../services/content/load.ts";
import { formatDate } from "./dates.ts";
import { joinNames } from "./list.ts";
import { phoneShot } from "./media.ts";
import { countWord, homeFacts } from "./facts.ts";
import { articleJsonLd, organizationJsonLd, productJsonLd, serializeJsonLd } from "./structured-data.ts";

describe("joinNames", () => {
  it("joins with commas and a final and", () => {
    expect(joinNames([])).toBe("");
    expect(joinNames(["A"])).toBe("A");
    expect(joinNames(["A", "B"])).toBe("A and B");
    expect(joinNames(["A", "B", "C"])).toBe("A, B and C");
  });
});

describe("formatDate", () => {
  it("formats in UTC so the day never shifts", () => {
    expect(formatDate("2026-12-14")).toBe("14 December 2026");
    expect(formatDate("2026-01-01")).toBe("1 January 2026");
  });
});

describe("structured data (NFR-08)", () => {
  const site = loadSite();
  const products = loadProducts();

  it("lists each product with a domain as a brand Sanux owns", () => {
    const org = organizationJsonLd(site, products);
    expect(org["@type"]).toBe("Organization");
    expect(org.owns.map((b) => b.name)).toContain("CompaniesCenter");
    expect(org.owns.every((b) => b.url.startsWith("https://"))).toBe(true);
  });

  it("names no place and links the founder's profiles", () => {
    const org = organizationJsonLd(site, products);
    expect(org).not.toHaveProperty("address");
    expect(org.founder).toMatchObject({ "@type": "Person", name: "Adam Babatunde Sanusi" });
    expect(org.founder!.sameAs).toEqual(["https://www.linkedin.com/in/adamsanusi", "https://github.com/iAdamo"]);
    expect(org.sameAs).toBeUndefined();
  });

  it("describes a product without inventing a price", () => {
    const cc = products.find((p) => p.slug === "companiescenter")!;
    const ld = productJsonLd(cc, `${site.url}/products/companiescenter`, site);
    expect(ld).toMatchObject({ "@type": "SoftwareApplication", name: "CompaniesCenter", url: "https://companiescenter.com" });
    expect(ld).not.toHaveProperty("offers");
  });

  it("builds an Article for a Lab post", () => {
    const post = loadLabPosts({ includeDrafts: true })[0]!;
    const ld = articleJsonLd(post, `${site.url}/lab/${post.slug}`, site);
    expect(ld).toMatchObject({ "@type": "Article", headline: post.title, datePublished: post.date });
  });

  it("escapes < so content can't close the script tag", () => {
    expect(serializeJsonLd({ a: "</script><script>alert(1)</script>" })).not.toContain("</script>");
  });
});

describe("phoneShot", () => {
  const land = { src: "/a.webp", alt: "a", width: 1600, height: 1000 };
  const port = { src: "/b.webp", alt: "b", width: 1170, height: 2532 };
  it("picks the first portrait image", () => {
    expect(phoneShot([land, port])).toBe(port);
  });
  it("returns nothing when there is no portrait image", () => {
    expect(phoneShot([land])).toBeUndefined();
    expect(phoneShot([])).toBeUndefined();
  });
});

describe("homeFacts", () => {
  it("counts only what content says, by status", () => {
    const facts = homeFacts(
      [{ status: "live" }, { status: "beta" }, { status: "coming-soon" }, { status: "building" }],
    );
    expect(facts).toEqual([
      { value: "Four", label: "products in the family" },
      { value: "Two", label: "you can use today" },
      { value: "Two", label: "on the way" },
    ]);
  });

  it("drops a figure that would be zero instead of saying none", () => {
    const facts = homeFacts([{ status: "building" }]);
    expect(facts.map((f) => f.label)).toEqual(["product in the family", "on the way"]);
  });

  it("matches the real content", () => {
    const shippable = loadProducts().filter((p) => p.status !== "concept");
    const [family] = homeFacts(shippable);
    expect(family!.value).toBe(countWord(shippable.length));
  });

  it("writes small counts as words", () => {
    expect(countWord(0)).toBe("No");
    expect(countWord(4)).toBe("Four");
    expect(countWord(12)).toBe("12");
  });
});
