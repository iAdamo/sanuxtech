import { includeDrafts } from "@/services/content";

/**
 * A marker that only shows in `next dev` and draft previews, never in a
 * production build: it flags copy, prices or colours Adam hasn't signed off.
 * `pnpm launch:check` refuses to pass while any of them remain.
 */
export function DraftNote({ children }: { children: React.ReactNode }) {
  if (!includeDrafts()) return null;
  return (
    <p
      className="meta"
      style={{
        display: "inline-block",
        padding: "0.3rem 0.6rem",
        border: "1px dashed var(--status-beta)",
        color: "var(--status-beta)",
        borderRadius: "var(--radius-s)",
      }}
    >
      Draft: {children}
    </p>
  );
}
