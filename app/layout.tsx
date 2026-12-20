import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { ConditionalBrandChrome } from "@/components/ConditionalBrandChrome";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "Zoftware Reach Out",
  description: "Outreach CRM for Nigerian service businesses — websites & online stores",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        <div className="min-h-screen">
          <ConditionalBrandChrome />
          {children}
        </div>
      </body>
    </html>
  );
}
