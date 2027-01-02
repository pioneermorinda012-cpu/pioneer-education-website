import Link from "next/link";
import { requireStudent } from "@/lib/guard";
import { ITALIAN } from "@/lib/italian";
import PracticeNav from "@/components/practice/PracticeNav";

export const dynamic = "force-dynamic";

export default async function ItalianLibrary() {
  const session = await requireStudent("/practice/italian", ["italian"]);

  return (
    <div className="wrap">
      <PracticeNav active="ITALIAN" session={session} />

      <div className="pr-head">
        <h1>Italian Trainer</h1>
        <span className="meta">{ITALIAN.length} {ITALIAN.length === 1 ? "trainer" : "trainers"} · Pioneer student material</span>
      </div>

      <div className="pr-note">
        Start with A1 if you are new to Italian: it begins with the alphabet and the special sounds of c, g and sc.
        Each trainer opens full screen — use the <b>&larr; Back to Italian</b> button to come back here.
      </div>

      <div className="pr-rows" style={{ marginTop: 18 }}>
        {ITALIAN.map((t) => (
          <div className="pr-row" key={t.id}>
            <div>
              <div className="nm">{t.title}</div>
              <div style={{ fontSize: "0.86rem", color: "var(--grey)", margin: "4px 0 6px", lineHeight: 1.5 }}>
                {t.blurb}
              </div>
              <div className="fx">
                {t.tags.map((x) => <span key={x}>{x}</span>)}
              </div>
            </div>
            <span />
            <div className="go">
              <Link className="btn btn-coral" href={`/practice/italian/${t.id}`} prefetch={false}>
                Open
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
