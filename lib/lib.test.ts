import { describe, expect, it } from "vitest";
import { loadProducts, loadSite, loadLabPosts } from "../services/content/load.ts";
import { formatDate } from "./dates.ts";
import { joinNames } from "./list.ts";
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
