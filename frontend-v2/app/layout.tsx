import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'AgriSense v2 — Precision Agricultural Intelligence',
  description: 'Next-generation agricultural intelligence engine featuring autonomous soil modeling, pathology computer vision, and wholesale market forecasts.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="v2-canvas min-h-screen text-[#121814] bg-[#F8F7F4] selection:bg-[#0E2A1C] selection:text-white antialiased">
        {children}
      </body>
    </html>
  );
}
