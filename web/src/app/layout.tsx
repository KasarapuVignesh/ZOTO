import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const display = Space_Grotesk({ variable: "--font-space", subsets: ["latin"], weight: ["500", "600", "700"] });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: "ZOTO — Software Development & Dedicated Engineering Teams",
    template: "%s | ZOTO",
  },
  description: SITE.description,
  openGraph: {
    type: "website",
    siteName: "ZOTO",
    title: "ZOTO — Build • Scale • Innovate",
    description: SITE.description,
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${display.variable} font-sans`}>{children}</body>
    </html>
  );
}
