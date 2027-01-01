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
  /* NO aggregateRating HERE, DELIBERATELY.
   *
   * Google's review-snippet rules say a business may not mark up ratings about
   * itself: "If the entity that's being reviewed controls the reviews about
   * itself, their pages that use LocalBusiness or any other type of
   * Organization structured data are ineligible for star review feature."
   * They also say plainly: "Don't aggregate reviews or ratings from other
   * websites", which rules out copying the Google Business Profile score here.
   * Breaking this risks a manual action against the whole site, and it earns
   * nothing: the real reviews already show in Google Maps and the local pack.
   *
   * Link to the Google reviews instead. A link is allowed; markup is not.
   * https://developers.google.com/search/docs/appearance/structured-data/review-snippet
   */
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
