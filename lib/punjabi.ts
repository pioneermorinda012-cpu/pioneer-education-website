/**
 * The Punjabi trainers (Pioneer Punjabi A1 first). Same pattern as
 * lib/french.ts: each is a self-contained page kept whole in content/punjabi
 * and served as it is, behind the student sign-in.
 * Adding a level is one line here plus its file.
 */
export type PunjabiItem = {
  id: string;
  file: string;
  title: string;
  blurb: string;
  tags: string[];
};

export const PUNJABI: PunjabiItem[] = [
  {
    id: "a1",
    file: "a1.html",
    title: "Pioneer Punjabi A1 \u2014 Punjabi A1 Trainer",
    blurb: "The full Punjabi A1 course for English speakers: 26 units from the Gurmukhi alphabet to verbs, numbers, time, food, town, health and hobbies. Gurmukhi with Roman spelling, grammar tables, flashcards, exercises, reading practice and a 40-question final test.",
    tags: ["Beginner", "A1"],
  },
];

export const punjabiItem = (id: string) => PUNJABI.find((p) => p.id === id) ?? null;
