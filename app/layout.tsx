import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "LeadFinder — Find LinkedIn Leads by Role & Location",
  description:
    "Search LinkedIn for qualified leads by job title, city and country. Review headlines, locations and bios, then export to CSV.",
  openGraph: {
    title: "LeadFinder — Find LinkedIn Leads by Role & Location",
    description:
      "Search LinkedIn for qualified leads by job title, city and country, then export results to CSV.",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
