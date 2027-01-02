/**
 * The English trainers (A1 to C2 — complete courses with Hindi and
 * Punjabi translations). Each is a self-contained page of its own, so they
 * are kept whole in content/english and served as they are, behind the same
 * student sign-in as the rest of /practice.
 * The list lives here, not in the files, so adding a trainer is one line.
 */
export type EnglishItem = {
  id: string;
  file: string;
  title: string;
  blurb: string;
  tags: string[];
};

export const ENGLISH: EnglishItem[] = [
  {
    id: "a1",
    file: "a1.html",
    title: "English A1 Trainer",
    blurb: "Complete beginner English course with Hindi and Punjabi translations. Works offline.",
    tags: ["Beginner", "A1"],
  },
  {
    id: "a2",
    file: "a2.html",
    title: "English A2 Trainer",
    blurb: "Elementary English course with Hindi and Punjabi translations. Works offline.",
    tags: ["Elementary", "A2"],
  },
  {
    id: "b1",
    file: "b1.html",
    title: "English B1 Trainer",
    blurb: "Intermediate English course in 19 units, with Hindi and Punjabi translations. Works offline.",
    tags: ["Intermediate", "B1"],
  },
  {
    id: "b2",
    file: "b2.html",
    title: "English B2 Trainer",
    blurb: "Upper-intermediate English course in 17 units, with Hindi and Punjabi translations. Works offline.",
    tags: ["Upper-intermediate", "B2"],
  },
  {
    id: "c1",
    file: "c1.html",
    title: "English C1 Trainer",
    blurb: "Advanced English course in 15 units, with Hindi and Punjabi translations. Works offline.",
    tags: ["Advanced", "C1"],
  },
  {
    id: "c2",
    file: "c2.html",
    title: "English C2 Trainer",
    blurb: "Proficiency English course in 13 units, with Hindi and Punjabi translations. Works offline.",
    tags: ["Proficiency", "C2"],
  },
  {
    id: "common-errors",
    file: "common-errors.html",
    title: "Common Errors in English",
    blurb: "The mistakes that cost marks in nouns, pronouns and adjectives — 442 sentences over 26 rules, each with the correction, the reason behind it, and a quiz.",
    tags: ["Grammar", "All levels"],
  },
  {
    id: "future-forms",
    file: "future-forms.html",
    title: "Future Forms — will, going to and the rest",
    blurb: "Ten units on will, going to, the present forms and future time clauses — 154 marked items, with the reason behind every answer and a thirty-question test.",
    tags: ["Grammar", "All levels"],
  },
  {
    id: "power-vocabulary",
    file: "power-vocabulary.html",
    title: "30-Day Power Vocabulary",
    blurb: "240 advanced words over 30 days \u2014 meaning, German equivalent and example for each, with 16 practice questions a day and a 30-question final challenge.",
    tags: ["Vocabulary", "B2\u2013C2"],
  },
  {
    id: "advanced-tests",
    file: "advanced-tests.html",
    title: "Advanced English Tests (C1)",
    blurb: "13 original advanced tests in one place \u2014 collocations, linking words, vocabulary, synonyms, conditionals, phrasal verbs, reading and cloze, word formation, reported speech, tenses, and education and crime vocabulary. Every answer is explained, with scoring and retry.",
    tags: ["Grammar", "Vocabulary", "Advanced test", "C1"],
  },
];

export const englishItem = (id: string) => ENGLISH.find((p) => p.id === id) ?? null;

/** Pioneer video lessons on the English tenses, in teaching order. Shown on
 *  the English page, and each one also inside the trainer unit (A1–B2) and
 *  course lesson that teaches that tense. */
export const TENSE_VIDEOS: { title: string; url: string }[] = [
  { title: "Present Simple", url: "https://youtu.be/-YfAPgsJmtg" },
  { title: "Present Continuous", url: "https://youtu.be/VLj7OXvqJ68" },
  { title: "Present Perfect", url: "https://youtu.be/8R4z9JrU3IA" },
  { title: "Present Perfect Continuous", url: "https://youtu.be/CTOMBSybGRI" },
  { title: "Past Simple", url: "https://youtu.be/D1MtbZIETZc" },
  { title: "Past Continuous", url: "https://youtu.be/EItNi6bex00" },
  { title: "Past Perfect", url: "https://youtu.be/eClxV0s_SIA" },
  { title: "Past Perfect Continuous", url: "https://youtu.be/_Ke1_8RyTxk" },
  { title: "Future Simple", url: "https://youtu.be/tew3In_jPVI" },
  { title: "Future Continuous", url: "https://youtu.be/-Qw38RT1FsA" },
];
