/* The one description of Pioneer Education that search engines and AI
 * assistants read. app/layout.tsx puts it on every page, so a course page can
 * point at it by @id instead of repeating it.
 *
 * www, not the bare domain: that is the address the site serves and the one
 * app/sitemap.ts already uses, so the two agree.
 *
 * Only add a link to sameAs that is unmistakably this institute. A profile
 * that belongs to someone else teaches Google the wrong thing about you.
 */
export const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": ["EducationalOrganization", "LocalBusiness"],
  "@id": "https://www.pioneermorinda.com/#organization",
  name: "Pioneer Education Center",
  alternateName: ["Pioneer Education", "Pioneer Spoken English IELTS"],
  url: "https://www.pioneermorinda.com",
  image: "https://www.pioneermorinda.com/images/ielts-classroom.jpg",
  description:
    "IELTS, PTE, Spoken English, German A1–B1 and French A1–B1 coaching in Prem Nagar, Morinda, Punjab, since 2017. Batches of at most 10, classes in Morinda or live online, free first demo class.",
  foundingDate: "2017",
  founder: {
    "@type": "Person",
    name: "Narinder Singh",
    jobTitle: "Founder and lead instructor",
    hasCredential: "TEFL certified",
  },
  telephone: "+91-73802-61308",
  priceRange: "₹500–₹1,333 per month",
  address: {
    "@type": "PostalAddress",
    streetAddress: "1st Floor, Kalsi Cafe, Opp. Khalsa Girls College, Prem Nagar",
    addressLocality: "Morinda",
    addressRegion: "Punjab",
    postalCode: "140101",
    addressCountry: "IN",
  },
  geo: { "@type": "GeoCoordinates", latitude: 30.7918389, longitude: 76.496942 },
  hasMap: "https://maps.google.com/?q=Pioneer+Spoken+English+IELTS+Morinda",
  areaServed: ["Morinda", "Punjab", "India"],
  knowsLanguage: ["en", "pa", "hi", "de", "fr"],
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      opens: "08:30",
      closes: "19:00",
    },
  ],
  aggregateRating: {
    "@type": "AggregateRating",
    ratingValue: "5.0",
    reviewCount: "125",
    bestRating: "5",
  },
  sameAs: [
    "https://www.instagram.com/ielts_pioneer/",
    "https://play.google.com/store/apps/details?id=com.pioneereducation.lexio",
    "https://www.facebook.com/ieltspioneer",
    "https://www.youtube.com/@pioneereducationmorinda",
    "https://www.justdial.com/Morinda/Pioneer-Spoken-English-IELTS-Opposite-Khalsa-Girls-College-Prem-Nagar/9999P1881-1881-190120063445-G7N5_BZDET",
  ],
  hasOfferCatalog: {
    "@type": "OfferCatalog",
    name: "Courses",
    itemListElement: ["ielts", "pte", "spoken-english", "german", "french"].map((s) => ({
      "@id": `https://www.pioneermorinda.com/courses/${s}#course`,
    })),
  },
};
