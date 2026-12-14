import { ogImage, OG_SIZE } from "@/lib/og";
import { getLabPost, getLabPosts, isLabVisible } from "@/services/content";

export const alt = "An article from the Sanux Lab";
export const size = OG_SIZE;
export const contentType = "image/png";

/** Only prerendered slugs exist; anything else 404s without running at request time. */
export const dynamicParams = false;

export function generateStaticParams() {
  return isLabVisible() ? getLabPosts().map((p) => ({ slug: p.slug })) : [];
}

export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = getLabPost(slug);
  if (!post) return ogImage({ title: "Sanux Lab", footer: "Sanux Lab" });
  return ogImage({ title: post.title, subtitle: post.summary, footer: `Sanux Lab, ${post.author}` });
}
