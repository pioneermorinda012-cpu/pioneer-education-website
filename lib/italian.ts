/**
 * The Italian trainers (Pioneer Italian A1 first). Same pattern as
 * lib/french.ts: each is a self-contained page kept whole in content/italian
 * and served as it is, behind the student sign-in.
 * Adding a level is one line here plus its file.
 */
export type ItalianItem = {
  id: string;
  file: string;
  title: string;
  blurb: string;
  tags: string[];
};

export const ITALIAN: ItalianItem[] = [
  {
    id: "a1",
    file: "a1.html",
    title: "Pioneer Italian A1 \u2014 Italian A1 Trainer",
    blurb: "Italian from the first letter: the alphabet and special sounds, greetings and introductions, numbers 1\u201320 and family. Pronunciation guides, flashcards, practice and a final test.",
    tags: ["Beginner", "A1"],
  },
];

export const italianItem = (id: string) => ITALIAN.find((p) => p.id === id) ?? null;
