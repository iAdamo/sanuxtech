import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { buttonClass } from "@/components/button";

export default function NotFound() {
  return (
    <>
      <PageHeader title="There's no page here" lead="It may have moved, or it was never a page. Ideas we're still exploring don't get one until you can use them." />
      <div className="container" style={{ paddingBottom: "var(--section)", display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
        <Link href="/products" className={buttonClass("primary")}>
          See the products
        </Link>
        <Link href="/" className={buttonClass("secondary")}>
          Go to the home page
        </Link>
      </div>
    </>
  );
}
