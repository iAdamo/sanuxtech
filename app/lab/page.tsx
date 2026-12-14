import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/PageHeader";
import { getLabPosts, isLabVisible } from "@/services/content";
import { formatDate } from "@/lib/dates";
import styles from "./lab.module.css";

export const metadata: Metadata = {
  title: "Lab",
  description: "Notes from Sanux on what we build and how: product decisions, build logs and technical write-ups.",
  alternates: { canonical: "/lab" },
};

/** AC-11. Hidden (404, no nav link) until it has real articles behind it (Q-06). */
export default function LabIndex() {
  if (!isLabVisible()) notFound();
  const posts = getLabPosts();
  return (
    <>
      <PageHeader title="Lab" lead="What we build and how we build it. Written by the people doing the work." />
      <section className="container" style={{ paddingBottom: "var(--section)" }} aria-label="Articles">
        <ul className={styles.list} role="list">
          {posts.map((post) => (
            <li key={post.slug} className={styles.item}>
              <p className="meta">
                <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.readingMinutes} min read
                {post.draft ? ", draft" : ""}
              </p>
              <h2 className={styles.title}>
                <Link href={`/lab/${post.slug}`}>{post.title}</Link>
              </h2>
              <p className={styles.summary}>{post.summary}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
