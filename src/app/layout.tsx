import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mamala Bridge · Flood Monitoring Dashboard",
  description:
    "IoT-Based Water-Level Monitoring System with Threshold-Based Siren Warning at Mamala Bridge, Barangay Casisang, Malaybalay City, Bukidnon",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen antialiased selection:bg-[#dca846]/25 selection:text-[#1e1e1c]">
        {children}
      </body>
    </html>
  );
}
