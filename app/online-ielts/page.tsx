/* /online-ielts — the page for someone searching "online IELTS classes"
 * rather than for Pioneer by name.
 *
 * Every fact here comes from app/data/courses.ts or from what the site
 * already says publicly. The fee is read from the course data through the
 * same priceFrom() the course pages use, so it cannot quote a figure the
 * site does not show, and the full fee table stays in one place —
 * /courses/ielts — instead of being copied here to go stale.
 */
import Link from "next/link";
import type { Metadata } from "next";
import SiteNav from "../../components/SiteNav";
import { priceFrom } from "@/components/CourseJsonLd";
import { getCourse } from "../data/courses";

const SITE = "https://www.pioneermorinda.com";
const PAGE_URL = `${SITE}/online-ielts`;
const ORG_ID = `${SITE}/#organization`;
const WHATSAPP_DISPLAY = "+91 73802 61308";
const wa =
  "https://wa.me/917380261308?text=" +
  encodeURIComponent("Hi Pioneer Education, I'd like a free demo class for online IELTS.");

export const metadata: Metadata = {
  title: "Online IELTS Classes, Live — Pioneer Education Morinda",
  description:
    "Live online IELTS classes from Pioneer Education Morinda for school students, college students and working adults. All four modules, a mock test every Friday, at most 10 per batch. First demo class free.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "Online IELTS Classes, Live — Pioneer Education Morinda",
    description:
      "Join live IELTS classes from your phone or laptop. Academic and General Training, Friday mock tests, small batches, first demo class free.",
    url: PAGE_URL,
    siteName: "Pioneer Education Center",
    type: "website",
  },
};

const FAQS = [
  {
    q: "Can I join from another city?",
    a: "Yes. The live online classes are open to students across India — you join from your phone or laptop, and you are in the same batch as everyone else, not watching a recording.",
  },
  {
    q: "Are the online classes live or recorded?",
    a: "Group and 1-to-1 classes are live with a teacher, so you can ask questions and have your speaking corrected on the spot. The self-study plan is different: it gives you the material and the recorded lectures to work through at your own pace.",
  },
  {
    q: "Do you teach both Academic and General Training online?",
    a: "Yes. The core skills are the same, and we tailor Reading and Writing Task 1 practice to the version you are taking — Academic for university admission, General Training for PR and work visas.",
  },
  {
    q: "How long does online IELTS preparation take?",
    a: "Most students prepare in 6 to 10 weeks, depending on their starting level and the band they need.",
  },
  {
    q: "I am working. Can I fit classes around my job?",
    a: "Yes. Classes run 4 to 5 hours a day on weekdays, and there are evening batches for working students. Tell us your working hours on WhatsApp and we will put you in a batch that fits.",
  },
  {
    q: "Is there a free demo class?",
    a: `Yes — your first demo class is always free, with no payment and no commitment. Message us on WhatsApp at ${WHATSAPP_DISPLAY} to book it.`,
  },
  {
    q: "How can I check my writing between classes?",
    a: "Use the free IELTS Writing Analyzer on this site. It gives a band score and has timers for Academic and General Training, Task 1 and Task 2.",
  },
];

export default function OnlineIeltsPage() {
  const course = getCourse("ielts");
  const from = priceFrom("ielts");
  const fromText = from ? `₹${from.toLocaleString("en-IN")} per month` : "fees on request";

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      "@id": `${PAGE_URL}#course`,
      name: "Online IELTS Classes (Academic and General Training)",
      description:
        "Live online IELTS preparation from Pioneer Education covering Listening, Reading, Writing and Speaking for Academic and General Training, with a mock test every Friday and written feedback. At most 10 students per batch. Most students prepare in 6 to 10 weeks.",
      url: PAGE_URL,
      inLanguage: "en",
      educationalLevel: "Beginner to Advanced",
      teaches: ["IELTS Listening", "IELTS Reading", "IELTS Writing Task 1 and Task 2", "IELTS Speaking"],
      audience: {
        "@type": "EducationalAudience",
        audienceType: "School students, college students, working adults and people applying to study or work abroad",
      },
      // Points at the organisation app/layout.tsx already publishes on every
      // page. Repeating it here under a second name would tell Google there
      // are two institutes.
      provider: { "@id": ORG_ID },
      ...(from
        ? {
            offers: {
              "@type": "Offer",
              category: "Paid",
              price: from,
              priceCurrency: "INR",
              description: `From ${fromText}. Self-study, live group class (at most 10 students) or 1-to-1 plans for 1 or 3 months. First demo class free.`,
              url: `${SITE}/courses/ielts#fees`,
            },
          }
        : {}),
      hasCourseInstance: [
        {
          "@type": "CourseInstance",
          courseMode: "Online",
          courseSchedule: {
            "@type": "Schedule",
            repeatFrequency: "Weekly",
            byDay: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
          },
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "@id": `${PAGE_URL}#faq`,
      mainEntity: FAQS.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE },
        { "@type": "ListItem", position: 2, name: "Online IELTS Classes", item: PAGE_URL },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteNav ctaHref={wa} />

      <section style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="eyebrow">Live online · Anywhere in India</div>
          <h1 style={{ fontFamily: "Fraunces, serif", fontSize: "2.6rem", fontWeight: 600, color: "var(--navy)", lineHeight: 1.15, marginBottom: "18px" }}>
            Online IELTS classes, live with a teacher.
          </h1>
          <p style={{ fontSize: "1.1rem", color: "var(--grey)", maxWidth: "660px" }}>
            Join from your phone or laptop, wherever you live. Same teachers, same batches of at most 10 students, same
            mock test every Friday as our classroom in Prem Nagar, Morinda — you just don&apos;t have to travel to it.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "26px" }}>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-coral">Book a Free Demo on WhatsApp</a>
            <Link href="/admission?course=ielts" className="btn btn-outline">Apply for Admission</Link>
          </div>
          <p style={{ fontSize: "0.9rem", color: "var(--grey)", marginTop: "16px" }}>
            Academic and General Training · All four modules · At most 10 per batch · First demo class free
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Who It&apos;s For</div>
            <h2>Built for people who can&apos;t get to a classroom.</h2>
          </div>
          <ul style={{ maxWidth: "720px", color: "var(--grey)", fontSize: "1rem", lineHeight: 1.75, paddingLeft: "20px" }}>
            <li><strong style={{ color: "var(--navy)" }}>School students</strong> in Class 11 and 12 planning to study abroad after school.</li>
            <li><strong style={{ color: "var(--navy)" }}>College students and graduates</strong> applying to universities abroad, who need IELTS Academic.</li>
            <li><strong style={{ color: "var(--navy)" }}>Working adults</strong> who need a band score for PR or a work visa, and can only study in the evening.</li>
            <li><strong style={{ color: "var(--navy)" }}>Students outside Morinda</strong> who want a teacher who knows where Punjabi- and Hindi-speaking students lose marks.</li>
            <li><strong style={{ color: "var(--navy)" }}>Anyone who missed their band before</strong> and wants to find out exactly where the marks went.</li>
          </ul>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">How It Works</div>
            <h2>From your first message to your test day.</h2>
          </div>
          <ol style={{ maxWidth: "720px", color: "var(--grey)", fontSize: "1rem", lineHeight: 1.75, paddingLeft: "20px" }}>
            <li>Message us on WhatsApp at {WHATSAPP_DISPLAY} and book your free demo class.</li>
            <li>We check your level, your target band and your exam date, and put you in the right batch.</li>
            <li>Join the live video class at your batch time. Classes run 4 to 5 hours a day on weekdays, with evening batches for working students.</li>
            <li>Every Friday there is a full mock test, marked with written feedback from an instructor, so you can see your progress week by week.</li>
            <li>
              Between classes, practise with the free{" "}
              <Link href="/writing-analyzer" style={{ color: "var(--coral)", fontWeight: 600 }}>IELTS Writing Analyzer</Link>,
              the <Link href="/practice" style={{ color: "var(--coral)", fontWeight: 600 }}>practice tests</Link>, and the Pioneer Education app.
            </li>
          </ol>
          <p style={{ color: "var(--grey)", maxWidth: "720px", marginTop: "14px" }}>
            <strong style={{ color: "var(--navy)" }}>All you need:</strong> a phone or laptop, a steady connection,
            earphones with a mic, and somewhere quiet for speaking practice.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">What&apos;s Covered</div>
            <h2>All four modules, nothing skipped.</h2>
          </div>
          <div style={{ display: "grid", gap: "14px", maxWidth: "760px" }}>
            {course?.modules.map((m) => (
              <div key={m.title} style={{ background: "var(--paper)", border: "1px solid rgba(17,17,17,0.08)", borderRadius: "14px", padding: "20px" }}>
                <div style={{ fontWeight: 700, fontSize: "0.98rem", color: "var(--navy)", marginBottom: "8px" }}>{m.title}</div>
                <div style={{ fontSize: "0.92rem", color: "var(--grey)", lineHeight: 1.6 }}>{m.desc}</div>
              </div>
            ))}
          </div>
          <p style={{ color: "var(--grey)", maxWidth: "720px", marginTop: "16px" }}>
            Grammar is explained in Punjabi where it helps, and the course is built around the mistakes Punjabi- and
            Hindi-speaking students make most often. Most students prepare in 6 to 10 weeks.
          </p>
        </div>
      </section>

      <section id="fees">
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Plans &amp; Fees</div>
            <h2>Online costs the same as the classroom.</h2>
          </div>
          <p style={{ color: "var(--grey)", maxWidth: "720px" }}>
            Online IELTS starts from <strong style={{ color: "var(--navy)" }}>{fromText}</strong>. Choose self-study with
            material access, a live group class of at most 10, or 1-to-1 coaching, for 1 month or 3 months — the 3-month
            plans work out cheaper. First demo class free, 20% sibling discount, and refer and earn up to ₹500.
          </p>
          <p style={{ marginTop: "18px" }}>
            <Link href="/courses/ielts#fees" className="btn btn-outline">See every plan and price</Link>
          </p>
        </div>
      </section>

      <section id="faq">
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Common Questions</div>
            <h2>Online IELTS FAQ</h2>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "14px", maxWidth: "760px" }}>
            {FAQS.map((f) => (
              <div key={f.q} style={{ background: "var(--paper)", border: "1px solid rgba(17,17,17,0.08)", borderRadius: "14px", padding: "20px" }}>
                <div style={{ fontWeight: 700, fontSize: "0.98rem", color: "var(--navy)", marginBottom: "8px" }}>{f.q}</div>
                <div style={{ fontSize: "0.92rem", color: "var(--grey)", lineHeight: 1.6 }}>{f.a}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="wrap">
          <div className="final-cta">
            <h2>Start with a free demo class.</h2>
            <p>Send your city, the band you need and your exam date. We&apos;ll suggest the right batch.</p>
            <div className="btns">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-coral">Message Us on WhatsApp</a>
              <Link href="/courses/ielts" className="btn" style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.3)" }}>See the Full IELTS Course</Link>
            </div>
          </div>
        </div>
      </section>

      <footer>
        <div className="wrap footer-bottom">
          <div>© 2026 Pioneer Education Center. All rights reserved.</div>
          <Link href="/" style={{ color: "var(--coral)", fontWeight: 700 }}>← Back to homepage</Link>
        </div>
      </footer>
    </>
  );
}
