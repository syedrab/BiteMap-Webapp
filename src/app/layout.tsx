import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Header } from "@/components/layout/header";
import { VideoModal } from "@/components/video/video-modal";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BiteMap - Discover Food Through Creators You Trust",
  description: "AI-powered food discovery platform. Find the best places to eat through trusted food creators.",
  keywords: ["food", "restaurants", "discovery", "creators", "reviews", "food videos"],
  authors: [{ name: "BiteMap" }],
  openGraph: {
    title: "BiteMap - Discover Food Through Creators You Trust",
    description: "AI-powered food discovery platform. Find the best places to eat through trusted food creators.",
    url: "https://webapp.bitemap.fun",
    siteName: "BiteMap",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "BiteMap - Discover Food Through Creators You Trust",
    description: "AI-powered food discovery platform. Find the best places to eat through trusted food creators.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <Providers>
          <div className="relative min-h-screen flex flex-col">
            <Header />
            <main className="flex-1">{children}</main>
          </div>
          <VideoModal />
        </Providers>
      </body>
    </html>
  );
}
