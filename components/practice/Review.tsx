"use client";

/* What the student sees after the marking: the question, the passage it came
 * from, what they wrote, what was right, and — on request — why.
 *
 * Shared by the player (straight after submitting) and by the results page
 * (any earlier attempt, reopened), so a mistake can be worked through in class
 * a week later rather than only in the minute after the timer stops.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { coverageIn, rangeLabel } from "@/lib/coverage";
import { locateEvidence, flashTo, cssq, JUMP_EVENT, type EvMark, type Test } from "./Player";

export type MarkedQuestion = {
  n: string; correct: boolean; given: string; expected: string; type?: string;
  /** the line in the passage the paper points at — see lib/evidence */
  ev?: { s: number; t: string[]; k?: "exact" | "near" | "none" };
};

type Group = Test["sections"][number]["groups"][number];

/** Listening: what was said, line by line, with the answers marked. Sent by the
 * server with a marked result only — it contains every answer. */
export type Transcript = {
  sections: { lines: { at: number; p: (string | { q: string; t: string })[] }[] }[];
};
const clock = (t: number) =>
  `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`;
type Choice = { l: string; t: string };
type ReviewEntry = {
  si: number; title?: string; instr?: string; stem: string; covers: number[];
  /** the options the student was choosing between, so a bare "D" means something */
  choices?: Choice[];
};

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

const stripTags = (s: string) =>
  String(s).replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

/* The wording behind the letters. A review that says the answer was "D" and
 * stops there is no use: the student needs to see what D said, and what they
 * picked instead. Options come from the question, or the group, or the bank
 * printed above it — whichever the paper used. */
const SELF_EVIDENT = /^(TRUE|FALSE|YES|NO|NOT GIVEN)$/i;

function choicesOf(g: Group, q?: { opts?: Test["sections"][number]["groups"][number]["opts"] }): Choice[] | undefined {
  const opts = q?.opts ?? g.opts;
  const bank = g.bank?.length
    ? new Map(g.bank.map(([l, t]) => [l.toLowerCase(), t]))
    : null;

  if (opts?.length) {
    return opts.map((o, i) => {
      const l = typeof o === "object" ? o.l : LETTERS[i] ?? String(i + 1);
      const t = typeof o === "object" ? o.t : String(o);
      // A heading picker's options are bare numerals — "vii" and nothing else,
      // because the wording is in the bank printed above the question. Put the
      // two back together, or the review shows a letter and no lesson.
      if (t === l && !SELF_EVIDENT.test(l)) {
        const fromBank = bank?.get(l.toLowerCase());
        if (fromBank && fromBank !== l) return { l, t: fromBank };
      }
      return { l, t };
    });
  }
  if (g.bank?.length) return g.bank.map(([l, t]) => ({ l, t }));
  return undefined;
}

function reviewIndex(test: Test): Record<string, ReviewEntry> {
  const idx: Record<string, ReviewEntry> = {};
  test.sections.forEach((s, si) => {
    const cover = coverageIn(s);
    const put = (n: number, g: Group, stem: string, choices?: Choice[]) => {
      const covers = cover[n] ?? [n];
      // A three-mark task is one entry, filed under every number it covers.
      covers.forEach((c) => {
        idx[String(c)] = { si, title: g.title, instr: g.instr, stem, covers, choices };
      });
    };
    const fromText = (g: Group, t: string) => {
      for (const m of [...String(t).matchAll(/\{\{(\d+)[a-z]?\}\}/g)]) {
        const n = Number(m[1]);
        // the gap being asked about becomes a blank; its neighbours keep their numbers
        const shown = String(t).replace(/\{\{(\d+)[a-z]?\}\}/g, (_, d) =>
          Number(d) === n ? " _____ " : ` (${d}) `);
        // A gap filled from a word bank still has options behind it.
        put(n, g, stripTags(shown), g.bank?.length ? choicesOf(g) : undefined);
      }
    };
    for (const g of s.groups) {
      g.lines?.forEach((l) => fromText(g, typeof l === "object" ? l.t : l));
      g.table?.forEach((r) => r.forEach((c) => fromText(g, typeof c === "object" ? c.t : c)));
      g.questions?.forEach((q) => put(q.n, g, stripTags(q.stem), choicesOf(g, q)));
    }
  });
  return idx;
}


/* ---------- finding the answer in the passage, without asking anyone ----------
 *
 * For most of an IELTS reading paper the answer IS a phrase from the passage:
 * a gap fill, a short answer, a table or a diagram label is marked right only
 * if the student copied the wording out. So the answer can simply be looked up
 * where it came from — no model, no waiting, no cost, and it cannot be wrong.
 *
 * True/False and multiple choice have no such phrase; those still need the
 * explanation to point at the line. This covers everything else, which on a
 * typical paper is more than half of it.
 */
const NOT_A_PHRASE = /^(TRUE|FALSE|YES|NO|NOT GIVEN)$/i;
const JUST_A_LABEL = /^([A-Za-z]|[ivxlIVXL]+)$/;

function answerPhrases(expected: string): string[] {
  return expected
    // "(the) (tabloid) newspapers" — the optional words are not needed to find it
    .replace(/\([^)]*\)/g, " ")
    .split(/\s*\/\s*|\s*·\s*/)
    .map((s) => s.trim().replace(/[.,;:]+$/, ""))
    .filter((s) => s.length >= 4 && !NOT_A_PHRASE.test(s) && !JUST_A_LABEL.test(s))
    .sort((a, b) => b.length - a.length);
}

/** The letter answer of a "which paragraph…" or heading-match question. */
function answerLetter(expected: string): string | null {
  const s = expected.trim();
  return /^[A-Z]$/.test(s) ? s : null;
}

const flat = (p: NonNullable<Test["sections"][number]["passage"]>) =>
  p.paras.map((x) => (typeof x === "object" ? x.t : x)).join("\n")
    .replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").toLowerCase();

/* ---------- how the review is laid out ---------- */
type View = "stack" | "split" | "one";
const VIEW_KEY = "pec:review-view";
const VIEWS: [View, string, string][] = [
  ["split", "⬍ Split", "Passage beside the questions, each scrolling on its own — like the real computer test"],
  ["one", "① One at a time", "One question with its lines right there — nothing to scroll between"],
  ["stack", "▤ Stacked", "The passage above the questions, as before"],
];

export default function ReviewPanel({
  test, questions, Passage, transcript,
}: {
  test: Test;
  questions: MarkedQuestion[];
  /** listening only: the timed transcript, answers marked */
  transcript?: Transcript | null;
  /** the player's passage renderer, passed in so there is only one of them */
  Passage: (p: {
    passage: NonNullable<Test["sections"][number]["passage"]>;
    media: Record<string, string>;
    highlights?: { quote: string; label: string }[];
    paraMarks?: Record<string, string[]>;
    evidence?: EvMark[];
  }) => React.ReactElement;
}) {
  const [openPassage, setOpenPassage] = useState<number | null>(null);
  const [only, setOnly] = useState<"all" | "wrong">("wrong");

  /* How the review is laid out. Students told us the stacked view — passage in
   * a box ABOVE the questions — meant scrolling up, scrolling inside the box,
   * and scrolling back down for every single question. So they can choose:
   *
   *   split  the passage beside the questions, each scrolling on its own. This
   *          is how the real computer-delivered IELTS test looks, so the review
   *          now rehearses the screen they will sit in front of on test day.
   *   one    one question at a time with the lines that prove it right there,
   *          so there is nothing to scroll between at all.
   *   stack  what the review always did. Kept, because on a small phone one
   *          column of everything is still the easiest thing to read.
   *
   * The choice is remembered, so a student who prefers one of them is not
   * re-picking it after every paper. */
  const [view, setView] = useState<View>("stack");
  useEffect(() => {
    try {
      const v = window.localStorage.getItem(VIEW_KEY);
      if (v === "split" || v === "one" || v === "stack") setView(v);
    } catch { /* private browsing blocks storage; the default view is fine */ }
  }, []);
  const chooseView = (v: View) => {
    setView(v);
    try { window.localStorage.setItem(VIEW_KEY, v); } catch { /* not worth failing over */ }
  };
  /* Every sentence an explanation has quoted so far, tagged with the question
   * it answers. They build up rather than replacing each other: once a student
   * has been through a passage, the whole thing is marked up like a teacher's
   * copy, and the shape of where answers hide becomes visible. */
  const [marks, setMarks] = useState<Record<string, { si: number; quote: string }>>({});
  const showQuote = (si: number, label: string, quote: string | null, open = true) => {
    if (!quote) return;
    setMarks((m) => ({ ...m, [label]: { si, quote } }));
    if (open) setOpenPassage(si);
  };

  const idx = useMemo(() => reviewIndex(test), [test]);

  /* Listening review: the recording is unlocked once the paper is marked, so
   * any line can be heard again — the whole point of going back over it. */
  const replay = useRef<HTMLAudioElement>(null);
  const playAt = (t: number) => {
    const a = replay.current;
    if (!a) return;
    a.currentTime = Math.max(0, t - 1);
    void a.play().catch(() => {});
    a.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  const rightOf = useMemo(() => Object.fromEntries(questions.map((q) => [q.n, q.correct])), [questions]);
  // the moment in the recording each answer is given
  const answerAt = useMemo(() => {
    const at: Record<string, number> = {};
    transcript?.sections.forEach((sec) => sec.lines.forEach((l) => l.p.forEach((seg) => {
      if (typeof seg === "object" && at[seg.q] == null) at[seg.q] = l.at;
    })));
    return at;
  }, [transcript]);
  const audioSrc = test.audioId ? test.mediaUrls[test.audioId] : undefined;

  // One entry per task, not per mark: a question worth three marks is reviewed
  // once, under the range it covers, exactly as it was answered.
  const rows = useMemo(() => {
    const seen = new Set<string>();
    return questions.filter((q) => {
      const e = idx[q.n];
      const lead = e ? String(e.covers[0]) : q.n;
      if (seen.has(lead)) return false;
      seen.add(lead);
      return true;
    });
  }, [questions, idx]);

  const bySection = useMemo(() => {
    const out: { label: string; items: MarkedQuestion[] }[] =
      test.sections.map((s) => ({ label: s.label, items: [] }));
    for (const q of rows) out[idx[q.n]?.si ?? 0].items.push(q);
    return out;
  }, [rows, idx, test.sections]);

  const wrongCount = rows.filter((q) => !q.correct).length;
  const hasPassage = test.sections.some((s) => s.passage);

  /* Where each answer sits in its passage, worked out from the answer itself.
   * Done once when the review opens, so a student who opens a passage sees it
   * already marked up rather than having to ask question by question. */
  const found = useMemo(() => {
    const out: { si: number; label: string; quote: string }[] = [];
    const paras: { si: number; letter: string; label: string }[] = [];
    for (const q of rows) {
      // The paper already says where this one is; no need to go hunting.
      if (q.ev?.t?.length) continue;
      const e = idx[q.n];
      const si = e?.si ?? 0;
      const passage = test.sections[si]?.passage;
      if (!passage) continue;
      const label = e ? rangeLabel(e.covers) : q.n;
      const hay = flat(passage);
      const phrase = answerPhrases(q.expected).find((p) => hay.includes(p.toLowerCase()));
      if (phrase) { out.push({ si, label, quote: phrase }); continue; }
      const letter = answerLetter(q.expected);
      if (letter && passage.paras.some((p) => typeof p === "object" && p.l === letter)) {
        paras.push({ si, letter, label });
      }
    }
    return { out, paras };
  }, [rows, idx, test.sections]);

  /* The marks the paper was written with. Unlike everything below, these were
   * put there by the person who made the test, so they are exact and they exist
   * for every question — including the True/False and multiple choice ones,
   * where there is no answer phrase to go looking for. Green when the student
   * got it, red when they did not, which turns the passage into the marked-up
   * copy a teacher would hand back. */
  const authoredFor = (si: number): EvMark[] =>
    rows.flatMap((q) =>
      q.ev && q.ev.s === si
        ? q.ev.t.map((text) => ({
            label: idx[q.n] ? rangeLabel(idx[q.n].covers) : q.n,
            text,
            ok: q.correct,
            near: q.ev!.k === "near",
          }))
        : []);

  /* The other direction: a Q badge in the passage asking to be taken back to
   * its question. The filter usually has everything but the mistakes hidden, so
   * the row may not exist yet — drop the filter first, then scroll once React
   * has drawn it. */
  useEffect(() => {
    const onJump = (e: Event) => {
      const label = String((e as CustomEvent).detail ?? "");
      if (!label) return;
      setOnly("all");
      let tries = 0;
      const tick = () => {
        if (flashTo(`[data-qrow="${cssq(label)}"]`) || ++tries > 12) return;
        setTimeout(tick, 40);
      };
      setTimeout(tick, 40);
    };
    window.addEventListener(JUMP_EVENT, onJump);
    return () => window.removeEventListener(JUMP_EVENT, onJump);
  }, []);

  /* Take the student to the line, opening the passage first if it is shut.
   * One frame is not always enough for a long passage to lay out, so it tries
   * again briefly rather than scrolling to the wrong place. */
  const goToEvidence = (si: number, label: string) => {
    setOpenPassage(si);
    let tries = 0;
    const tick = () => {
      if (locateEvidence(label) || ++tries > 12) return;
      setTimeout(tick, 40);
    };
    setTimeout(tick, 40);
  };

  const highlightsFor = (si: number) => {
    const seen = new Set<string>();
    const all = [
      ...found.out.filter((f) => f.si === si).map((f) => ({ label: f.label, quote: f.quote })),
      ...Object.entries(marks).filter(([, v]) => v.si === si).map(([label, v]) => ({ label, quote: v.quote })),
    ];
    // an explained sentence wins over the bare phrase for the same question
    return all.reverse().filter((h) => !seen.has(h.label) && seen.add(h.label)).reverse();
  };
  const paraMarksFor = (si: number) => {
    const m: Record<string, string[]> = {};
    for (const p of found.paras.filter((x) => x.si === si)) (m[p.letter] ??= []).push(p.label);
    return m;
  };

  return (
    <div className="pr-rows" style={{ padding: 24, marginTop: 18, textAlign: "left" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 16 }}>
        <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: "1.2rem", color: "var(--navy)", flex: 1 }}>
          Review &amp; explanations
        </h2>
        <div style={{ display: "flex", border: "1.5px solid var(--coral)", borderRadius: 10, overflow: "hidden" }}>
          {([["wrong", `My ${wrongCount} mistake${wrongCount === 1 ? "" : "s"}`], ["all", "Every question"]] as const).map(([v, lbl]) => (
            <button key={v} type="button" onClick={() => setOnly(v)}
              style={{ padding: "8px 13px", border: "none", cursor: "pointer", fontFamily: "inherit",
                fontWeight: 700, fontSize: "0.8rem", minHeight: 40,
                background: only === v ? "var(--coral)" : "var(--paper)",
                color: only === v ? "#fff" : "var(--coral-dark)" }}>
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Only a paper with a passage can be split or shown one-at-a-time with
          its lines: a listening paper quotes the recording under each question
          already, so there is nothing to put beside it. */}
      {hasPassage && (
        <div className="rv-views" style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 14 }}>
          {VIEWS.map(([v, lbl, why]) => (
            <button key={v} type="button" onClick={() => chooseView(v)} title={why}
              aria-pressed={view === v}
              style={{ padding: "7px 12px", cursor: "pointer", fontFamily: "inherit", minHeight: 38,
                fontWeight: 700, fontSize: "0.78rem", borderRadius: 9,
                border: `1.5px solid ${view === v ? "var(--coral)" : "var(--grey-light)"}`,
                background: view === v ? "var(--coral-light)" : "var(--paper)",
                color: view === v ? "var(--coral-dark)" : "var(--navy)" }}>
              {lbl}
            </button>
          ))}
          <span className="rv-view-why" style={{ fontSize: "0.76rem", color: "var(--grey)",
            alignSelf: "center", lineHeight: 1.5 }}>
            {VIEWS.find(([v]) => v === view)?.[2]}
          </span>
        </div>
      )}

      {transcript && audioSrc && (
        <div style={{ background: "var(--coral-light)", border: "1px solid #F3D9C2", borderRadius: 12,
          padding: 12, marginBottom: 16 }}>
          <p style={{ fontWeight: 700, color: "var(--coral-dark)", fontSize: "0.84rem", margin: "0 0 8px" }}>
            🎧 The recording is unlocked now — pause, rewind, replay. Press ▶ beside any question or
            transcript line to hear exactly where the answer is given.
          </p>
          <audio ref={replay} controls preload="metadata" src={audioSrc} style={{ width: "100%", display: "block" }} />
        </div>
      )}

      {!wrongCount && only === "wrong" && (
        <p style={{ color: "#0F7A4D", fontWeight: 700 }}>
          Nothing to correct — every answer was right.
        </p>
      )}

      {hasPassage && view === "one" && (
        <FocusedReview rows={rows.filter((q) => only === "all" || !q.correct)}
          idx={idx} test={test} testId={test.id} answerAt={answerAt}
          onPlay={audioSrc ? playAt : undefined} />
      )}

      {hasPassage && view === "split" && (
        <SplitReview bySection={bySection} test={test} idx={idx} only={only}
          Passage={Passage} authoredFor={authoredFor} highlightsFor={highlightsFor}
          paraMarksFor={paraMarksFor} answerAt={answerAt} goToEvidence={goToEvidence}
          showQuote={showQuote} onPlay={audioSrc ? playAt : undefined} />
      )}

      {(view === "stack" || !hasPassage) && bySection.map((sec, si) => {
        const items = sec.items.filter((q) => only === "all" || !q.correct);
        const passage = test.sections[si].passage;
        if (!items.length) return null;
        const authored = authoredFor(si);
        // A paper that carries its own marks has nothing to fetch and nothing to
        // wait for, so the marked-up passage is simply open. Asking a student to
        // press a button first is a step between them and the thing they came
        // for. Papers without marks keep the button.
        const open = openPassage === si || (openPassage === null && authored.length > 0);
        return (
          <section key={sec.label} style={{ marginBottom: 26 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
              <h3 style={{ fontFamily: "'Fraunces',serif", color: "var(--coral-dark)", fontSize: "1.02rem" }}>
                {sec.label}{passage ? ` — ${passage.title}` : ""}
              </h3>
              {passage && (
                <button type="button" onClick={() => setOpenPassage(open ? -1 : si)}
                  style={{ border: "1.5px solid var(--grey-light)", background: "var(--paper)", cursor: "pointer",
                    borderRadius: 9, padding: "6px 11px", fontFamily: "inherit", fontWeight: 700,
                    fontSize: "0.76rem", color: "var(--navy)", minHeight: 36 }}>
                  {open ? "Hide passage"
                    : `📖 Read the passage${authored.length || highlightsFor(si).length || Object.keys(paraMarksFor(si)).length
                        ? " — answers marked" : ""}`}
                </button>
              )}
            </div>

            {passage && open && (
              <>
                {authored.length > 0 && (
                  <p style={{ fontSize: "0.78rem", color: "var(--grey)", margin: "0 0 8px", lineHeight: 1.7 }}>
                    The answers are marked in the passage —{" "}
                    <span style={{ background: "#DCF5E6", borderRadius: 4, padding: "1px 6px" }}>green</span>{" "}
                    you got right,{" "}
                    <span style={{ background: "#FDE2E2", borderRadius: 4, padding: "1px 6px" }}>red</span>{" "}
                    you did not. Tap a <b>Q</b> badge to go back to the question.
                    {authored.some((m) => m.near) && (
                      <>
                        {" "}A{" "}
                        <span style={{ borderBottom: "2px dashed var(--grey)", padding: "0 2px" }}>
                          dashed
                        </span>{" "}
                        mark is the closest line we could find rather than one a teacher
                        pointed at — read around it.
                      </>
                    )}
                  </p>
                )}
                <div style={{ maxHeight: 460, overflowY: "auto", marginBottom: 14 }}>
                  <Passage passage={passage} media={test.mediaUrls} evidence={authored}
                    highlights={highlightsFor(si)} paraMarks={paraMarksFor(si)} />
                </div>
              </>
            )}

            {transcript?.sections[si]?.lines.length ? (
              <TranscriptBlock lines={transcript.sections[si].lines} rightOf={rightOf}
                playAt={audioSrc ? playAt : undefined} />
            ) : null}

            {items.map((q) => {
              const e = idx[q.n];
              const label = e ? rangeLabel(e.covers) : q.n;
              const at = (e?.covers ?? [Number(q.n)]).map((c) => answerAt[String(c)]).find((x) => x != null);
              return (
                <ReviewRow key={q.n} q={q} entry={e} testId={test.id}
                  onPlay={at != null && audioSrc ? () => playAt(at) : undefined}
                  onLocate={q.ev?.t?.length && passage ? () => goToEvidence(si, label) : undefined}
                  heard={!passage && q.ev?.t?.length ? q.ev.t : undefined}
                  near={q.ev?.k === "near"}
                  noLine={q.ev?.k === "none"}
                  onQuote={(quote) => showQuote(si, label, quote)} />
              );
            })}
          </section>
        );
      })}
    </div>
  );
}

/* ---------- SPLIT: the passage beside the questions ----------
 *
 * One part at a time, exactly as the real computer-delivered IELTS test shows
 * it — Passage 1 and its questions, then Passage 2, and so on. Showing all
 * three passages at once would put the wrong text beside the questions being
 * read, which is the very problem this view exists to solve.
 *
 * On a laptop the two sit side by side, each with its own scrollbar, so the
 * passage does not move while the student works down the questions. On a phone
 * there is no room for two columns, so the passage becomes a panel pinned to
 * the bottom of the screen that can be pulled up or folded away — still always
 * reachable, still never scrolling off.
 */
function SplitReview({
  bySection, test, idx, only, Passage, authoredFor, highlightsFor, paraMarksFor,
  answerAt, goToEvidence, showQuote, onPlay,
}: {
  bySection: { label: string; items: MarkedQuestion[] }[];
  test: Test;
  idx: Record<string, ReviewEntry>;
  only: "all" | "wrong";
  Passage: (p: {
    passage: NonNullable<Test["sections"][number]["passage"]>;
    media: Record<string, string>;
    highlights?: { quote: string; label: string }[];
    paraMarks?: Record<string, string[]>;
    evidence?: EvMark[];
  }) => React.ReactElement;
  authoredFor: (si: number) => EvMark[];
  highlightsFor: (si: number) => { label: string; quote: string }[];
  paraMarksFor: (si: number) => Record<string, string[]>;
  answerAt: Record<string, number>;
  goToEvidence: (si: number, label: string) => void;
  showQuote: (si: number, label: string, quote: string | null, open?: boolean) => void;
  onPlay?: (t: number) => void;
}) {
  // Sections that still have something to show under the current filter.
  const live = bySection
    .map((sec, si) => ({ sec, si, items: sec.items.filter((q) => only === "all" || !q.correct) }))
    .filter((x) => x.items.length);

  const [part, setPart] = useState(0);
  // The filter can empty the part a student was on; fall back rather than
  // leaving them staring at a blank column.
  const cur = live[Math.min(part, live.length - 1)];
  // A folded panel on the phone, so a long question can be read without the
  // passage covering half of it.
  const [shut, setShut] = useState(false);

  if (!cur) return null;
  const passage = test.sections[cur.si].passage;

  return (
    <div>
      {live.length > 1 && (
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap", marginBottom: 12 }}>
          {live.map((x, i) => (
            <button key={x.sec.label} type="button" onClick={() => setPart(i)}
              style={{ padding: "7px 13px", cursor: "pointer", fontFamily: "inherit", minHeight: 38,
                fontWeight: 700, fontSize: "0.78rem", borderRadius: 9,
                border: `1.5px solid ${cur.si === x.si ? "var(--coral)" : "var(--grey-light)"}`,
                background: cur.si === x.si ? "var(--coral)" : "var(--paper)",
                color: cur.si === x.si ? "#fff" : "var(--navy)" }}>
              {x.sec.label}
              <span style={{ opacity: 0.75, fontWeight: 600 }}> · {x.items.length}</span>
            </button>
          ))}
        </div>
      )}

      <div className="rv-split">
        {passage && (
          <div className={`rv-split-passage${shut ? " is-shut" : ""}`}>
            <div className="rv-split-passage-head">
              <b style={{ fontFamily: "'Fraunces',serif", color: "var(--coral-dark)", fontSize: "0.9rem" }}>
                📖 {passage.title}
              </b>
              <button type="button" className="rv-fold" onClick={() => setShut((s) => !s)}
                aria-expanded={!shut}>
                {shut ? "▲ Show passage" : "▼ Hide"}
              </button>
            </div>
            <div className="rv-split-passage-body">
              <Passage passage={passage} media={test.mediaUrls}
                evidence={authoredFor(cur.si)} highlights={highlightsFor(cur.si)}
                paraMarks={paraMarksFor(cur.si)} />
            </div>
          </div>
        )}

        <div className="rv-split-qs">
          {cur.items.map((q) => {
            const e = idx[q.n];
            const label = e ? rangeLabel(e.covers) : q.n;
            const at = (e?.covers ?? [Number(q.n)]).map((c) => answerAt[String(c)]).find((x) => x != null);
            return (
              <ReviewRow key={q.n} q={q} entry={e} testId={test.id}
                onPlay={at != null && onPlay ? () => onPlay(at) : undefined}
                onLocate={q.ev?.t?.length && passage ? () => { setShut(false); goToEvidence(cur.si, label); } : undefined}
                near={q.ev?.k === "near"} noLine={q.ev?.k === "none"}
                onQuote={(quote) => showQuote(cur.si, label, quote, false)} />
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ---------- ONE AT A TIME: the question and its proof, nothing else ----------
 *
 * For the student who finds any scrolling between question and passage hard —
 * on a phone above all. The lines the paper points at are quoted directly under
 * the question, so the answer and the evidence for it are on screen together.
 * Arrow keys move through the questions, because a student going over forty of
 * them should not have to reach for the mouse forty times.
 */
function FocusedReview({
  rows, idx, test, testId, answerAt, onPlay,
}: {
  rows: MarkedQuestion[];
  idx: Record<string, ReviewEntry>;
  test: Test;
  testId: string;
  answerAt: Record<string, number>;
  onPlay?: (t: number) => void;
}) {
  const [i, setI] = useState(0);
  const at0 = Math.min(i, Math.max(0, rows.length - 1));
  const go = (d: number) => setI((x) => Math.max(0, Math.min(rows.length - 1, x + d)));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = document.activeElement;
      // not while someone is typing in a box
      if (el && /^(input|textarea|select)$/i.test(el.tagName)) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); go(-1); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [rows.length]);

  if (!rows.length) return null;
  const q = rows[at0];
  const e = idx[q.n];
  const label = e ? rangeLabel(e.covers) : q.n;
  const si = e?.si ?? 0;
  const at = (e?.covers ?? [Number(q.n)]).map((c) => answerAt[String(c)]).find((x) => x != null);
  const lines = q.ev?.t ?? [];
  const sectionLabel = test.sections[si]?.label ?? "";

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
        <span style={{ fontWeight: 800, color: "var(--navy)", fontSize: "0.86rem" }}>
          {at0 + 1} of {rows.length}
          {sectionLabel && <span style={{ color: "var(--grey)", fontWeight: 600 }}> · {sectionLabel}</span>}
        </span>
        <span style={{ flex: 1 }} />
        {/* A row of dots is a map of the paper: green where it went right, red
            where it did not, and any of them a tap away. */}
        <div style={{ display: "flex", gap: 3, flexWrap: "wrap", maxWidth: 360, justifyContent: "flex-end" }}>
          {rows.map((r, n) => (
            <button key={r.n} type="button" onClick={() => setI(n)}
              title={`Question ${idx[r.n] ? rangeLabel(idx[r.n].covers) : r.n}`}
              style={{ width: 13, height: 13, borderRadius: 4, cursor: "pointer", padding: 0,
                border: n === at0 ? "2px solid var(--navy)" : "1px solid transparent",
                background: r.correct ? "#8FD3AE" : "#F0A69A" }} />
          ))}
        </div>
      </div>

      <div style={{ border: "1px solid var(--grey-light)", borderRadius: 14, background: "var(--paper)",
        borderTop: `5px solid ${q.correct ? "#0F7A4D" : "#C2452F"}`, padding: "15px 16px" }}>
        <ReviewRow q={q} entry={e} testId={testId}
          onPlay={at != null && onPlay ? () => onPlay(at) : undefined}
          near={q.ev?.k === "near"} noLine={q.ev?.k === "none"}
          heard={!test.sections[si]?.passage && lines.length ? lines : undefined} />

        {/* The whole point of this view: the proof is here, not up the page. */}
        {test.sections[si]?.passage && lines.length > 0 && (
          <blockquote style={{ margin: "12px 0 0", fontSize: "0.88rem", lineHeight: 1.75,
            background: q.correct ? "#ECFAF1" : "#FDF1EF", borderRadius: 10, padding: "11px 14px",
            color: "var(--navy)", borderLeft: `4px solid ${q.correct ? "#0F7A4D" : "#C2452F"}` }}>
            <b style={{ display: "block", fontSize: "0.74rem", marginBottom: 5, color: "var(--grey)",
              textTransform: "uppercase", letterSpacing: "0.04em" }}>
              {q.ev?.k === "near" ? "Closest line in the passage" : "In the passage"}
            </b>
            {lines.map((line, n) => <span key={n} style={{ display: "block", marginBottom: 4 }}>“{line}”</span>)}
          </blockquote>
        )}
      </div>

      <div style={{ display: "flex", gap: 10, marginTop: 14, alignItems: "center" }}>
        <button type="button" onClick={() => go(-1)} disabled={at0 === 0}
          style={navBtn(at0 === 0)}>← Previous</button>
        <span style={{ flex: 1, textAlign: "center", fontSize: "0.74rem", color: "var(--grey)" }}>
          arrow keys work too
        </span>
        <button type="button" onClick={() => go(1)} disabled={at0 >= rows.length - 1}
          style={navBtn(at0 >= rows.length - 1)}>Next →</button>
      </div>
    </div>
  );
}

const navBtn = (off: boolean): React.CSSProperties => ({
  border: "1.5px solid var(--coral)", borderRadius: 10, padding: "10px 18px",
  background: off ? "var(--cream)" : "var(--coral)", color: off ? "var(--grey)" : "#fff",
  fontFamily: "inherit", fontWeight: 700, fontSize: "0.84rem", minHeight: 44,
  cursor: off ? "default" : "pointer", opacity: off ? 0.55 : 1,
});

/* ---------- one question in the review ---------- */
function ReviewRow({
  q, entry, testId, onQuote, onLocate, near, noLine, heard, onPlay,
}: {
  /** listening: play the recording from where this answer is given */
  onPlay?: () => void;
  q: MarkedQuestion; entry?: ReviewEntry; testId: string;
  onQuote?: (quote: string | null) => void;
  /** present when the paper says where this answer is; scrolls to it */
  onLocate?: () => void;
  /** the line was found by wording, not pointed at by a teacher */
  near?: boolean;
  /** NOT GIVEN — there is deliberately no line, and that is the lesson */
  noLine?: boolean;
  /** listening: the words in the recording that give the answer (no passage to pin) */
  heard?: string[];
}) {
  const label = entry ? rangeLabel(entry.covers) : q.n;
  return (
    <div data-qrow={label}
      style={{ border: "1px solid var(--grey-light)", borderLeft: `4px solid ${q.correct ? "#0F7A4D" : "#C2452F"}`,
      borderRadius: 11, padding: "12px 14px", marginBottom: 10, background: "var(--paper)" }}>
      <div style={{ display: "flex", gap: 10, alignItems: "flex-start", flexWrap: "wrap" }}>
        <span style={{ fontWeight: 800, color: "var(--coral-dark)", fontSize: "0.8rem",
          background: "var(--coral-light)", borderRadius: 11, padding: "3px 9px", flexShrink: 0 }}>
          {label}
        </span>
        <span style={{ flex: 1, minWidth: 200, fontSize: "0.92rem", lineHeight: 1.5 }}>
          {entry?.stem ?? "(question text unavailable)"}
        </span>
        {q.type && (
          <span style={{ fontSize: "0.7rem", color: "var(--grey)", background: "var(--gold-light)",
            borderRadius: 8, padding: "3px 8px", whiteSpace: "nowrap" }}>
            {q.type}
          </span>
        )}
      </div>

      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center",
        margin: "9px 0 0 4px", fontSize: "0.86rem" }}>
        <span>
          You wrote: <b style={{ color: q.correct ? "#0F7A4D" : "#A3251A" }}>{withWording(q.given, entry?.choices)}</b>
        </span>
        {/* The right answer sits next to the wrong one, not in a panel further
            down. A student comparing the two side by side is the whole review. */}
        <span style={{ color: "var(--grey)" }}>
          {q.correct ? "✔ " : "✔ Correct answer: "}
          <b style={{ color: "#0B5D3B" }}>{withWording(q.expected, entry?.choices)}</b>
        </span>
        <span style={{ flex: 1 }} />
        {onLocate && (
          <button type="button" onClick={onLocate}
            style={{ border: `1.5px ${near ? "dashed" : "solid"} var(--navy)`, background: "transparent",
              color: "var(--navy)", borderRadius: 9, padding: "5px 11px", cursor: "pointer",
              fontFamily: "inherit", fontWeight: 700, fontSize: "0.76rem", minHeight: 34,
              whiteSpace: "nowrap" }}>
            📍 {near ? `Q${label} — closest line` : `Q${label} in the passage`}
          </button>
        )}
      </div>

      {/* NOT GIVEN is the one answer with no sentence behind it, and saying
          nothing here is what makes students think the review is broken. The
          absence IS the explanation, so it is written down. */}
      {/* A listening paper has no passage to highlight, so the line from the
          recording is quoted under the question instead. */}
      {heard && (
        <blockquote style={{ margin: "10px 0 0 4px", fontSize: "0.86rem", lineHeight: 1.6,
          background: "var(--gold-light)", borderRadius: 9, padding: "9px 12px", color: "var(--navy)",
          borderLeft: "4px solid var(--coral)" }}>
          <b style={{ display: "block", fontSize: "0.74rem", marginBottom: 3 }}>🎧 In the recording:</b>
          {heard.map((line, i) => <span key={i} style={{ display: "block" }}>“{line}”</span>)}
          {onPlay && (
            <button type="button" onClick={onPlay}
              style={{ marginTop: 7, border: "1.5px solid var(--coral)", background: "var(--paper)",
                color: "var(--coral-dark)", borderRadius: 8, padding: "5px 11px", cursor: "pointer",
                fontFamily: "inherit", fontWeight: 700, fontSize: "0.76rem", minHeight: 32 }}>
              ▶ Hear this part
            </button>
          )}
        </blockquote>
      )}

      {noLine && (
        <p style={{ margin: "10px 0 0 4px", fontSize: "0.83rem", lineHeight: 1.6,
          background: "var(--gold-light)", borderRadius: 9, padding: "9px 12px", color: "var(--navy)" }}>
          <b>Nothing is highlighted, and that is the answer.</b> The passage never says
          this either way — no sentence confirms it and none contradicts it. That is
          exactly what <b>NOT GIVEN</b> means, and it is different from FALSE, where the
          passage says the opposite.
        </p>
      )}

      <Options entry={entry} q={q} />

      {/* Where the paper carries its own marks there is nothing to ask a model
          for: the line is already highlighted and one tap away. The button is
          kept for the older papers, which have no marks yet. */}
      {/* Explanations come only from the hand-authored evidence files. The old
          model-written "Explain this answer" button was slow, billed per question
          and failed in production, so a paper without evidence simply shows the
          correct answer until its evidence file is written. */}
    </div>
  );
}

/* ---------- the options, with the right one and the chosen one marked ----------
 *
 * The marker stores letters, because that is what the student submitted. On
 * its own a letter teaches nothing: "the answer was D" leaves them no wiser
 * than before. So the wording goes back beside it, with the correct option
 * marked and — when they picked one — their own choice marked too.
 *
 * A short list is shown whole, because the distractors are half the lesson. A
 * long one (a list of ten headings, a bank of words) would bury the answer, so
 * only the two lines that matter are shown.
 */
function letters(s: string): string[] {
  if (!s || s === "(blank)" || s === "—") return [];
  // "E — lunch", "C – Kim Peek": the letter is what comes before the dash. Reading
  // the whole string as the letter matched nothing, and on a long list that
  // left the review with no options at all.
  return s.split("(")[0].split(/[,/]/)
    .map((x) => x.split(/\s+[—–-]\s+/)[0].trim()).filter(Boolean);
}

/* "E" on its own teaches nothing; "E — lunch" does. Put the option's wording
 * beside each letter in an answer, when the paper has wording to give. */
function withWording(s: string, choices?: Choice[]): string {
  if (!choices?.length || !s || /\s[—–]\s/.test(s)) return s;
  const ls = letters(s);
  if (!ls.length || ls.some((l) => l.length > 4)) return s;
  const text = ls.map((l) => {
    const c = choices.find((x) => x.l.toLowerCase() === l.toLowerCase());
    return c && c.t && c.t !== c.l ? `${c.l} — ${c.t}` : null;
  });
  if (text.some((t) => t === null)) return s;
  const tail = s.includes("(") ? " " + s.slice(s.indexOf("(")) : "";
  return text.join(" · ") + tail;
}

function Options({ entry, q }: { entry?: ReviewEntry; q: MarkedQuestion }) {
  const all = entry?.choices;
  if (!all?.length) return null;

  const want = letters(q.expected).map((x) => x.toLowerCase());
  const got = letters(q.given).map((x) => x.toLowerCase());
  if (!want.length) return null;

  const isRight = (c: Choice) => want.includes(c.l.toLowerCase());
  const isMine = (c: Choice) => got.includes(c.l.toLowerCase());
  // Up to eight options (A–H) are shown whole: the distractors are half the lesson.
  const shown = all.length <= 8 ? all : all.filter((c) => isRight(c) || isMine(c));
  if (!shown.length) return null;

  return (
    <div style={{ display: "grid", gap: 4, margin: "10px 0 0 4px" }}>
      {all.length > 8 && (
        <p style={{ margin: "0 0 2px", fontSize: "0.76rem", color: "var(--grey)" }}>
          From the list of {all.length}:
        </p>
      )}
      {shown.map((c) => {
        const right = isRight(c), mine = isMine(c);
        return (
          <div key={c.l}
            style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: "0.85rem",
              lineHeight: 1.45, padding: "6px 9px", borderRadius: 8,
              background: right ? "#E8F5EE" : mine ? "#FBE9E7" : "transparent",
              color: right ? "#0B5D3B" : mine ? "#8E2016" : "var(--navy)" }}>
            <b style={{ flexShrink: 0, minWidth: 18 }}>{c.l}</b>
            <span style={{ flex: 1 }}>{c.t === c.l ? "" : c.t}</span>
            {right && <b style={{ flexShrink: 0, fontSize: "0.74rem" }}>✓ correct</b>}
            {!right && mine && <b style={{ flexShrink: 0, fontSize: "0.74rem" }}>✗ you chose this</b>}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- the explanation, written once and then remembered ----------
 *
 * Laid out the way an IELTS teacher marks: the words in the question beside
 * the words in the passage that carry the same meaning, then a note joining
 * them. Seeing that "plastic filament" in the question is "the plastic
 * filament during printing" in the passage is the whole skill — a paragraph of
 * prose hides it, two columns show it.
 */

const Q_MARK: React.CSSProperties = {
  background: "#CFEBD8", borderRadius: 3, padding: "1px 4px", fontWeight: 700,
};
const P_MARK: React.CSSProperties = {
  background: "#FFE38A", borderRadius: 3, padding: "1px 4px",
};

type Pair = { question: string; passage: string };
type Explained = { pairs?: Pair[]; sentence?: string; note?: string; text?: string };

export function Explain({
  testId, n, onQuote,
}: {
  testId: string; n: number;
  /** hands the panel the sentence to light up in the passage */
  onQuote?: (quote: string | null) => void;
}) {
  const [state, setState] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [data, setData] = useState<Explained | null>(null);
  const [error, setError] = useState("");
  const [detail, setDetail] = useState("");
  const [quote, setQuote] = useState<string | null>(null);

  const ask = async () => {
    if (state === "loading") return;
    if (state === "done") { onQuote?.(quote); return; }
    setState("loading");
    try {
      const res = await fetch("/api/practice/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ testId, n }),
      });
      const d = await res.json();
      if (!res.ok) { setDetail(String(d.detail ?? "")); throw new Error(d.error ?? "Could not write an explanation."); }
      setData(d);
      const q = d.quote ? String(d.quote) : null;
      setQuote(q);
      onQuote?.(q);
      setState("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not write an explanation.");
      setState("error");
    }
  };

  if (state === "idle") {
    return (
      <button type="button" onClick={() => void ask()}
        style={{ marginTop: 10, border: "1.5px solid var(--coral)", background: "var(--paper)",
          color: "var(--coral-dark)", borderRadius: 9, padding: "7px 13px", cursor: "pointer",
          fontFamily: "inherit", fontWeight: 700, fontSize: "0.79rem", minHeight: 38 }}>
        💡 Explain this answer
      </button>
    );
  }

  if (state === "loading") {
    return (
      <div style={{ marginTop: 10, background: "var(--gold-light)", borderRadius: 10,
        padding: "12px 14px", fontSize: "0.87rem", color: "var(--navy)" }}>
        Working through the passage…
      </div>
    );
  }

  if (state === "error") {
    return (
      <div style={{ marginTop: 10, background: "#FBE9E7", borderRadius: 10, padding: "12px 14px",
        fontSize: "0.87rem", color: "#A3251A" }}>
        {error}
        {detail && (
          // The reason, small and out of the way. A student ignores it; the
          // teacher can read it out down the phone instead of guessing.
          <span style={{ display: "block", marginTop: 5, fontSize: "0.76rem", opacity: 0.85 }}>
            {detail}
          </span>
        )}
      </div>
    );
  }

  const pairs = (data?.pairs ?? []).filter((p) => p.question);
  const note = data?.note ?? data?.text ?? "";

  return (
    <div style={{ marginTop: 10, border: "1px solid var(--grey-light)", borderRadius: 10,
      overflow: "hidden", fontSize: "0.87rem", lineHeight: 1.6 }}>

      {pairs.length > 0 && (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#EDE6D6" }}>
              <th style={{ textAlign: "left", padding: "8px 11px", fontSize: "0.8rem",
                color: "var(--navy)", width: "42%", borderRight: "1px solid var(--grey-light)" }}>
                Keywords in the question
              </th>
              <th style={{ textAlign: "left", padding: "8px 11px", fontSize: "0.8rem", color: "var(--navy)" }}>
                The same idea in the passage
              </th>
            </tr>
          </thead>
          <tbody>
            {pairs.map((p, i) => (
              <tr key={i} style={{ borderTop: "1px solid var(--grey-light)" }}>
                <td style={{ padding: "9px 11px", verticalAlign: "top",
                  borderRight: "1px solid var(--grey-light)" }}>
                  <span style={Q_MARK}>{p.question}</span>
                </td>
                <td style={{ padding: "9px 11px", verticalAlign: "top" }}>
                  {p.passage
                    ? <span style={P_MARK}>{p.passage}</span>
                    : <span style={{ color: "var(--grey)", fontStyle: "italic" }}>
                        not stated in these words
                      </span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {note && (
        <div style={{ padding: "11px 13px", borderTop: pairs.length ? "1px solid var(--grey-light)" : undefined,
          background: "var(--paper)" }}>
          <b style={{ display: "block", marginBottom: 4, color: "var(--navy)" }}>Note</b>
          <span style={{ color: "var(--navy)" }}>{note}</span>
        </div>
      )}

      {quote && onQuote && (
        <div style={{ padding: "9px 13px", borderTop: "1px solid var(--grey-light)",
          background: "var(--gold-light)" }}>
          <button type="button" onClick={() => onQuote(quote)}
            style={{ border: "1.5px solid var(--navy)", background: "transparent", color: "var(--navy)",
              borderRadius: 9, padding: "6px 11px", cursor: "pointer", fontFamily: "inherit",
              fontWeight: 700, fontSize: "0.76rem", minHeight: 36 }}>
            📍 Show me this line in the passage
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------- top ten on this test ---------- */
type Board = { name: string; raw: number; total: number; band: number; seconds: number | null; me?: boolean };

const mmss = (t: number) =>
  `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;

export function Leaderboard({ testId, band }: { testId: string; band?: number }) {
  const [rows, setRows] = useState<Board[] | null>(null);

  useEffect(() => {
    let alive = true;
    fetch(`/api/practice/leaderboard?testId=${encodeURIComponent(testId)}`)
      .then((r) => (r.ok ? r.json() : { rows: [] }))
      .then((d) => { if (alive) setRows(Array.isArray(d.rows) ? d.rows : []); })
      .catch(() => { if (alive) setRows([]); });
    return () => { alive = false; };
  }, [testId]);

  if (!rows || !rows.length) return null;
  const medal = ["🥇", "🥈", "🥉"];

  return (
    <div className="pr-rows" style={{ padding: 22, marginTop: 18, textAlign: "left" }}>
      <h2 style={{ fontFamily: "'Fraunces',serif", fontSize: "1.1rem", color: "var(--navy)", marginBottom: 4 }}>
        🏆 Top scores on this test
      </h2>
      <p style={{ color: "var(--grey)", fontSize: "0.8rem", marginBottom: 12 }}>
        Each student&rsquo;s best attempt.{band != null ? ` You scored band ${band}.` : ""}
      </p>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.86rem" }}>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i} style={{ background: r.me ? "var(--coral-light)" : undefined }}>
                <td style={{ padding: "8px 6px", width: 34, textAlign: "center" }}>{medal[i] ?? i + 1}</td>
                <td style={{ padding: "8px 6px", fontWeight: r.me ? 800 : 600 }}>
                  {r.name}{r.me ? " (you)" : ""}
                </td>
                <td className="mono" style={{ padding: "8px 6px", textAlign: "right", whiteSpace: "nowrap" }}>
                  {r.raw}/{r.total}
                </td>
                <td className="mono" style={{ padding: "8px 6px", textAlign: "right", fontWeight: 800,
                  color: "var(--coral-dark)", whiteSpace: "nowrap" }}>
                  {r.band}
                </td>
                <td className="mono" style={{ padding: "8px 6px", textAlign: "right", color: "var(--grey)",
                  whiteSpace: "nowrap" }}>
                  {r.seconds != null ? mmss(r.seconds) : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}


/* ---------- the transcript of one section, answers marked ----------
 *
 * Green where the student got the answer, red where they did not, with the
 * question number on each mark — the listening equivalent of the marked-up
 * reading passage. Closed at first so the page stays short; one tap opens it.
 */
function TranscriptBlock({ lines, rightOf, playAt }: {
  lines: Transcript["sections"][number]["lines"];
  rightOf: Record<string, boolean>;
  playAt?: (t: number) => void;
}) {
  return (
    <details style={{ margin: "0 0 14px", border: "1px solid var(--grey-light)", borderRadius: 11,
      background: "var(--paper)" }}>
      <summary style={{ cursor: "pointer", padding: "10px 13px", fontWeight: 700, fontSize: "0.84rem",
        color: "var(--navy)" }}>
        📜 Transcript — every answer highlighted{playAt ? " (tap ▶ to hear a line)" : ""}
      </summary>
      <div style={{ maxHeight: 460, overflowY: "auto", padding: "4px 13px 12px", fontSize: "0.88rem", lineHeight: 1.7 }}>
        {lines.map((l, i) => (
          <p key={i} style={{ margin: "0 0 8px", display: "flex", gap: 8, alignItems: "flex-start" }}>
            {playAt ? (
              <button type="button" onClick={() => playAt(l.at)} title="Play from here"
                style={{ flexShrink: 0, border: "none", background: "var(--coral-light)", color: "var(--coral-dark)",
                  borderRadius: 6, padding: "1px 7px", cursor: "pointer", fontFamily: "inherit",
                  fontWeight: 700, fontSize: "0.72rem", fontVariantNumeric: "tabular-nums", marginTop: 3 }}>
                ▶ {clock(l.at)}
              </button>
            ) : (
              <span style={{ flexShrink: 0, color: "var(--grey)", fontSize: "0.72rem", marginTop: 3 }}>{clock(l.at)}</span>
            )}
            <span>
              {l.p.map((seg, j) => typeof seg === "string" ? <span key={j}>{seg}</span> : (
                <mark key={j} style={{
                  background: rightOf[seg.q] === false ? "#FDE2E2" : "#DCF5E6",
                  boxShadow: `inset 0 -2px 0 ${rightOf[seg.q] === false ? "#C2452F" : "#0F7A4D"}`,
                  borderRadius: 3, padding: "1px 3px", color: "inherit" }}>
                  <sup style={{ fontSize: "0.62rem", fontWeight: 800, color: "#fff",
                    background: rightOf[seg.q] === false ? "#C2452F" : "#0F7A4D",
                    borderRadius: 5, padding: "0 4px", marginRight: 3 }}>Q{seg.q}</sup>
                  {seg.t}
                </mark>
              ))}
            </span>
          </p>
        ))}
      </div>
    </details>
  );
}
