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

export const metadata: Metadata = {
  title: { default: "Expense Tracker", template: "%s | Expense Tracker" },
  description: "Personal expense tracker",
  robots: { index: false },
};

export const viewport: Viewport = { themeColor: "#0e1117", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${anek.variable}`}>
      <body className="min-h-dvh font-sans antialiased">
        {children}
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
