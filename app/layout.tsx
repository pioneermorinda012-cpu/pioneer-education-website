import { organizationJsonLd } from "@/lib/organization-jsonld";
import type { Metadata } from "next";
import "./globals.css";
import MetaPixel from "../components/MetaPixel";

export const metadata: Metadata = {
  title: "Pioneer Education — IELTS, PTE, Spoken English, German & French | Morinda, Punjab",
  description:
    "Pioneer Education Center, Prem Nagar, Morinda, Punjab — IELTS, PTE, Spoken English, German & French coaching since 2017, led by Narinder Singh. Rated 5.0 stars from 129+ students. Practice with our Pioneer Education app and real test simulations.",
  // www, NOT the bare domain. The live site redirects pioneermorinda.com to
  // www.pioneermorinda.com, and the sitemap, robots.txt and business code all
  // say www. With the bare domain here, og:url was served as the address that
  // only redirects, disagreeing with the host Google actually indexes.
  metadataBase: new URL("https://www.pioneermorinda.com"),
  // A self-referencing canonical on every page, resolved per route against the
  // base above. Without it only two pages declared a canonical, leaving Google
  // to guess for the rest — and a guess can split one page across two hosts.
  alternates: { canonical: "./" },
  // home-screen icon and name (the web app manifest is app/manifest.ts)
  icons: { apple: "/icons/apple-touch-icon.png" },
  appleWebApp: { capable: true, title: "Pioneer", statusBarStyle: "default" },
  // Proves to Google Search Console that this site is ours. Next renders this
  // as <meta name="google-site-verification" ...> in the head. Leave it in
  // place: removing it un-verifies the property.
  verification: { google: "wmmHJEEeaZsCoMVk8dYXUBtK5EYg0i_pLyAiiA5ZzAE" },
  openGraph: {
    title: "Pioneer Education — IELTS, PTE, Spoken English, German & French",
    description:
      "IELTS, PTE, Spoken English, German & French coaching in Morinda, Punjab. 5.0★ rating, 129+ reviews. Free demo class available.",
    url: "https://www.pioneermorinda.com",
    siteName: "Pioneer Education Center",
    locale: "en_IN",
    type: "website",
  },
};


export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;700&display=swap"
          rel="stylesheet"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
      </head>
      <body>
        <MetaPixel />
        {children}
      </body>
    </html>
  );
}
