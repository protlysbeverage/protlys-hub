"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect, useMemo } from "react";

export default function GlobalError({ error, reset }) {
  const details = useMemo(() => ({
    message: error?.message || "No error.message was provided by the runtime.",
    stack: typeof error?.stack === "string" ? error.stack.split("\n").slice(0, 10).join("\n") : "No stack trace was provided."
  }), [error]);

  useEffect(() => {
    if (!error) return;
    Sentry.withScope(scope => {
      scope.setTag("surface", "protlys-global-error-boundary");
      scope.setContext("runtime_error", {
        message: details.message,
        stack_first_10_lines: details.stack,
        href: typeof window !== "undefined" ? window.location.href : "server",
        userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "unknown"
      });
      Sentry.captureException(error);
    });
  }, [error, details]);

  return (
    <html lang="en">
      <head><meta name="theme-color" content="#F7F8F6" /><meta name="color-scheme" content="light" /></head>
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, background: "#F7F8F6", color: "#111", fontFamily: "Arial, sans-serif" }}>
        <main style={{ width: "min(100%, 420px)", padding: 26, borderRadius: 20, background: "#fff", border: "1px solid #D9DDD8" }}>
          <h1 style={{ fontSize: 21, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ color: "#62685f", fontSize: 14, lineHeight: 1.5, margin: "0 0 16px" }}>The app encountered an error. Your account and saved progress have not been cleared.</p>
          <button onClick={() => reset()} style={{ border: 0, borderRadius: 999, padding: "11px 20px", background: "#2d794f", color: "#FFFFFF", fontWeight: 800, cursor: "pointer" }}>Retry</button>
          <details style={{ marginTop: 18, borderTop: "1px solid #D9DDD8", paddingTop: 12 }}>
            <summary style={{ cursor: "pointer", fontWeight: 700 }}>Details</summary>
            <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>Error message</p>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 12, color: "#9b2525" }}>{details.message}</pre>
            <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 6 }}>First 10 stack lines</p>
            <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", fontSize: 11, color: "#444" }}>{details.stack}</pre>
          </details>
        </main>
      </body>
    </html>
  );
}
