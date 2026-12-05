import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Space_Grotesk, Unbounded } from "next/font/google";
import Script from "next/script";
import { bootScript } from "@/lib/boot-script";
import { Providers } from "@/components/Providers";
import "./globals.css";

const display = Unbounded({ subsets: ["latin"], variable: "--font-unbounded", display: "swap" });
const sans = Space_Grotesk({ subsets: ["latin"], variable: "--font-space-grotesk", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains-mono", display: "swap" });

const title = "Ariqo Banyusila Abrar | AI Engineer · Cyber Security";
const description =
  "Portfolio of Ariqo Banyusila Abrar: AI engineering and cyber security projects, skills and certificates.";

// Icons and the preview image come from files in this folder (icon.svg, favicon.ico, apple-icon.png,
// opengraph-image.png), made by scripts/make_meta_images.py. Next writes their <head> tags itself.
export const metadata: Metadata = {
  metadataBase: new URL("https://piwpiyolett.github.io"),
  title,
  description,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "Ariqo Banyusila Abrar",
    title,
    description,
    locale: "en_US",
    alternateLocale: ["id_ID"],
  },
  twitter: { card: "summary_large_image", title, description },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // lang + --hue are rewritten by bootScript before hydration, hence suppressHydrationWarning.
    <html lang="en" suppressHydrationWarning className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="min-h-dvh bg-bg text-fg">
        {/* beforeInteractive: Next injects this into <head> and runs it before hydration */}
        <Script id="boot" strategy="beforeInteractive">
          {bootScript}
        </Script>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
