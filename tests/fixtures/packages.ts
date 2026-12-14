import type { FixedPackage } from "../../contracts/service.ts";

export const FIXED: FixedPackage[] = [
  {
    kind: "fixed",
    name: "Landing page",
    slug: "landing-page",
    summary: "One page.",
    priceUsd: 1200,
    timeline: "2 weeks",
    deliverables: ["A page"],
    order: 1,
    placeholder: true,
    body: "",
  },
  {
    kind: "fixed",
    name: "MVP sprint",
    slug: "mvp-sprint",
    summary: "A first version.",
    priceUsd: 6000,
    timeline: "6 weeks",
    deliverables: ["An app"],
    order: 2,
    placeholder: true,
    body: "",
  },
];
