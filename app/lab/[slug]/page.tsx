import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Mdx } from "@/components/Mdx";
import { JsonLd } from "@/components/JsonLd";
import { DraftNote } from "@/components/DraftNote";
import { getLabPost, getLabPosts, getShippableProducts, getSite, isLabVisible } from "@/services/content";
import { articleJsonLd } from "@/lib/structured-data";
import { siteUrl } from "@/lib/site-url";
import { formatDate } from "@/lib/dates";
import styles from "../lab.module.css";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return isLabVisible() ? getLabPosts().map((p) => ({ slug: p.slug })) : [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = getLabPost(slug);
  if (!post) return {};
  return {
    title: post.title,
    description: post.summary,
    alternates: { canonical: `/lab/${post.slug}` },
    authors: [{ name: post.author }],
    openGraph: { type: "article", title: post.title, description: post.summary, publishedTime: post.date, authors: [post.author] },
    robots: post.draft ? { index: false, follow: false } : undefined,
  };
}

export default async function LabArticle({ params }: Props) {
  const { slug } = await params;
  if (!isLabVisible()) notFound();
  const post = getLabPost(slug);
  if (!post) notFound();

  const products = getShippableProducts().filter((p) => post.products.includes(p.slug));

  return (
    <article className={`container ${styles.article}`}>
      <JsonLd data={articleJsonLd(post, `${siteUrl()}/lab/${post.slug}`, getSite())} />
      <header className={styles.articleHead}>
        <p className="meta">
          <Link href="/lab">Lab</Link>
        </p>
        <h1 className={styles.articleTitle}>{post.title}</h1>
        <p className="meta">
          {post.author}, <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.readingMinutes} min read
        </p>
        {post.draft ? <DraftNote>this article is a draft and won&apos;t appear in a production build.</DraftNote> : null}
      </header>
      <div className={`prose ${styles.articleBody}`}>
        <Mdx source={post.body} />
      </div>
      {products.length > 0 ? (
        <p className={styles.related}>
          Related:{" "}
          {products.map((p, i) => (
            <span key={p.slug}>
              {i > 0 ? (i === products.length - 1 ? " and " : ", ") : null}
              <Link href={`/products/${p.slug}`}>{p.name}</Link>
            </span>
          ))}
          .
        </p>
      ) : null}
    </article>
  );
}
