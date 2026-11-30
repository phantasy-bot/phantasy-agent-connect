import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { MobileNavProvider } from "@/components/layout/MobileNavContext";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Phantasy Agent Connect",
  description: "Self-hosted connected apps and MCP tools for Phantasy agents.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${inter.variable} dark h-full antialiased`}>
      <body className="h-full overflow-hidden bg-[#0b0b0e] text-zinc-100 font-sans selection:bg-white/15 selection:text-white">
        <MobileNavProvider>{children}</MobileNavProvider>
      </body>
    </html>
  );
}
