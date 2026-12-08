/**
 * The PTE trainers.
 *
 * Each one is a self-contained page built for the institute (audio, timers and
 * marking all inside the file), so they are kept whole in content/pte and
 * served as they are, behind the same student sign-in as the rest of /practice.
 * The list lives here, not in the files, so adding a trainer is one line.
 */
export type PteItem = {
  id: string;
  file: string;
  title: string;
  blurb: string;
  tags: string[];
  /** needs the microphone (Speaking) — the page says so before a student opens it */
  mic?: boolean;
};

export const PTE: PteItem[] = [
  {
    id: "diagnostic",
    file: "diagnostic.html",
    title: "PTE Academic — Diagnostic Test",
    blurb: "Start here. A short test across all four skills that shows where you stand and which question types to work on first.",
    tags: ["All skills", "Start here"],
    mic: true,
  },
  {
    id: "pte-guide",
    file: "pte-guide.html",
    title: "PTE Syllabus & Beginner's Guide",
    blurb: "The full PTE Academic syllabus (all 22 question types, timings and how each is marked), golden rules and a step-by-step roadmap from beginner to high score.",
    tags: ["Guide", "All skills"],
  },
  {
    id: "pte-guide-speaking",
    file: "pte-guide-speaking.html",
    title: "Guide: Speaking, step by step",
    blurb: "How to answer every speaking task, with model answers, exam-style timers, voice recording and Repeat Sentence and Short Question drills.",
    tags: ["Guide", "Speaking"],
    mic: true,
  },
  {
    id: "pte-guide-writing",
    file: "pte-guide-writing.html",
    title: "Guide: Writing, step by step",
    blurb: "Summarize Written Text and Write Essay: the structures, model answers, timers and live word counters.",
    tags: ["Guide", "Writing"],
  },
  {
    id: "pte-guide-reading",
    file: "pte-guide-reading.html",
    title: "Guide: Reading, step by step",
    blurb: "The method for each reading task, practice items marked like the real test, and a collocation bank.",
    tags: ["Guide", "Reading"],
  },
  {
    id: "pte-guide-listening",
    file: "pte-guide-listening.html",
    title: "Guide: Listening, step by step",
    blurb: "The method for each listening task, with a 20-sentence Write from Dictation drill and Highlight Incorrect Words practice.",
    tags: ["Guide", "Listening"],
  },
  {
    id: "pte-guide-plan",
    file: "pte-guide-plan.html",
    title: "30-Day PTE Study Plan",
    blurb: "A daily routine and a 30-day plan for beginners, with ticks that save and a mock-test score log.",
    tags: ["Guide", "Plan"],
  },
  {
    id: "speaking-writing",
    file: "speaking-writing.html",
    title: "PTE Speaking & Writing Trainer",
    blurb: "Read Aloud, Repeat Sentence, Describe Image, Retell Lecture, Answer Short Question, Summarize Group Discussion, Respond to a Situation, Summarize Written Text and Write Essay.",
    tags: ["Speaking", "Writing"],
    mic: true,
  },
  {
    id: "reading",
    file: "reading.html",
    title: "PTE Reading Trainer",
    blurb: "Fill in the Blanks, Multiple Choice (single and multiple answers) and Re-order Paragraphs.",
    tags: ["Reading"],
  },
  {
    id: "listening",
    file: "listening.html",
    title: "PTE Listening Trainer",
    blurb: "Summarize Spoken Text, Multiple Choice, Fill in the Blanks, Highlight Correct Summary, Select Missing Word, Highlight Incorrect Words and Write from Dictation.",
    tags: ["Listening"],
  },
];

export const pteItem = (id: string) => PTE.find((p) => p.id === id) ?? null;
