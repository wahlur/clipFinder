import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { createThemeInitScript } from "@/lib/theme/theme";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "ClipFinder — Multi-channel Twitch clip explorer",
  description:
    "Search clips across up to nine Twitch channels at once, filter and sort the combined results, and organize the moments worth keeping. No account required.",
  applicationName: "ClipFinder",
  keywords: [
    "Twitch",
    "clips",
    "Twitch clips",
    "clip search",
    "multi-channel",
    "streamer clips",
  ],
};

export const viewport: Viewport = {
  themeColor: "#f4f4f5",
  colorScheme: "light",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col">
        {/* Applies a saved theme before the first paint; the class is expected
            to differ from the server markup, so hydration warnings are muted. */}
        <script dangerouslySetInnerHTML={{ __html: createThemeInitScript() }} />
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
