import Link from "next/link";
import { requireStudent } from "@/lib/guard";
import { PUNJABI } from "@/lib/punjabi";
import PracticeNav from "@/components/practice/PracticeNav";

export const dynamic = "force-dynamic";

export default async function PunjabiLibrary() {
  const session = await requireStudent("/practice/punjabi", ["punjabi"]);

  return (
    <div className="wrap">
      <PracticeNav active="PUNJABI" session={session} />

      <div className="pr-head">
        <h1>Punjabi Trainer</h1>
        <span className="meta">{PUNJABI.length} {PUNJABI.length === 1 ? "trainer" : "trainers"} · Pioneer student material</span>
      </div>

      <div className="pr-note">
        Start with A1 if you are new to Punjabi: it begins with the Gurmukhi alphabet and the vowel signs. Roman spelling is shown beside every word.
        Each trainer opens full screen — use the <b>&larr; Back to Punjabi</b> button to come back here.
      </div>

      <div className="pr-rows" style={{ marginTop: 18 }}>
        {PUNJABI.map((t) => (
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
              <Link className="btn btn-coral" href={`/practice/punjabi/${t.id}`} prefetch={false}>
                Open
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
