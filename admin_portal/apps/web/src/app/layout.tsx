import type { Metadata } from "next";
import { Geist } from "next/font/google";
import { Providers } from "@/providers/Providers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "SYNJAL Authority Portal",
  description: "Intelligent Pump Scheduling and Water Audit Copilot for Odisha's Lift Irrigation Schemes",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
