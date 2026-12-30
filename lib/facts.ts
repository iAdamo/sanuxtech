import type { ProductStatus } from "@/contracts/product";

export type Fact = { value: string; label: string };

const WORDS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten"];

/** "Two" for 2, digits past ten. Numbers this small read better as words in a headline figure. */
export function countWord(n: number): string {
  return n >= 0 && n < WORDS.length ? WORDS[n]! : String(n);
}

/**
 * The trust strip on the home page. Every figure is counted from content, so
 * it can never claim more than the site shows. No invented clients or numbers.
 */
export function homeFacts(products: { status: ProductStatus }[], location: string): Fact[] {
  const count = (s: ProductStatus) => products.filter((p) => p.status === s).length;
  const inUse = count("live") + count("beta");
  const coming = count("coming-soon") + count("building");
  const facts: Fact[] = [
    { value: countWord(products.length), label: products.length === 1 ? "product in the family" : "products in the family" },
  ];
  if (inUse > 0) facts.push({ value: countWord(inUse), label: "you can use today" });
  if (coming > 0) facts.push({ value: countWord(coming), label: "on the way" });
  facts.push({ value: location.split(",")[0]!.trim(), label: "where we build" });
  return facts;
}
