import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

const anek = localFont({
  src: "../node_modules/@fontsource-variable/anek-latin/files/anek-latin-latin-wdth-normal.woff2",
  variable: "--font-anek",
  weight: "100 800",
  declarations: [{ prop: "font-stretch", value: "75% 125%" }],
  display: "swap",
});

// Only the Indian rupee sign, which the main file lacks, cut from the same package's latin-ext file
// with fonttools: pyftsubset --unicodes=U+20B9 --flavor=woff2. Downloaded when a page shows one.
const anekRupee = localFont({
  src: "./fonts/anek-latin-rupee.woff2",
  variable: "--font-anek-rupee",
  weight: "100 800",
  declarations: [
    { prop: "font-stretch", value: "75% 125%" },
    { prop: "unicode-range", value: "U+20B9" },
  ],
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: { default: "Expense Tracker", template: "%s | Expense Tracker" },
  description: "Personal expense tracker",
  robots: { index: false },
  appleWebApp: { capable: true, title: "Expenses", statusBarStyle: "black" },
};

export const viewport: Viewport = { themeColor: "#0f1f1a", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${anek.variable} ${anekRupee.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster
          position="top-center"
          mobileOffset={{ top: "max(1rem, env(safe-area-inset-top))", bottom: "calc(80px + env(safe-area-inset-bottom))" }}
          toastOptions={{ style: { maxWidth: "calc(100vw - 32px)" } }}
        />
      </body>
    </html>
  );
}
