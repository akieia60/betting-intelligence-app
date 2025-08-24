import type { Metadata } from "next";
import { Inter } from 'next/font/google'
import "./globals.css";
import { Navigation } from '@/components/layout/navigation'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Betting Intelligence - Multi-Sport Prop Finder',
  description: 'Advanced betting intelligence platform with edge scoring algorithms, prop finder, and exploitability analysis for MLB, NFL, and NBA.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-gray-50">
          <Navigation />
          
          {/* Main Content */}
          <div className="lg:pl-64">
            <main className="min-h-screen">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
