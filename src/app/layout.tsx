import type { Metadata } from "next";
import { Plus_Jakarta_Sans, Inter, Manrope, Geist_Mono } from "next/font/google";
import { FormA11yHelper } from "@/components/ui/FormA11yHelper";
import "./globals.css";

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const interFont = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const manropeFont = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Personal Wallet — Lifetime Ledger, Crypto & Forex Journal",
  description:
    "Track lifetime income, expenses, live crypto investments, and your complete Forex trading journal in USD.",
};

const COLOR_SCHEME_INIT_SCRIPT = `
try {
  var saved = localStorage.getItem("color-scheme");
  if (saved === "light" || saved === "dark") {
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute("content", saved);
  }
  var savedFont = localStorage.getItem("pw_font");
  if (savedFont === "inter") {
    document.documentElement.style.setProperty("--font-sans", "var(--font-inter)");
    document.documentElement.dataset.font = "inter";
  } else if (savedFont === "manrope") {
    document.documentElement.style.setProperty("--font-sans", "var(--font-manrope)");
    document.documentElement.dataset.font = "manrope";
  }
} catch (e) {}
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${interFont.variable} ${manropeFont.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: COLOR_SCHEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">
        <FormA11yHelper />
        {children}
      </body>
    </html>
  );
}
