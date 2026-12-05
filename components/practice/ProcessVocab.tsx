/* Process and cycle diagrams: the language to learn before writing one.
 * From the Pioneer "Process" handout — process vs cycle, linking devices for
 * the first, middle and last stages, and how to say what a stage is done
 * with — plus the verbs most process reports need. Shown open at the top of
 * the process-diagram list, and folded above each process question. Plain
 * <details>, so it needs no script. Uses the Task 2 vocabulary box styles. */

const FIRST = ["First,", "Firstly,", "First of all,", "In the first stage,", "At / In the beginning,"];
const FIRST_S = ["The first stage is when…", "The process begins / starts / commences when…", "The process begins with + noun"];
const MIDDLE = ["Next,", "Then", "After this / that,", "Following this / that,", "Afterwards,", "In the following stage,", "In the stage after / following this,", "In the stage that follows,", "During the next / second / third stage,"];
const MIDDLE_S = [
  "This is followed by + noun",
  "When / After / Once [stage A], [stage B].",
  "[Stage A]. When / Once this stage is complete, [stage B].",
  "[Stage A] before [stage B].",
  "Before [stage B], [stage A].",
  "[Stage A], after which [stage B].",
  "[Stage A], which is followed by + noun",
];
const LAST = ["Finally,", "Ultimately,", "Eventually,", "The last / final stage is when…", "The process ends when…", "The process ends with + noun", "[Stage A] before finally [stage B]."];

const VERBS: { w: string; m: string }[] = [
  { w: "is collected / delivered", m: "brought to the place where the process starts" },
  { w: "is stored", m: "kept somewhere until it is needed" },
  { w: "is crushed / ground", m: "broken into very small pieces or powder" },
  { w: "is mixed / combined with", m: "put together with another ingredient" },
  { w: "is heated / cooled", m: "made hot / made cold" },
  { w: "is filtered / purified", m: "made clean by removing what is not wanted" },
  { w: "is separated from", m: "taken apart from something else" },
  { w: "is transported to", m: "moved to another place" },
  { w: "is packed / sealed", m: "put into bags or boxes / closed tightly" },
  { w: "is converted into", m: "changed into something different" },
  { w: "hatches / emerges", m: "(life cycles) comes out of an egg / appears" },
  { w: "matures / migrates", m: "(life cycles) becomes adult / travels a long way" },
];

export default function ProcessVocab({ open = true }: { open?: boolean }) {
  return (
    <details className="tv" open={open}>
      <summary>
        <span className="tv-k">Before you write</span>
        <span className="tv-h">Process vocabulary: words for every stage</span>
        <span className="tv-s">Process or cycle, linking words for the first, middle and last stages, and the passive verbs a process needs.</span>
      </summary>

      <section>
        <h3>1 · Process or cycle?</h3>
        <p className="tv-p">
          <b>Process:</b> Stage 1 → Stage 2 → Stage 3. It has a clear start and end (making sugar, recycling, a university application).<br />
          <b>Cycle:</b> the last stage leads back to the first (a life cycle, the water cycle). End with: <i>“…and the process / cycle starts over again.”</i>
        </p>
        <p className="tv-p">In your overview, say <b>how many stages</b> there are, <b>where it begins</b> and <b>where it ends</b>.</p>
      </section>

      <section>
        <h3>2 · Linking devices</h3>
        <p className="tv-p"><b>The first stage</b></p>
        <ul className="tv-col">{FIRST.map((x) => <li key={x}>{x}</li>)}</ul>
        <ul className="tv-col">{FIRST_S.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="tv-p" style={{ marginTop: 10 }}><b>Middle stages</b></p>
        <ul className="tv-col">{MIDDLE.map((x) => <li key={x}>{x}</li>)}</ul>
        <ul className="tv-col">{MIDDLE_S.map((x) => <li key={x}>{x}</li>)}</ul>
        <p className="tv-p" style={{ marginTop: 10 }}><b>The last stage</b></p>
        <ul className="tv-col">{LAST.map((x) => <li key={x}>{x}</li>)}</ul>
      </section>

      <section>
        <h3>3 · Saying what a stage is done with</h3>
        <p className="tv-p">Do not use “by” for everything.</p>
        <p className="tv-p"><b>For tools:</b> using / through the use of / by means of… — <i>The mixture is cut into individual bricks using a wire cutter.</i></p>
        <p className="tv-p"><b>For ways and methods:</b> through / via / by means of… — <i>The oil is transferred to the refinery through a pipeline.</i></p>
      </section>

      <section>
        <h3>4 · Verbs for the stages</h3>
        <p className="tv-p">A man-made process uses the passive: <i>the cane <b>is crushed</b></i>, not <i>they crush the cane</i>. A natural life cycle uses active verbs: <i>the eggs <b>hatch</b></i>.</p>
        <dl className="tv-words">
          {VERBS.map((v) => <div key={v.w}><dt>{v.w}</dt><dd>{v.m}</dd></div>)}
        </dl>
      </section>
    </details>
  );
}
