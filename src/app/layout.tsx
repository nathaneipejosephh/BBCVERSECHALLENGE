import type { Metadata } from "next";
import { Outfit, Lora, JetBrains_Mono } from 'next/font/google';
import "./globals.css";

// UI font — geometric sans, clean but not Inter-boring
const outfit = Outfit({
  subsets: ['latin'],
  variable: '--font-ui',
  weight: ['300', '400', '500', '600', '700', '800'],
  display: 'swap',
});

// Verse / scripture text — serif with italic axis, feels right for scripture
const lora = Lora({
  subsets: ['latin'],
  variable: '--font-verse',
  style: ['normal', 'italic'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
});

// Monospace — verse refs, scores, timestamps
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  weight: ['400', '500', '700'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: "BBC Verse Challenge — Admin",
  description: "Bible verse memorization challenge tracker for BBC church community.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${outfit.variable} ${lora.variable} ${jetbrainsMono.variable}`}>
      <body style={{ background: 'var(--bg)', color: 'var(--txt)', minHeight: '100vh' }}>
        {children}
      </body>
    </html>
  );
}
