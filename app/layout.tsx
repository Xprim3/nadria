import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Geist,
  Geist_Mono,
  Great_Vibes,
  Jost,
  Marcellus,
} from "next/font/google";
import { PublicAmbientBackground } from "@/components/public/ambient/PublicAmbientBackground";
import { getSiteUrl } from "@/lib/seo";
import { connection } from "next/server";
import "./globals.css";

export const dynamic = "force-dynamic";

const display = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const cormorantItalic = Cormorant_Garamond({
  variable: "--font-cormorant-italic",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  style: "italic",
  display: "swap",
});

const marcellus = Marcellus({
  variable: "--font-marcellus",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  display: "swap",
});

const jost = Jost({
  variable: "--font-jost",
  subsets: ["latin", "latin-ext"],
  weight: ["300", "400", "500", "600"],
  display: "swap",
});

const welcomeScript = Great_Vibes({
  variable: "--font-welcome",
  subsets: ["latin", "latin-ext"],
  weight: "400",
  display: "swap",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const siteUrl = getSiteUrl();
const defaultTitle = "Pizzeria Adria in Trier-Quint | Italienisches Restaurant";
const defaultDescription =
  "Pizzeria Adria in Trier-Quint: authentische italienische Küche, Pizza, Pasta und Antipasti. Jetzt Speisekarte ansehen, Tisch reservieren oder Lieferung anfragen.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | Pizzeria Adria Trier-Quint",
  },
  description: defaultDescription,
  applicationName: "Pizzeria Adria",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/favicon-48.png", sizes: "48x48", type: "image/png" },
    ],
    shortcut: "/icons/favicon-48.png",
    apple: {
      url: "/icons/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  keywords: [
    "Pizzeria Trier",
    "Italienisches Restaurant Trier",
    "Pizza Trier-Quint",
    "Pasta Trier",
    "Pizzeria Adria",
    "Reservierung Trier Restaurant",
    "Lieferung Trier Pizza",
  ],
  category: "restaurant",
  creator: "Pizzeria Adria",
  publisher: "Pizzeria Adria",
  formatDetection: {
    email: true,
    address: true,
    telephone: true,
  },
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    siteName: "Pizzeria Adria Trier-Quint",
    locale: "de_DE",
    url: siteUrl,
    title: defaultTitle,
    description: defaultDescription,
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "Pizzeria Adria Trier-Quint" }],
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
    images: ["/twitter-image"],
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
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf7f2",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  await connection();

  return (
    <html
      lang="de"
      data-scroll-behavior="smooth"
      className={`${geistSans.variable} ${geistMono.variable} ${display.variable} ${cormorantItalic.variable} ${marcellus.variable} ${jost.variable} ${welcomeScript.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <PublicAmbientBackground />
        {children}
      </body>
    </html>
  );
}
