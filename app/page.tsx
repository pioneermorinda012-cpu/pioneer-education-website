"use client";

import { useRef, useState, useEffect } from "react";
import Chatbot from "../components/Chatbot";
import SiteNav from "../components/SiteNav";
import Link from "next/link";
import Image from "next/image";
import { COURSES } from "./data/courses";
import Turnstile, { sendLead, TURNSTILE_SITE_KEY } from "../components/Turnstile";

/* The Android app on Google Play. iPhone: not published yet — the button says "coming soon". */
const PLAY_URL = "https://play.google.com/store/apps/details?id=com.pioneereducation.lexio";

function Barcode() {
  // Purely decorative — generated client-side only, after mount, so the
  // random heights don't cause a server/client hydration mismatch.
  const [bars, setBars] = useState<number[] | null>(null);
  useEffect(() => {
    setBars(Array.from({ length: 40 }, () => 30 + Math.random() * 50));
  }, []);
  return (
    <div className="pass-barcode">
      {bars?.map((h, i) => (
        <div key={i} style={{ height: h + "%" }} />
      ))}
    </div>
  );
}

// Same Google Sheet the chatbot saves leads to — keeps everything in one place.
const SHEET_URL = "https://script.google.com/macros/s/AKfycbwExqnIZvubS7LLWU6ZgNdK73GJDI3jY0fwhLyMlDtNorIfGwotRdRl17wEJX5U9dVYJQ/exec";

/* Student review videos on YouTube, shown under the Google reviews. Only the
 * thumbnail loads with the page; the player loads when the visitor taps it,
 * so three videos do not slow the homepage down. To add one, put its 11-letter
 * id (the part after youtu.be/) in this list. */
const REVIEW_VIDEOS = ["oeoVJJ755YE", "5GksuDwVlDQ", "6fYKZSpL9es"];

function ReviewVideo({ id, n }: { id: string; n: number }) {
  const [play, setPlay] = useState(false);
  const title = `Student review video ${n} — Pioneer Education`;
  return (
    <div className="rv-frame">
      {play ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button type="button" className="rv-play" onClick={() => setPlay(true)} aria-label={`Play ${title}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy"
            onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
          <span className="rv-icon" aria-hidden="true">▶</span>
        </button>
      )}
    </div>
  );
}

export default function Home() {
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const courseRef = useRef<HTMLSelectElement>(null);
  const budgetRef = useRef<HTMLSelectElement>(null);
  const timingRef = useRef<HTMLSelectElement>(null);
  const levelRef = useRef<HTMLSelectElement>(null);
  const tongueRef = useRef<HTMLSelectElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState<{ name: string } | null>(null);
  const [tsToken, setTsToken] = useState("");
  const [hp, setHp] = useState("");   // hidden field: only bots fill it in

  // Saves the lead to the shared Google Sheet (which also emails a
  // notification — see the Apps Script). Shows an inline thank-you state
  // instead of forcing the visitor into WhatsApp for a second click.
  async function submitLead() {
    const name = nameRef.current?.value.trim() || "";
    const phone = phoneRef.current?.value.trim() || "";
    const course = courseRef.current?.value || "";
    const budget = budgetRef.current?.value || "";
    const timing = timingRef.current?.value || "";
    const level = levelRef.current?.value || "";
    const motherTongue = tongueRef.current?.value || "";
    if (!name || !phone) {
      alert("Please enter your name and mobile number.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(phone)) {
      alert("Please enter a valid 10-digit mobile number.");
      return;
    }
    if (TURNSTILE_SITE_KEY && !tsToken) {
      alert("Please wait a moment for the quick security check below the form, then try again.");
      return;
    }
    setSubmitting(true);
    const problem = await sendLead("enquiry",
      { name, phone, course, budget, timing, level, motherTongue, source: "Homepage Demo Form" }, tsToken, hp, SHEET_URL);
    setSubmitting(false);
    if (problem) { alert(problem); return; }
    setSubmitted({ name });
  }

  return (
    <>
<SiteNav />

<section className="hero">
  <div className="wrap hero-grid">
    <div>
      <div className="eyebrow">Prem Nagar, Morinda · Since 2017</div>
      <h1>Your next stop is <em>Band 7.5</em>, not another classroom.</h1>
      <p className="lede">IELTS, PTE, Spoken English, German &amp; French coaching built on nine years of watching exactly where Punjabi students lose marks — and fixing it before test day.</p>
      <div className="hero-ctas">
        <a href="#demo" className="btn btn-coral">Book a Free Demo Class</a>
        <a href="#app" className="btn btn-outline">Try the Pioneer Education App</a>
      </div>
      <p style={{ marginTop: "14px", fontSize: "0.95rem" }}>
        <a href="/english-grammar-quiz" style={{ color: "var(--coral)", fontWeight: 700 }}>Free: check your English level in 5 minutes →</a>
      </p>
      <div className="trust-row">
        <div className="trust-item"><div className="num">9+</div><div className="lbl">Years Coaching</div></div>
        <div className="trust-item"><div className="num">4</div><div className="lbl">Courses Offered</div></div>
        {/* These two link to the listing itself, so the claim can be checked.
            A link is allowed; marking the rating up as structured data is not
            — see the note in lib/organization-jsonld.ts. */}
        <a className="trust-item trust-link" href="https://www.google.com/maps?cid=10162090763223805559" target="_blank" rel="noopener noreferrer"
           title="Read our reviews on Google"><div className="num">129+</div><div className="lbl">Google Reviews ↗</div></a>
        <a className="trust-item trust-link" href="https://www.google.com/maps?cid=10162090763223805559" target="_blank" rel="noopener noreferrer"
           title="See our rating on Google"><div className="num">5.0★</div><div className="lbl">Google Rating ↗</div></a>
      </div>
    </div>

    <div className="pass">
      <div className="pass-seal"><span>PIONEER<br />VERIFIED</span></div>
      <div className="pass-top">
        <div className="pass-brand">
          <div className="name">PIONEER EDUCATION</div>
          <div className="tag mono">TEST-READY PASS</div>
        </div>
        <div className="pass-route">
          <div className="pass-loc">
            <div className="code">MOR</div>
            <div className="city">Morinda, PB</div>
          </div>
          <div className="pass-arrow">
            <svg viewBox="0 0 200 20" xmlns="http://www.w3.org/2000/svg"><line x1="0" y1="10" x2="180" y2="10" stroke="white" strokeDasharray="4 5" strokeWidth="1.5"/><path d="M180 4 L192 10 L180 16" stroke="white" strokeWidth="1.5" fill="none"/></svg>
          </div>
          <div className="pass-loc" style={{textAlign: 'right'}}>
            <div className="code">IELTS</div>
            <div className="city">Band 7.5+</div>
          </div>
        </div>
      </div>
      <div className="pass-bottom">
        <div className="pass-fields">
          <div className="pass-field"><div className="k">Student</div><div className="v">You, starting today</div></div>
          <div className="pass-field"><div className="k">Course</div><div className="v">IELTS Academic</div></div>
          <div className="pass-field"><div className="k">Coach</div><div className="v">Narinder Singh</div></div>
          <div className="pass-field"><div className="k">Practice Mode</div><div className="v">App + In-Person</div></div>
        </div>
        <Barcode />
        <div className="pass-footer">
          <div className="band">TARGET: 7.5</div>
          <div className="status">SEAT AVAILABLE</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="courses">
  <div className="wrap">
    <div className="section-head">
      <div className="section-eyebrow">What We Teach</div>
      <h2>Five courses. One goal — get you where you're going.</h2>
      <p>Every course pairs in-person coaching with practice on the Pioneer Education app, so what you learn in class gets reinforced every single day, not just once a week.</p>
    </div>
    <div className="courses-grid">
      <Link href="/courses/ielts" className="course-card">
        <div className="stamp-num mono">01</div>
        <div className="course-icon" style={{background: 'var(--coral-light)', color: 'var(--coral-dark)'}}>✈️</div>
        <h3>IELTS</h3>
        <p>Academic &amp; General Training — full preparation for Reading, Writing, Listening &amp; Speaking with mock tests and personalized feedback.</p>
        <ul className="course-feats">
          <li>All 4 modules covered</li>
          <li>Weekly mock tests every Friday</li>
          <li>Detailed written feedback</li>
          <li>Expected writing topics</li>
        </ul>
        <span className="go">Explore IELTS →</span>
      </Link>
      <Link href="/courses/pte" className="course-card">
        <div className="stamp-num mono">02</div>
        <div className="course-icon" style={{background: 'var(--teal-light)', color: 'var(--teal)'}}>💻</div>
        <h3>PTE</h3>
        <p>Complete PTE preparation covering all zones — Listening, Speaking, Reading and Writing with timed practice.</p>
        <ul className="course-feats">
          <li>All PTE task types</li>
          <li>Speaking zone practice</li>
          <li>Listening labs</li>
          <li>Exam filling guidance</li>
        </ul>
        <span className="go">Explore PTE →</span>
      </Link>
      <Link href="/courses/spoken-english" className="course-card">
        <div className="stamp-num mono">03</div>
        <div className="course-icon" style={{background: 'var(--gold-light)', color: 'var(--coral-dark)'}}>💬</div>
        <h3>Spoken English</h3>
        <p>From Beginner to Advanced. Grammar, vocabulary, pronunciation, and everyday conversation. Stop translating from Hindi!</p>
        <ul className="course-feats">
          <li>250+ vocabulary words</li>
          <li>850 phrases &amp; idioms</li>
          <li>Visual presentations</li>
          <li>Everyday English</li>
        </ul>
        <span className="go">Explore Spoken English →</span>
      </Link>
      <Link href="/courses/german" className="course-card">
        <div className="stamp-num mono">04</div>
        <div className="course-icon" style={{background: 'var(--navy)', color: '#fff'}}>🇩🇪</div>
        <h3>German A1–B1</h3>
        <p>Full German language curriculum from scratch to B1 level — grammar, vocabulary, and exam preparation.</p>
        <ul className="course-feats">
          <li>A1 to B1 levels</li>
          <li>Grammar &amp; vocabulary</li>
          <li>Speaking practice</li>
          <li>Exam preparation</li>
        </ul>
        <span className="go">Explore German →</span>
      </Link>
      <Link href="/courses/french" className="course-card">
        <div className="stamp-num mono">05</div>
        <div className="course-icon" style={{background: 'var(--teal-light)', color: 'var(--teal)'}}>🇫🇷</div>
        <h3>French A1–B1</h3>
        <p>French from the first sound, built for the DELF exam — with audio, an AI tutor and a full mock exam online.</p>
        <ul className="course-feats">
          <li>Every sound with audio</li>
          <li>DELF A1 skills practice</li>
          <li>AI writing feedback</li>
          <li>Mock DELF exam</li>
        </ul>
        <span className="go">Explore French →</span>
      </Link>
    </div>
  </div>
</section>

<section id="why" className="why">
  <div className="wrap">
    <div className="section-head" style={{maxWidth: '100%'}}>
      <div className="section-eyebrow" style={{color: 'var(--gold)'}}>Why Pioneer Education</div>
      <h2 style={{color: '#fff'}}>We deliver more than you ask for.</h2>
    </div>
    <div className="why-features-grid">
      <div className="why-feat"><div className="wf-icon">⏰</div><h4>4–5 Hours Daily</h4><p>Intensive classes from 9 AM to 1 PM, with evening batches available.</p></div>
      <div className="why-feat"><div className="wf-icon">👤</div><h4>Individual Attention</h4><p>Maximum 10 students per batch, so every student gets personal focus.</p></div>
      <div className="why-feat"><div className="wf-icon">📊</div><h4>3 Level Material</h4><p>Beginner, Intermediate &amp; Advanced practice material designed for all levels.</p></div>
      <div className="why-feat"><div className="wf-icon">📝</div><h4>Weekly Mock Tests</h4><p>Every Friday mock test plus detailed feedback to track your progress.</p></div>
      <div className="why-feat"><div className="wf-icon">🖥️</div><h4>Visual Learning</h4><p>Every Saturday — visual presentations and vocabulary-building games.</p></div>
      <div className="why-feat"><div className="wf-icon">☎️</div><h4>24/7 Support</h4><p>Telegram channel + website + app support with daily sample answers.</p></div>
      <div className="why-feat"><div className="wf-icon">🌐</div><h4>Online &amp; Offline</h4><p>Live classes across India — join from anywhere with a phone or laptop.</p></div>
      <div className="why-feat"><div className="wf-icon">🏆</div><h4>Proven Results</h4><p>Students achieving 7.5+ in IELTS and 80+ in PTE consistently.</p></div>
    </div>
  </div>
</section>

<section id="results" style={{paddingTop: '0'}}>
  <div className="wrap">
    <div className="results-band">
      <h2>🏆 Recent student results</h2>
      <div className="rb-sub">Real scores from students who prepared with us — not stock numbers.</div>
      <div className="results-grid">
        <div className="result-chip">
          <div className="score">8.5</div>
          <div className="band-lbl">Listening</div>
          <div className="who">Arsh</div>
          <div className="exam">IELTS</div>
        </div>
        <div className="result-chip">
          <div className="score">7.5</div>
          <div className="band-lbl">Overall</div>
          <div className="who">Harshdeep Kaur</div>
          <div className="exam">IELTS</div>
        </div>
        <div className="result-chip">
          <div className="score">7.0</div>
          <div className="band-lbl">Overall</div>
          <div className="who">Sukhman Kaur</div>
          <div className="exam">IELTS</div>
        </div>
        <div className="result-chip">
          <div className="score">9.0</div>
          <div className="band-lbl">Listening</div>
          <div className="who">Harpreet Singh</div>
          <div className="exam">IELTS</div>
        </div>
        <div className="result-chip">
          <div className="score">9.0</div>
          <div className="band-lbl">Bands</div>
          <div className="who">Rai Sandeep</div>
          <div className="exam">IELTS</div>
        </div>
        <div className="result-chip">
          <div className="score">84</div>
          <div className="band-lbl">Score</div>
          <div className="who">Sunpreet Singh</div>
          <div className="exam">PTE</div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="how-it-works" style={{paddingTop: '0'}}>
  <div className="wrap">
    <div className="section-head">
      <div className="section-eyebrow">How Classes Actually Run</div>
      <h2>The specifics, not the sales pitch.</h2>
      <p>What you actually get when you enroll — the details most institutes leave vague until after you've paid.</p>
    </div>
    <div className="facts-grid">
      <div className="fact-card">
        <h4>⏰ 4–5 hours daily</h4>
        <p>Intensive classes from 9 AM to 1 PM, with evening batches available for working students.</p>
      </div>
      <div className="fact-card">
        <h4>👤 Max 10 per batch</h4>
        <p>Small batches by design, so every student gets personal attention and speaking time.</p>
      </div>
      <div className="fact-card">
        <h4>📊 3-level material</h4>
        <p>Beginner, Intermediate and Advanced practice material — you start where you actually are.</p>
      </div>
      <div className="fact-card">
        <h4>📝 Weekly mock tests</h4>
        <p>Full mock test every Friday plus detailed written feedback to track real progress.</p>
      </div>
      <div className="fact-card">
        <h4>🖥️ Online &amp; offline</h4>
        <p>Attend in Morinda or join live from anywhere in India by phone or laptop.</p>
      </div>
      <div className="fact-card">
        <h4>💬 Daily app practice</h4>
        <p>The Pioneer Education app keeps you practising between classes — vocabulary, quizzes, pronunciation.</p>
      </div>
      <div className="fact-card">
        <h4>🎨 Visual learning Saturdays</h4>
        <p>Every Saturday: visual presentations and vocabulary games instead of standard drills.</p>
      </div>
      <div className="fact-card">
        <h4>🏆 Proven results</h4>
        <p>Students consistently achieving 7.5+ in IELTS and 80+ in PTE — see recent scores above.</p>
      </div>
    </div>
    <div style={{marginTop: '20px', borderRadius: '20px', overflow: 'hidden', position: 'relative'}}>
      <Image src="/images/ielts-classroom.jpg" alt="IELTS Writing Task 1 class in progress at Pioneer Education Center, Morinda" width={2560} height={1441} style={{width: '100%', height: 'auto', display: 'block'}} />
      <div style={{position: 'absolute', left: '0', right: '0', bottom: '0', padding: '40px 24px 18px', background: 'linear-gradient(transparent,rgba(0,0,0,0.75))', color: '#fff', fontSize: '0.88rem', fontWeight: '600'}}>A real IELTS Writing Task 1 session — Prem Nagar, Morinda</div>
    </div>
  </div>
</section>

<section id="pricing">
  <div className="wrap">
    <div className="section-head">
      <div className="section-eyebrow">Investment</div>
      <h2>Fees, course by course.</h2>
      <p>First demo class always free · Sibling discount 20% · Refer &amp; Earn up to ₹500</p>
    </div>
    <div className="courses-grid">
      {COURSES.map((c) => {
        const priced = c.plans.map((p) => (p.price === null ? null : p.term === "3m" ? Math.round(p.price / 3) : p.price)).filter((v): v is number => v !== null);
        const from = priced.length ? Math.min(...priced) : null;
        const tint =
          c.slug === "pte"
            ? { background: 'var(--teal-light)', color: 'var(--teal)' }
            : c.slug === "spoken-english"
            ? { background: 'var(--gold-light)', color: 'var(--coral-dark)' }
            : c.slug === "german"
            ? { background: 'var(--navy)', color: '#fff' }
            : c.slug === "french"
            ? { background: 'var(--teal-light)', color: 'var(--teal)' }
            : { background: 'var(--coral-light)', color: 'var(--coral-dark)' };
        return (
          <Link key={c.slug} href={`/courses/${c.slug}#fees`} className="course-card">
            <div className="course-icon" style={tint}>{c.icon}</div>
            <h3>{c.name}</h3>
            <div className="pc-price" style={{fontSize: '1.5rem', margin: '2px 0 12px'}}>
              {from === null
                ? <span style={{fontSize: '1rem'}}>Contact for more info</span>
                : <>From ₹{from.toLocaleString("en-IN")}<span>/month</span></>}
            </div>
            <ul className="course-feats">
              <li>Online self-study option</li>
              <li>Live group classes, max 10 per batch</li>
              <li>1-to-1 coaching available</li>
            </ul>
            <span className="go">See {c.name} fees →</span>
          </Link>
        );
      })}
    </div>
    <div className="price-note">📞 &nbsp;Every course is sold in three plans — self-study with material access, live group class, and 1-to-1 intensive — for 1 month or 3 months, with 3 months working out cheaper. Open a course for its fees, or just ask us. <strong>WhatsApp: +91 73802 61308</strong></div>
  </div>
</section>

<section id="difference" className="why">
  <div className="wrap why-grid">
    <div>
      <div className="section-eyebrow" style={{color: 'var(--gold)'}}>The Pioneer Difference</div>
      <h2>Nine years of mistakes, already mapped.</h2>
      <p className="why-lede">Most institutes teach the test. We've spent nearly a decade cataloguing exactly where students from this region lose marks — and built that into every lesson and every app quiz.</p>
      <div className="why-list">
        <div className="why-item">
          <div className="n mono">01</div>
          <div><h4>Pattern-based correction</h4><p>Grammar explanations in Punjabi, targeted at mistakes we've seen hundreds of times — not generic textbook rules.</p></div>
        </div>
        <div className="why-item">
          <div className="n mono">02</div>
          <div><h4>Practice that doesn't stop at the classroom door</h4><p>The Pioneer Education app extends every lesson into daily quizzes, vocabulary, and pronunciation practice — with streaks that keep you consistent.</p></div>
        </div>
        <div className="why-item">
          <div className="n mono">03</div>
          <div><h4>Real mock tests, real feedback</h4><p>Full-length simulations scored and reviewed by a real instructor — not just an answer key.</p></div>
        </div>
      </div>
    </div>
    <div className="why-panel">
      <div className="stat-grid">
        <div className="stat"><div className="num">9+</div><div className="lbl">Years teaching IELTS &amp; PTE</div></div>
        <div className="stat"><div className="num">47</div><div className="lbl">Structured app lessons</div></div>
        <div className="stat"><div className="num">1,434+</div><div className="lbl">App quiz questions</div></div>
        <div className="stat"><div className="num">5</div><div className="lbl">Courses — IELTS to French</div></div>
      </div>
    </div>
  </div>
</section>

<section id="app">
  <div className="wrap">
    <div className="app-cta">
      <div>
        <div className="eyebrow" style={{background: 'rgba(255,255,255,0.2)', color: '#fff'}}>Free To Start</div>
        <h2>Meet Pioneer Education — practice that follows you home.</h2>
        <p>Our own learning app, built specifically for Pioneer Education students. Vocabulary, grammar, and full IELTS practice — with real progress tracking and a coach who can see how you're doing.</p>
        <div className="app-feats">
          <div>🔥 &nbsp;Daily streaks that actually build a habit</div>
          <div>🔊 &nbsp;Tap-to-hear pronunciation on every word</div>
          <div>📚 &nbsp;47 structured lessons, Beginner to IELTS</div>
          <div>🎯 &nbsp;1,434+ practice questions with Punjabi explanations</div>
        </div>
        <div className="app-get">
          <a href={PLAY_URL} target="_blank" rel="noopener noreferrer" className="app-store" aria-label="Get the Pioneer Education app on Google Play">
            <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="#00D7FE" d="M3.6 2.2 13.4 12 3.6 21.8c-.4-.2-.6-.6-.6-1.1V3.3c0-.5.2-.9.6-1.1z"/><path fill="#00F076" d="M16.7 8.7 13.4 12 3.6 2.2c.1 0 .3-.1.4-.1.3 0 .5.1.8.2l11.9 6.4z"/><path fill="#FF3A44" d="m16.7 15.3-11.9 6.5c-.3.1-.5.2-.8.2-.1 0-.3 0-.4-.1l9.8-9.9 3.3 3.3z"/><path fill="#FFD109" d="m20.3 13.4-3.6 1.9-3.3-3.3 3.3-3.3 3.6 1.9c.6.3.9.8.9 1.4s-.3 1.1-.9 1.4z"/></svg>
            <span><small>GET IT ON</small><b>Google Play</b></span>
          </a>
          <span className="app-store app-soon" aria-label="iPhone app coming soon">
            <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.5 2-3.7 2.1-3.7-1.2-1.7-3-1.9-3.6-2-1.5-.2-3 .9-3.8.9-.8 0-2-.9-3.3-.9-1.7 0-3.3 1-4.2 2.5-1.8 3.1-.5 7.7 1.3 10.2.9 1.2 1.9 2.6 3.2 2.6 1.3-.1 1.8-.8 3.3-.8 1.6 0 2 .8 3.4.8 1.4 0 2.3-1.3 3.1-2.5 1-1.4 1.4-2.8 1.4-2.9 0 0-2.7-1-2.9-4.2zM13.9 5.2c.7-.8 1.2-2 1-3.2-1 .1-2.3.7-3 1.5-.7.8-1.2 2-1.1 3.1 1.2.1 2.4-.6 3.1-1.4z"/></svg>
            <span><small>iPHONE APP</small><b>Coming soon</b></span>
          </span>
        </div>
        <div style={{marginTop: '16px', display: 'flex', flexWrap: 'wrap', gap: '14px'}}>
          <a href="https://wa.me/917380261308?text=Hi%20Pioneer%20Education%2C%20I'd%20like%20to%20know%20more%20about%20the%20Pioneer%20Education%20app." target="_blank" rel="noopener noreferrer" className="btn" style={{background: '#fff', color: 'var(--coral-dark)'}}>Ask About the App</a>
          <a href="#contact" className="btn btn-ghost-light">Book a Demo</a>
        </div>
      </div>
      <div className="phone-mock">
        <div className="phone-screen">
          <div className="ps-header">🔥 14 Day Streak</div>
          <div className="ps-row"><span>Word of the Day</span><span className="tag">🔊</span></div>
          <div className="ps-row"><span>IELTS · Writing Task 2</span><span className="tag">3/3 ✓</span></div>
          <div className="ps-row"><span>Grammar · Conditionals</span><span className="tag">In progress</span></div>
          <div className="ps-row"><span>XP earned this week</span><span className="tag">+340</span></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="instructor">
  <div className="wrap instructor">
    <div>
      <div style={{borderRadius: '22px', overflow: 'hidden', marginBottom: '0'}}>
        <Image src="/images/instructor.jpg" alt="Narinder Singh, founder of Pioneer Education Center, Morinda" width={1280} height={1280} style={{width: '100%', height: 'auto', display: 'block'}} />
      </div>
    </div>
    <div>
      <div className="role">Meet Your Instructor</div>
      <div className="name">Narinder Singh</div>
      <blockquote>"Every mistake a student makes has been made by someone before them. My job is to make sure you don't repeat it."</blockquote>
      <p className="bio">Narinder Singh founded Pioneer Education in 2017 as a TEFL-certified instructor, and has built a teaching approach rooted in pattern recognition — identifying exactly where each student's English breaks down, and fixing that specific gap rather than teaching generically. Today he leads a team of instructors delivering the same method across all five courses.</p>
      <div className="cred-row">
        <div className="cred"><div className="cred-icon">🎓</div><span>TEFL Certified</span></div>
        <div className="cred"><div className="cred-icon">⭐</div><span>5.0★ Google Rating</span></div>
        <div className="cred"><div className="cred-icon">📍</div><span>Prem Nagar, Morinda</span></div>
      </div>
    </div>
  </div>
</section>

<section id="reviews">
  <div className="wrap">
    <div className="section-head">
      <div className="section-eyebrow">From Our Students</div>
      <h2>5.0★ on Google, from 129+ real reviews.</h2>
    </div>
    <div className="reviews-strip">
      <div className="review-card">
        <div className="review-stars">★★★★★</div>
        <p>"Narinder Dhiman is the best teacher I have ever seen. I achieved my band scores only because of him. Anyone who thinks they can't achieve bands in IELTS must visit here."</p>
        <div className="reviewer"><div className="reviewer-avatar">HS</div><div><div className="rn">Harmeet Singh</div><div className="rr">Google Review</div></div></div>
      </div>
      <div className="review-card">
        <div className="review-stars">★★★★★</div>
        <p>"Pioneer Education is the best place to learn English. Staff is highly educated and polite. Visual presentations are very interesting. Sir also teaches life skills too."</p>
        <div className="reviewer"><div className="reviewer-avatar">RK</div><div><div className="rn">Ramneet Kang</div><div className="rr">Google Review</div></div></div>
      </div>
      <div className="review-card">
        <div className="review-stars">★★★★★</div>
        <p>"All teachers are highly qualified, very helpful and kind. I built my confidence and communication skills here. I learned important lessons and met inspiring teachers."</p>
        <div className="reviewer"><div className="reviewer-avatar">PK</div><div><div className="rn">Pavanpreet Kaur</div><div className="rr">Google Review</div></div></div>
      </div>
      <div className="review-card">
        <div className="review-stars">★★★★★</div>
        <p>"You can see the difference in the first 2 to 3 classes. They give suggestions to take good bands in IELTS and provide personal attention to every student."</p>
        <div className="reviewer"><div className="reviewer-avatar">HS</div><div><div className="rn">Harman Singh</div><div className="rr">Google Review</div></div></div>
      </div>
    </div>

    <h3 className="rv-head">Hear it from our students</h3>
    <div className="rv-grid">
      {REVIEW_VIDEOS.map((id, i) => <ReviewVideo key={id} id={id} n={i + 1} />)}
    </div>
  </div>
</section>

<section id="demo" style={{paddingBottom: '0'}}>
  <div className="wrap">
    <div className="lead-wrap">
      <div>
        <div className="section-eyebrow">Book a Free Demo</div>
        <h2>Try one class before you pay anything.</h2>
        <p>Leave your details and we'll message you on WhatsApp with the next available demo slot. No payment, no commitment.</p>
        <div className="lead-perks">
          <div>✓ &nbsp;First demo class always free</div>
          <div>✓ &nbsp;Sibling discount 20%</div>
          <div>✓ &nbsp;Refer &amp; Earn up to ₹500</div>
        </div>
      </div>
      {submitted ? (
        <div style={{textAlign: 'center', padding: '30px 12px'}}>
          <div style={{fontSize: '2.4rem', marginBottom: '10px'}}>✅</div>
          <h3 style={{color: 'var(--navy)', marginBottom: '10px'}}>Thanks, {submitted.name}!</h3>
          <p style={{color: 'var(--grey)', fontSize: '0.95rem', marginBottom: '18px'}}>We've got your details — our team will contact you shortly to confirm your free demo slot.</p>
          <a href="https://wa.me/917380261308?text=Hi%20Pioneer%20Education%2C%20I%20just%20submitted%20the%20demo%20form%20and%20wanted%20to%20follow%20up." target="_blank" rel="noopener noreferrer" className="btn btn-outline" style={{fontSize: '0.85rem'}}>Prefer to talk now? Message us on WhatsApp</a>
        </div>
      ) : (
      <div className="lead-form">
        <div>
          <label htmlFor="lead-name">Your Name</label>
          <input type="text" id="lead-name" ref={nameRef} placeholder="e.g. Gurpreet Singh" required />
        </div>
        <div>
          <label htmlFor="lead-phone">Mobile Number</label>
          <input type="tel" id="lead-phone" ref={phoneRef} placeholder="10-digit mobile number" required />
        </div>
        <div>
          <label htmlFor="lead-course">Course You're Interested In</label>
          <select id="lead-course" ref={courseRef}>
            <option>IELTS</option>
            <option>PTE</option>
            <option>Spoken English</option>
            <option>German A1–B1</option>
            <option>French A1–B1</option>
            <option>Not sure yet</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-budget">Plan You're Interested In</label>
          <select id="lead-budget" ref={budgetRef}>
            <option>Self-Study & Material Access</option>
            <option>Group Class</option>
            <option>1-to-1 Intensive Class</option>
            <option>Not sure yet</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-timing">Preferred Timing</label>
          <select id="lead-timing" ref={timingRef}>
            <option>Morning</option>
            <option>Evening</option>
            <option>Weekend</option>
            <option>Flexible / Online</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-level">Current English Level</label>
          <select id="lead-level" ref={levelRef}>
            <option>Beginner</option>
            <option>Intermediate</option>
            <option>Advanced</option>
            <option>Not sure</option>
          </select>
        </div>
        <div>
          <label htmlFor="lead-tongue">Mother Tongue</label>
          <select id="lead-tongue" ref={tongueRef}>
            <option>Punjabi</option>
            <option>Hindi</option>
            <option>Other</option>
          </select>
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={hp} onChange={(e) => setHp(e.target.value)} style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />
        <Turnstile onToken={setTsToken} />
        <button type="button" className="btn btn-coral" style={{width: '100%', justifyContent: 'center', marginTop: '6px', opacity: submitting ? 0.6 : 1}} onClick={submitLead} disabled={submitting}>{submitting ? 'Saving...' : 'Request Free Demo Class'}</button>
        <div className="lead-note">We'll only use your number to contact you about classes.</div>
      </div>
      )}
    </div>
  </div>
</section>

<section id="chat" style={{paddingBottom: '0'}}>
  <div className="wrap" style={{textAlign: 'center', maxWidth: '600px'}}>
    <div className="section-eyebrow">Have Questions?</div>
    <h2 style={{fontSize: '1.9rem', color: 'var(--navy)', fontWeight: 600, marginBottom: '10px'}}>Our AI assistant answers instantly.</h2>
    <p style={{color: 'var(--grey)', fontSize: '0.98rem', marginBottom: '28px'}}>Or WhatsApp us directly at 73802-61308 if you'd rather talk to a person.</p>
    <Chatbot />
  </div>
</section>

<section id="contact">
  <div className="wrap">
    <div className="section-head">
      <div className="section-eyebrow">Visit Us</div>
      <h2>Find us in Prem Nagar, Morinda.</h2>
    </div>
    <div className="branches-grid" style={{gridTemplateColumns: '1fr', maxWidth: '520px'}}>
      <div className="branch-card">
        <div className="branch-name">📍 Morinda Centre</div>
        <p>1st Floor, Kalsi Cafe,<br />Opp. Khalsa Girls College,<br />Prem Nagar, Morinda 140101, Punjab</p>
        <p style={{fontSize: '0.85rem', marginBottom: '12px'}}>Mon–Sat · 8:30 AM – 7:00 PM &nbsp;·&nbsp; Sunday closed</p>
        <a href="tel:+917380261308" className="branch-phone">📞 +91 73802-61308</a>
      </div>
    </div>

    <div className="final-cta">
      <h2>Your test date is closer than you think.</h2>
      <p>Book a free demo class in Morinda, or start practicing on Pioneer Education today — either way, let's get you moving.</p>
      <div className="btns">
        <a href="https://wa.me/917380261308" className="btn btn-coral">Message Us on WhatsApp</a>
        <a href="#app" className="btn" style={{background: 'rgba(255,255,255,0.1)', color: '#fff', border: '1.5px solid rgba(255,255,255,0.3)'}}>Get the Pioneer Education App</a>
      </div>
    </div>
  </div>
</section>

<footer>
  <div className="wrap">
    <div className="footer-grid">
      <div>
        <div className="logo" style={{marginBottom: '14px'}}><div className="logo-mark">P</div>Pioneer Education</div>
        <p style={{color: 'var(--grey)', fontSize: '0.88rem', maxWidth: '260px'}}>IELTS, PTE, Spoken English &amp; German coaching in Prem Nagar, Morinda, Punjab. Since 2017.</p>
      </div>
      <div>
        <h5>Courses</h5>
        <a href="#courses">IELTS</a>
        <a href="#courses">PTE</a>
        <a href="#courses">Spoken English</a>
        <a href="#courses">German A1–B1</a>
        <a href="#courses">French A1–B1</a>
      </div>
      <div>
        <h5>Company</h5>
        <a href="/videos">Free video lessons</a>
        <a href="/english-grammar-quiz">Free English level test</a>
        <a href="#why">Why Pioneer</a>
        <a href="#instructor">Instructor</a>
        <a href="#reviews">Reviews</a>
        <a href="#app">Pioneer Education App</a>
        <a href={PLAY_URL} target="_blank" rel="noopener noreferrer">Android app on Google Play</a>
      </div>
      <div>
        <h5>Contact</h5>
        <a href="https://wa.me/917380261308">WhatsApp: 73802-61308</a>
        <a href="#">Morinda, Prem Nagar</a>
        <a href="https://maps.google.com/?q=Pioneer+Spoken+English+IELTS+Morinda" target="_blank" rel="noopener noreferrer">Opp. Khalsa Girls College</a>
        <a href="#">@ielts_pioneer</a>
      </div>
    </div>
    {/* ⚠️  THESE THREE LINKS ARE A PLAY STORE REQUIREMENT, NOT DECORATION.
        Google checks that the privacy policy is reachable from the site
        it is hosted on — a policy that exists only at a URL you pasted
        into the Console, with no path to it from the homepage, reads as
        a page written for the reviewer rather than for users. Account
        deletion must be reachable from the web too, not only in the
        app, so someone who has already uninstalled can still ask. */}
    <div className="footer-bottom">
      <div>© 2026 Pioneer Education Center. All rights reserved.</div>
      <div style={{display: 'flex', gap: '18px', flexWrap: 'wrap'}}>
        <a href="/privacy">Privacy Policy</a>
        <a href="/terms">Terms of Use</a>
        <a href="/delete-account">Delete account</a>
      </div>
      <div>#IELTSwithNarinderSir</div>
    </div>
  </div>
</footer>

<Chatbot />
    </>
  );
}
