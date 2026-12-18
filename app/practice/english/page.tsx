import Link from "next/link";
import { requireStudent } from "@/lib/guard";
import { ENGLISH, TENSE_VIDEOS } from "@/lib/english";
import VideoNote from "@/components/practice/VideoNote";
import { COURSE_LESSONS } from "@/lib/english-course";
import PracticeNav from "@/components/practice/PracticeNav";

export const dynamic = "force-dynamic";

export default async function EnglishLibrary() {
  const session = await requireStudent("/practice/english", ["english"]);

  return (
    <div className="wrap">
      <PracticeNav active="ENGLISH" session={session} />

      <div className="pr-head">
        <h1>English Trainer</h1>
        <span className="meta">{ENGLISH.length} trainers · Pioneer student material</span>
      </div>

      <div className="pr-note">
        Six levels, from A1 (beginner) to C2 (near-native). Start at the level that feels a little difficult, and move up once it feels comfortable.
        Each trainer opens full screen — use the <b>&larr; Back to English</b> button to come back here.
      </div>

      {/* the step-by-step grammar course comes first; the level trainers follow */}
      <div className="ln-first" style={{ marginTop: 18 }}>
        <div><b>English Grammar &amp; Vocabulary course:</b> {COURSE_LESSONS.length} lessons from the basics to IELTS Speaking, in order, with practice and progress saved.</div>
        <Link className="btn btn-coral" href="/practice/english/course" prefetch={false}>Open the course</Link>
      </div>

      <div className="pr-rows" style={{ marginTop: 18 }}>
        {ENGLISH.map((t) => (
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
              <Link className="btn btn-coral" href={`/practice/english/${t.id}`} prefetch={false}>
                Open
              </Link>
            </div>
          </div>
        ))}
      </div>

      <h2 style={{ fontFamily: "'Fraunces', serif", margin: "30px 0 6px" }}>Tenses: video lessons</h2>
      <p style={{ color: "var(--grey)", fontSize: "0.9rem", margin: "0 0 10px" }}>
        One short video for each tense. Each video also appears inside the trainer unit that teaches that tense.
      </p>
      <div style={{ display: "grid", gap: 10 }}>
        {TENSE_VIDEOS.map((v) => (
          <VideoNote key={v.url} url={v.url} label="▶ Watch"><b>{v.title}</b></VideoNote>
        ))}
      </div>
    </div>
  );
}
