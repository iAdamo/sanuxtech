"use client";

/**
 * Last resort, for an error in the root layout itself. It replaces the whole
 * document, so it carries its own minimal styles and no site components.
 */
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#ffffff", color: "#101218" }}>
        <main style={{ maxWidth: "36rem", margin: "0 auto", padding: "4rem 1.25rem" }}>
          <h1 style={{ fontSize: "2rem", lineHeight: 1.1, margin: "0 0 1rem" }}>Sanux is having trouble</h1>
          <p style={{ lineHeight: 1.55, margin: "0 0 1.5rem" }}>The site didn&apos;t load. Please try again in a moment.</p>
          <button
            type="button"
            onClick={reset}
            style={{
              font: "inherit",
              fontWeight: 600,
              minHeight: "2.875rem",
              padding: "0 1.25rem",
              border: 0,
              borderRadius: 999,
              background: "#1f2c7a",
              color: "#ffffff",
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
