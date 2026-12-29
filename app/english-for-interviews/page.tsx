/* /english-for-interviews — the page for someone searching "English for job
 * interviews" or "interview English classes", not for Pioneer by name.
 *
 * Interview practice is part of the Spoken English course, so this page is a
 * way in to that course, not a separate product. The fee comes from
 * app/data/courses.ts through priceFrom(), the same figure the Spoken English
 * page shows.
 */
import Link from "next/link";
import type { Metadata } from "next";
import SiteNav from "../../components/SiteNav";
import { priceFrom } from "@/components/CourseJsonLd";

const SITE = "https://www.pioneermorinda.com";
const PAGE_URL = `${SITE}/english-for-interviews`;
const ORG_ID = `${SITE}/#organization`;
const WHATSAPP_DISPLAY = "+91 73802 61308";
const wa =
  "https://wa.me/917380261308?text=" +
  encodeURIComponent("Hi Pioneer Education, I'd like a free demo class for English for job interviews.");

export const metadata: Metadata = {
  title: "English for Job Interviews, Online or in Morinda — Pioneer Education",
  description:
    "Spoken English and live interview practice for freshers, job changers and people going abroad. Online from anywhere in India or in our Morinda classroom. Grammar explained in Punjabi where it helps. First demo class free.",
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: "English for Job Interviews, Online or in Morinda — Pioneer Education",
    description:
      "Practise answering interview questions in clear English with a teacher. Online from anywhere in India, or in Prem Nagar, Morinda. First demo class free.",
    url: PAGE_URL,
    siteName: "Pioneer Education Center",
    type: "website",
  },
};

const FAQS = [
  {
    q: "I understand English but I freeze in interviews. Will this help?",
    a: "That is exactly who it is for. The work is on the habit of translating from Punjabi or Hindi in your head, which is what makes the pause before you answer — so your answers come out faster and sound more natural.",
  },
  {
    q: "Can I practise interview English online?",
    a: "Yes. You can join the live class from your phone or laptop anywhere in India, or come to the classroom in Prem Nagar, Morinda. Both are the same course with the same teacher.",
  },
  {
    q: "Do you do mock interviews?",
    a: "Yes. Interview questions are practised live with your teacher rather than read off a script, and you get feedback on what you said and on how you said it.",
  },
  {
    q: "I'm a fresher with no work experience. What do I talk about?",
    a: "Your studies, your projects, part-time work, and the things you are good at. Your teacher helps you turn them into short, clear examples you can use in any interview.",
  },
  {
    q: "Is this the same as IELTS preparation?",
    a: "No. IELTS is preparation for an exam score; this is everyday confidence for interviews and work. Plenty of students do both, and we teach IELTS online as well.",
  },
  {
    q: "My interview is soon. How long do I need?",
    a: "Start as early as you can. Plans run for 1 month or 3 months, and if your interview is close, a 1-to-1 plan lets you spend the whole time on just what you need.",
  },
  {
    q: "Is there a free demo class?",
    a: `Yes — your first demo class is always free, with no payment and no commitment. Message us on WhatsApp at ${WHATSAPP_DISPLAY} to book it.`,
  },
];

export default function EnglishForInterviewsPage() {
  const from = priceFrom("spoken-english");
  const fromText = from ? `₹${from.toLocaleString("en-IN")} per month` : "fees on request";

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Course",
      "@id": `${PAGE_URL}#course`,
      name: "English for Job Interviews (Online and in Morinda)",
      description:
        "Spoken English and live interview practice from Pioneer Education for freshers, job changers, working adults and people going abroad. Covers introducing yourself, the questions that come up in every interview, grammar in context, pronunciation for Punjabi speakers, and phone and workplace English. Online across India or in Morinda.",
      url: PAGE_URL,
      inLanguage: "en",
      educationalLevel: "Beginner to Advanced",
      teaches: ["Job interview English", "English speaking fluency", "English pronunciation", "Workplace English"],
      audience: {
        "@type": "EducationalAudience",
        audienceType: "Freshers, job changers, working adults and people going abroad for work or study",
      },
      provider: { "@id": ORG_ID },
      ...(from
        ? {
            offers: {
              "@type": "Offer",
              category: "Paid",
              price: from,
              priceCurrency: "INR",
              description: `Part of the Spoken English course, from ${fromText}. Self-study, live group class or 1-to-1 plans for 1 or 3 months. First demo class free.`,
              url: `${SITE}/courses/spoken-english#fees`,
            },
          }
        : {}),
      hasCourseInstance: [
        { "@type": "CourseInstance", courseMode: "Online" },
        {
          "@type": "CourseInstance",
          courseMode: "Onsite",
          location: {
            "@type": "Place",
            name: "Pioneer Education Center",
            address: "1st Floor, Kalsi Cafe, Opp. Khalsa Girls College, Prem Nagar, Morinda 140101, Punjab, India",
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
        { "@type": "ListItem", position: 2, name: "English for Job Interviews", item: PAGE_URL },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <SiteNav ctaHref={wa} />

      <section style={{ paddingBottom: 0 }}>
        <div className="wrap">
          <div className="eyebrow">Online across India · Or in Morinda</div>
          <h1 style={{ fontFamily: "Fraunces, serif", fontSize: "2.6rem", fontWeight: 600, color: "var(--navy)", lineHeight: 1.15, marginBottom: "18px" }}>
            English for job interviews.
          </h1>
          <p style={{ fontSize: "1.1rem", color: "var(--grey)", maxWidth: "660px" }}>
            Practise answering real interview questions out loud, with a teacher who corrects you. Stop translating in
            your head, stop losing the answer you knew — and walk in able to say it.
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", marginTop: "26px" }}>
            <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-coral">Book a Free Demo on WhatsApp</a>
            <Link href="/admission?course=spoken-english" className="btn btn-outline">Apply for Admission</Link>
          </div>
          <p style={{ fontSize: "0.9rem", color: "var(--grey)", marginTop: "16px" }}>
            Live practice · Beginner to advanced · Online or in person · First demo class free
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Who It&apos;s For</div>
            <h2>If the English is in your head but not in the room.</h2>
          </div>
          <ul style={{ maxWidth: "720px", color: "var(--grey)", fontSize: "1rem", lineHeight: 1.75, paddingLeft: "20px" }}>
            <li><strong style={{ color: "var(--navy)" }}>Freshers and final-year students</strong> facing a first interview, a campus placement or a walk-in.</li>
            <li><strong style={{ color: "var(--navy)" }}>Job changers</strong> who know their work inside out but find it hard to explain in English.</li>
            <li><strong style={{ color: "var(--navy)" }}>People going abroad</strong> for work or study, who face interviews in English with employers or universities.</li>
            <li><strong style={{ color: "var(--navy)" }}>Working adults</strong> who need English for meetings, phone calls and the ordinary business of the day.</li>
            <li><strong style={{ color: "var(--navy)" }}>Anyone starting again</strong> at any age. Complete beginners start on the beginner track.</li>
          </ul>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">What You Practise</div>
            <h2>The answers you will actually be asked for.</h2>
          </div>
          <ul style={{ maxWidth: "720px", color: "var(--grey)", fontSize: "1rem", lineHeight: 1.75, paddingLeft: "20px" }}>
            <li><strong style={{ color: "var(--navy)" }}>Introducing yourself</strong> — a short, clear answer to &quot;Tell me about yourself&quot; that doesn&apos;t ramble.</li>
            <li><strong style={{ color: "var(--navy)" }}>The questions that always come</strong> — your strengths and weaknesses, why this job, why you left the last one, where you see yourself next.</li>
            <li><strong style={{ color: "var(--navy)" }}>Your own examples</strong> — turning your studies, projects and work into short stories that answer the question asked.</li>
            <li><strong style={{ color: "var(--navy)" }}>Grammar in context</strong> — the tenses and sentence shapes you need while speaking, taught through speaking rather than drills.</li>
            <li><strong style={{ color: "var(--navy)" }}>Pronunciation</strong> — word and sentence stress, and the sounds that trip up Punjabi speakers.</li>
            <li><strong style={{ color: "var(--navy)" }}>Phone and video calls</strong> — being clear when the other person can&apos;t see you, or can only half hear you.</li>
            <li><strong style={{ color: "var(--navy)" }}>Live mock interviews</strong> — unscripted, with feedback after each answer.</li>
          </ul>
          <p style={{ color: "var(--grey)", maxWidth: "720px", marginTop: "14px" }}>
            Grammar is explained in Punjabi where it helps, and every class works on the habit of translating from
            Punjabi or Hindi before you speak.
          </p>
        </div>
      </section>

      <section>
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Where</div>
            <h2>Online, or in the classroom.</h2>
          </div>
          <ul style={{ maxWidth: "720px", color: "var(--grey)", fontSize: "1rem", lineHeight: 1.75, paddingLeft: "20px" }}>
            <li><strong style={{ color: "var(--navy)" }}>Online:</strong> join the live class from your phone or laptop, anywhere in India.</li>
            <li><strong style={{ color: "var(--navy)" }}>In Morinda:</strong> 1st Floor, Kalsi Cafe, Opp. Khalsa Girls College, Prem Nagar, Morinda 140101. Open Monday to Saturday, 8:30 AM to 7:00 PM.</li>
            <li><strong style={{ color: "var(--navy)" }}>Timings:</strong> weekday batches with evening options for working students — tell us your hours and we&apos;ll fit you in.</li>
          </ul>
        </div>
      </section>

      <section id="fees">
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Plans &amp; Fees</div>
            <h2>Part of the Spoken English course.</h2>
          </div>
          <p style={{ color: "var(--grey)", maxWidth: "720px" }}>
            Interview practice is part of Spoken English, which starts from{" "}
            <strong style={{ color: "var(--navy)" }}>{fromText}</strong>. Choose self-study with material access, a live
            group class of at most 10, or 1-to-1 coaching, for 1 month or 3 months. If your interview is close, 1-to-1
            lets you spend the whole time on just what you need. First demo class free, 20% sibling discount, and refer
            and earn up to ₹500.
          </p>
          <p style={{ marginTop: "18px" }}>
            <Link href="/courses/spoken-english#fees" className="btn btn-outline">See every plan and price</Link>
          </p>
        </div>
      </section>

      <section id="faq">
        <div className="wrap">
          <div className="section-head">
            <div className="section-eyebrow">Common Questions</div>
            <h2>Interview English FAQ</h2>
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
            <h2>Practise before the interview, not after it.</h2>
            <p>Send us the job you&apos;re applying for and your interview date. We&apos;ll book your free demo class.</p>
            <div className="btns">
              <a href={wa} target="_blank" rel="noopener noreferrer" className="btn btn-coral">Message Us on WhatsApp</a>
              <Link href="/courses/spoken-english" className="btn" style={{ background: "rgba(255,255,255,0.1)", color: "#fff", border: "1.5px solid rgba(255,255,255,0.3)" }}>See the Spoken English Course</Link>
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
