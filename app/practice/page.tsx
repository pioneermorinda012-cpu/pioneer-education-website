import Link from "next/link";
import { cookies } from "next/headers";
import { getCatalogue, SKILLS, type SkillCode } from "@/lib/catalogue";
import { attemptsForStudent, attemptsReady } from "@/lib/attempts";
import { requireStudent } from "@/lib/guard";
import { allows, allowsPaper, homeFor, isLockedSet, SKILL_AREAS } from "@/lib/access";
import { redirect } from "next/navigation";
import PracticeNav from "@/components/practice/PracticeNav";
import { labItem, TASKS, LISTENING_EXTRAS, READING_EXTRAS } from "@/lib/labs";

export const dynamic = "force-dynamic";

export default async function PracticeHome({
  searchParams,
}: {
  searchParams: Promise<{ skill?: string }>;
}) {
  const { skill } = await searchParams;
  const active: SkillCode = (SKILLS.some((s) => s.code === skill) ? skill : "AL") as SkillCode;

  // Nothing is read, and nothing is rendered, until we know who is asking.
  const session = await requireStudent(`/practice?skill=${active}`);

  // Only the modules this login opens. Asked for one outside the course: say
  // so. Arrived with no choice made (straight after signing in): go to the
  // first module they do have.
  if (!allows(session, SKILL_AREAS[active])) {
    if (skill) redirect(`/practice/locked?from=${encodeURIComponent(`/practice?skill=${active}`)}`);
    redirect(homeFor(session));
  }

  const catalogue = await getCatalogue();
  const mine = catalogue.filter((t) => t.skill === active);

  // group into the sets they were published in
  const sets: { name: string; tests: typeof mine }[] = [];
  for (const t of mine) {
    const found = sets.find((s) => s.name === t.set);
    if (found) found.tests.push(t);
    else sets.push({ name: t.set, tests: [t] });
  }

  // What this student has already done, so a finished test says so.
  const best: Record<string, { band: number; tries: number; when: string }> = {};
  if (session && attemptsReady()) {
    try {
      for (const a of await attemptsForStudent(session.sid)) {
        const cur = best[a.test_id];
        const band = Number(a.band);
        if (!cur) best[a.test_id] = { band, tries: 1, when: a.submitted_at };
        else {
          cur.tries++;
          if (band > cur.band) cur.band = band;
          if (a.submitted_at > cur.when) cur.when = a.submitted_at;
        }
      }
    } catch { /* results are a nicety; never keep a student out of the library */ }
  }
  const doneCount = mine.filter((t) => best[t.id]).length;

  const label = SKILLS.find((s) => s.code === active)!.label;
  const ready = mine.filter((t) => t.keyed).length;

  const track = active === "GR" || active === "GL" ? "gt" : "ac";

  return (
    <div className="wrap" data-track={track}>
      <PracticeNav active={active} session={session} />

      <div className="pr-head">
        <h1>{label}</h1>
        <span className="meta">
          {mine.length} {mine.length === 1 ? "test" : "tests"}
          {ready < mine.length ? ` · ${ready} ready to mark` : ""}
        </span>
      </div>

      {/* Skills first: the lab for this section (Listening, or Reading for both modules) */}
      {(() => {
        const lab = labItem(active === "AL" || active === "GL" ? "listening" : "reading");
        return lab && (
          <div className="ln-first">
            <div><b>{lab.title}:</b> {lab.blurb}</div>
            <Link className="btn btn-coral" href={`/practice/lab/${lab.id}`} prefetch={false}>Open the {lab.title}</Link>
          </div>
        );
      })()}

      {/* One question type at a time. A student who keeps losing marks on, say,
          True / False / Not Given can drill that alone over nine passages
          instead of sitting a whole paper to meet it four times. */}
      {(active === "AR" || active === "GR") && (
        <section className="pr-set">
          <h2>Practise one question type</h2>
          <div className="pr-rows">
            {TASKS.map((t) => (
              <div className="pr-row" key={t.id}>
                <div>
                  <div className="nm">{t.title}</div>
                  <div className="fx">{t.blurb}</div>
                  <div className="fx">
                    <span>{t.count} questions</span>
                    <span>9 passages</span>
                    <span>marks itself</span>
                  </div>
                </div>
                <div className="go">
                  <Link className="btn btn-outline" href={`/practice/lab/${t.id}`} prefetch={false}>
                    Open
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Extra material for this section: a whole listening paper and the
          map questions, or the vocabulary that comes out of the reading
          papers. Beside the tests, not instead of them. */}
      {(() => {
        const extras =
          active === "AL" || active === "GL" ? LISTENING_EXTRAS :
          active === "AR" || active === "GR" ? READING_EXTRAS : [];
        return extras.length > 0 && (
          <section className="pr-set">
            <h2>More practice</h2>
            <div className="pr-rows">
              {extras.map((x) => (
                <div className="pr-row" key={x.id}>
                  <div>
                    <div className="nm">{x.title}</div>
                    <div className="fx">{x.blurb}</div>
                    <div className="fx">
                      <span>{x.count} questions</span>
                      <span>marks itself</span>
                    </div>
                  </div>
                  <div className="go">
                    <Link className="btn btn-outline" href={`/practice/lab/${x.id}`} prefetch={false}>
                      Open
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        );
      })()}

      {mine.length === 0 && (
        <div className="pr-note">
          No {label.toLowerCase()} tests yet. They will appear here as soon as they are added.
        </div>
      )}

      {sets.map((set) => (
        <section className="pr-set" key={set.name}>
          <h2>{set.name}</h2>
          <div className="pr-rows">
            {set.tests.map((t) => (
              <div className="pr-row" key={t.id}
                style={allowsPaper(session, t) ? undefined : { opacity: 0.62 }}>
                <div>
                  <div className="nm">
                    {label} — {t.label}
                    {isLockedSet(t.set) && session.role === "teacher" && (
                      /* The teacher opens every paper, so without this they
                         cannot tell which ones their students must be given
                         one at a time. */
                      <span style={{ marginLeft: 8, fontSize: "0.65rem", fontWeight: 700,
                        letterSpacing: "0.05em", textTransform: "uppercase",
                        background: "var(--coral-light)", color: "var(--coral-dark)",
                        padding: "2px 7px", borderRadius: 999, verticalAlign: 2 }}>
                        🔒 released one at a time
                      </span>
                    )}
                  </div>
                  <div className="fx">
                    <span>{t.total} questions</span>
                    <span>{t.minutes} minutes</span>
                    <span>
                      {t.sections} {t.mode === "listening" ? "parts" : "sections"}
                    </span>
                  </div>
                </div>
                <div>
                  {best[t.id] ? (
                    <span
                      className={"pr-band " + (best[t.id].band >= 7 ? "hi" : best[t.id].band >= 5.5 ? "mid" : "lo")}
                      title={`${best[t.id].tries} attempt${best[t.id].tries === 1 ? "" : "s"}`}
                    >
                      <span className="lb">done</span>{best[t.id].band.toFixed(1)}
                      {best[t.id].tries > 1 && <span className="lb">×{best[t.id].tries}</span>}
                    </span>
                  ) : !allowsPaper(session, t) ? (
                    <span className="pr-band none">Ask your teacher</span>
                  ) : (
                    <span className="pr-band none">{t.keyed ? "Not attempted" : "Not marked here"}</span>
                  )}
                </div>
                <div className="go">
                  {!allowsPaper(session, t) ? (
                    /* Held back by the teacher. The paper is listed so the
                       student knows it exists and can ask for it; it simply
                       has no way in until the teacher ticks it. */
                    <span className="btn btn-outline" aria-disabled="true"
                      style={{ opacity: 0.5, cursor: "not-allowed", pointerEvents: "none" }}>
                      🔒 Locked
                    </span>
                  ) : t.keyed ? (
                    <Link
                      className={best[t.id] ? "btn btn-outline" : "btn btn-coral"}
                      href={`/practice/test/${t.id}`}
                    >
                      {best[t.id] ? "Do it again" : "Start"}
                    </Link>
                  ) : (
                    /* No answer key yet is not a reason to lock the paper away.
                       A student can still sit it under the clock and take their
                       answer sheet to class; what they cannot get is a band
                       score, and the button says so rather than pretending. */
                    <Link className="btn btn-outline" href={`/practice/test/${t.id}`}>
                      Practise
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}

      {ready < mine.length && (
        <div className="pr-note">
          <b>Some papers are marked “Practise”.</b> The questions are ready and you can sit
          them under the clock, but their answer key is not on the site yet, so there is no
          band score — you get your answer sheet to mark against the book in class. They
          start scoring automatically the day the key is added.
        </div>
      )}
    </div>
  );
}
