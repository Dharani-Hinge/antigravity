import { Open_Sans } from "next/font/google";
import "./globals.css";
import Header from "@/components/header";
import { Providers } from "@/components/providers";


// MDEditor Styles imported globally
import "@uiw/react-md-editor/markdown-editor.css";
import "@uiw/react-markdown-preview/markdown.css";

const openSans = Open_Sans({ subsets: ["latin"] });

export const metadata = {
  metadataBase: new URL("https://gradvaly.com"),
  title: {
    default: "Gradvaly - AI Career Coach",
    template: "%s | Gradvaly",
  },
  description: "Accelerate your career with AI-powered interview prep and professional assessments.",
  keywords: ["AI Interview Prep", "ATS Resume Checker", "Mock Interview AI", "Placement Preparation Tool", "AI career coach", "resume builder", "mock interview", "interview preparation", "career guidance", "job search", "artificial intelligence", "career acceleration"],
  authors: [{ name: "GRADVALY Team" }],
  creator: "GRADVALY",
  publisher: "GRADVALY",
  openGraph: {
    type: "website",
    locale: "en_US",
    url: "https://gradvaly.com",
    siteName: "Gradvaly",
    images: ["/og-image.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Gradvaly - AI Career Coach",
    description: "Accelerate your career with AI-powered interview prep and professional assessments.",
    images: ["/og-image.png"],
  },
  icons: {
    icon: [
      { url: "/favicon.ico?v=4", sizes: "any" },
      { url: "/favicon.png?v=4", type: "image/png" },
    ],
    apple: "/logo.png?v=4",
  },
  manifest: "/site.webmanifest",
  verification: {
    google: "google-site-verification-id",
  },
  alternates: {
    canonical: "https://gradvaly.com",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  // favicon.png in the app/ directory is auto-detected by Next.js App Router
};

export default async function RootLayout({ children }) {
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    "name": "Gradvaly",
    "description": "AI-powered career coaching and interview preparation platform.",
    "url": "https://gradvaly.com",
    "applicationCategory": "EducationalApplication",
    "operatingSystem": "Web",
    "screenshot": "https://gradvaly.com/og-image.png",
    "author": {
      "@type": "Organization",
      "name": "Sarvaya Technologies"
    },
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "INR"
    },
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://gradvaly.com/search?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  const organizationData = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Gradvaly",
    "url": "https://gradvaly.com",
    "logo": "https://gradvaly.com/logo.png",
    "sameAs": ["https://twitter.com/margi_live"]
  };

  return (
      <html lang="en" suppressHydrationWarning>
        <body className={`${openSans.className} relative min-h-screen flex flex-col`}>
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify([structuredData, organizationData]),
            }}
          />
          <Providers>
            <Header />
            <main className="flex-1 flex flex-col relative z-10">{children}</main>
            
            <footer className="bg-muted/30 backdrop-blur-md py-8 border-t border-border/50 mt-auto">
              <div className="container mx-auto px-4 text-center text-muted-foreground">
                <p>© Copyright Sarvaya Technologies</p>
              </div>
            </footer>
          </Providers>
        </body>
      </html>
  );
}
