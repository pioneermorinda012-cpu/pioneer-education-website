"use client";

import { useState } from "react";

/**
 * The words worth keeping, shown once a paper has been submitted — below the
 * band score and the answer review, so the student sees the result first.
 *
 * A paper carries them as an optional block in its JSON:
 *
 *   "vocab": {
 *     "title": "Useful words from this test",
 *     "note":  "Read these now, while the passages are fresh.",
 *     "items": [ { "w": "Embryo", "d": "an animal that is developing ..." } ]
 *   }
 *
 * A paper without one renders nothing, so every paper written before this
 * existed is unaffected.
 */

export type VocabItem = { w: string; d: string };
export type VocabBlock = { title?: string; note?: string; items: VocabItem[] };

export default function VocabReview({ vocab }: { vocab?: VocabBlock | null }) {
  /* the hook runs before any early return, or React sees the hook count
     change between a paper that has words and one that does not */
  const [hidden, setHidden] = useState(false);

  const items = vocab?.items?.filter((i) => i && i.w && i.d) ?? [];
  if (items.length === 0) return null;

  return (
    <div className="pr-rows" style={{ padding: 24, marginTop: 18 }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12,
        alignItems: "baseline", justifyContent: "space-between", marginBottom: 14 }}>
        <div>
          <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: "1.25rem",
            color: "var(--navy)", margin: 0 }}>
            {vocab?.title ?? "Useful words from this test"}
          </h2>
          {vocab?.note ? (
            <p style={{ color: "var(--grey)", fontSize: "0.85rem", margin: "4px 0 0" }}>
              {vocab.note}
            </p>
          ) : null}
        </div>
        <button className="btn btn-outline" type="button" onClick={() => setHidden((v) => !v)}>
          {hidden ? "Show the meanings" : "Hide the meanings"}
        </button>
      </div>

      <div style={{ display: "grid", gap: 10,
        gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
        {items.map((item, i) => (
          <div key={`${item.w}-${i}`}
            style={{ background: "var(--coral-light)", borderRadius: 12, padding: "11px 14px",
              textAlign: "left" }}>
            <div style={{ fontWeight: 700, color: "var(--coral-dark)" }}>{item.w}</div>
            {hidden ? (
              <div style={{ color: "var(--grey)", fontSize: "0.8rem", marginTop: 2 }}>
                can you say what it means?
              </div>
            ) : (
              <div style={{ color: "var(--ink)", fontSize: "0.85rem", marginTop: 2 }}>
                {item.d}
              </div>
            )}
          </div>
        ))}
      </div>

      <p style={{ color: "var(--grey)", fontSize: "0.78rem", margin: "14px 0 0" }}>
        {items.length} word{items.length === 1 ? "" : "s"} · hide the meanings and test
        yourself before you leave this page.
      </p>
    </div>
  );
}
