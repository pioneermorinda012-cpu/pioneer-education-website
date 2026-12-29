/* Structured data for each course page: Course + FAQPage + BreadcrumbList.
 *
 * Used in app/courses/[slug]/page.tsx as <CourseJsonLd slug={slug} />.
 *
 * The name, the FAQs and the price are READ FROM app/data/courses.ts, never
 * repeated here. A fee that is edited there must not keep telling Google the
 * old one, and an FAQ answer shown to a student must not differ from the
 * answer in the markup — Google treats that as a mismatch. Only the things
 * the course data does not carry are written here: the search-facing name and
 * description, the level, and what the course teaches.
 */
import { COURSES, getCourse } from "@/app/data/courses";

const SITE = "https://www.pioneermorinda.com";
const ORG_ID = `${SITE}/#organization`;

type Seo = {
  /** The heading a search result should show — longer than the site's own nav label. */
  name: string;
  description: string;
  educationalLevel: string;
  teaches: string[];
};

const SEO: Record<string, Seo> = {
  ielts: {
    name: "IELTS Coaching in Morinda",
    description:
      "IELTS Academic and General Training preparation covering Listening, Reading, Writing and Speaking, with a mock test every Friday and written feedback. Most students prepare in 6–10 weeks. Classes 4–5 hours daily, maximum 10 students per batch, in Morinda or live online.",
    educationalLevel: "Beginner to Advanced",
    teaches: ["IELTS Listening", "IELTS Reading", "IELTS Writing Task 1 and Task 2", "IELTS Speaking"],
  },
  pte: {
    name: "PTE Coaching in Morinda",
    description:
      "PTE Academic preparation covering every task type in Speaking, Writing, Reading and Listening, with templates and timed practice on the real test interface. Typically 3–6 weeks. Maximum 10 students per batch, in Morinda or live online.",
    educationalLevel: "Intermediate",
    teaches: ["PTE Speaking and Writing", "PTE Reading", "PTE Listening", "PTE exam strategy"],
  },
  "spoken-english": {
    name: "Spoken English Classes in Morinda",
    description:
      "Spoken English from beginner to advanced for people who understand English but freeze when they speak: grammar in context, 250+ everyday words and idioms, pronunciation for Punjabi speakers, and real conversation practice for interviews, phone calls and work. In Morinda or live online.",
    educationalLevel: "Beginner to Advanced",
    teaches: [
      "English speaking fluency",
      "English grammar",
      "English vocabulary and idioms",
      "English pronunciation",
      "Interview English",
    ],
  },
  german: {
    name: "German Language Course A1–B1 in Morinda",
    description:
      "German from zero to B1, the level most study and work visas require (including Ausbildung and skilled worker routes), with Goethe-Institut format practice tests and grammar explained in Punjabi where it helps. Typically 6–9 months in total. In Morinda or live online.",
    educationalLevel: "Beginner (A1) to Intermediate (B1)",
    teaches: ["German A1", "German A2", "German B1", "Goethe-Institut exam preparation"],
  },
  french: {
    name: "French Language Course A1–B1 (DELF) in Morinda",
    description:
      "French from the very first sound, built for the DELF exam, for students heading to Canada, France or Europe. 21 online units with audio, an AI tutor for writing and role-plays, and a full DELF A1 mock exam. A1 in about 2–3 months; A2 and B1 to follow.",
    educationalLevel: "Beginner (A1)",
    teaches: ["French A1", "French pronunciation", "DELF A1 exam preparation"],
  },
};

/** The "From ₹X/month" the site itself advertises: the cheapest plan a student
 *  can actually buy, as a monthly figure. Same arithmetic the homepage fee
 *  cards and PlanPicker use — a three-month plan divided by three — so the
 *  markup can never quote a price the page does not show. */
export function priceFrom(slug: string): number | null {
  const course = getCourse(slug);
  if (!course) return null;
  const monthly = course.plans
    .filter((p) => typeof p.price === "number" && p.price > 0 && !p.comingSoon)
    .map((p) => (p.term === "3m" ? Math.round(p.price! / 3) : p.price!));
  return monthly.length ? Math.min(...monthly) : null;
}

export function courseJsonLd(slug: string) {
  const seo = SEO[slug];
  const course = getCourse(slug);
  if (!seo || !course) return null;

  const url = `${SITE}/courses/${slug}`;
  const from = priceFrom(slug);
  const priceText = from
    ? `From ₹${from.toLocaleString("en-IN")} per month`
    : "Fees on request";

  const blocks: Record<string, unknown>[] = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      "@id": `${url}#course`,
      name: seo.name,
      description: seo.description,
      url,
      inLanguage: "en",
      educationalLevel: seo.educationalLevel,
      teaches: seo.teaches,
      provider: { "@id": ORG_ID },
      ...(from
        ? {
            offers: {
              "@type": "Offer",
              category: "Paid",
              price: from,
              priceCurrency: "INR",
              description: `${priceText}. Self-study, live group class (max 10) or 1-to-1 plans for 1 or 3 months. First demo class free.`,
              url: `${url}#fees`,
            },
          }
        : {}),
      hasCourseInstance: [
        {
          "@type": "CourseInstance",
          courseMode: "Onsite",
          location: {
            "@type": "Place",
            name: "Pioneer Education Center",
            address:
              "1st Floor, Kalsi Cafe, Opp. Khalsa Girls College, Prem Nagar, Morinda 140101, Punjab, India",
          },
          courseSchedule: {
            "@type": "Schedule",
            repeatFrequency: "Daily",
            byDay: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
          },
        },
        {
          "@type": "CourseInstance",
          courseMode: "Online",
          courseSchedule: { "@type": "Schedule", repeatFrequency: "Daily" },
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Courses", item: `${SITE}/#courses` },
        { "@type": "ListItem", position: 3, name: seo.name, item: url },
      ],
    },
  ];

  // Only claim an FAQPage when the page really shows those questions and
  // answers, which it does straight from this same array.
  if (course.faqs.length) {
    blocks.splice(1, 0, {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${url}#faq`,
      mainEntity: course.faqs.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
  }

  return blocks;
}

/** Every course the site has must have SEO copy here, or its page would ship
 *  with no structured data at all and nobody would notice. */
export const COURSES_MISSING_SEO = COURSES.filter((c) => !SEO[c.slug]).map((c) => c.slug);

export default function CourseJsonLd({ slug }: { slug: string }) {
  const data = courseJsonLd(slug);
  if (!data) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
