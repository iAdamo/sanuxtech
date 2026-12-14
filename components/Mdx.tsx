import { evaluate } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import Link from "next/link";

/**
 * Renders an MDX body from content/ on the server, at build time.
 * Content is ours and lives in git, so evaluating it is safe; nothing a
 * visitor sends ever reaches this.
 *
 * Internal links go through next/link (prefetch); external links render as
 * plain anchors.
 */
const components = {
  a: ({ href = "", children, ...rest }: React.ComponentProps<"a">) =>
    href.startsWith("/") ? (
      <Link href={href} {...rest}>
        {children}
      </Link>
    ) : (
      <a href={href} rel="noopener" {...rest}>
        {children}
      </a>
    ),
};

export async function Mdx({ source }: { source: string }) {
  const { default: Content } = await evaluate(source, { ...runtime, development: false });
  return <Content components={components} />;
}
