import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: 'TempMail Pro',
  description: 'iOS Styled Modern Temp Mail',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} antialiased dark`}>
      <body className="bg-[#1c1c1e] text-[#f5f5f7] min-h-screen relative overflow-hidden" suppressHydrationWarning>
        {/* Subtle Background Orbs to enhance the glassmorphism effect */}
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-purple-600/30 blur-[120px] rounded-full pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] bg-blue-600/20 blur-[120px] rounded-full pointer-events-none" />
        
        {/* The main container acts like a mobile screen frame on desktop */}
        <div className="relative w-full max-w-md mx-auto h-[100dvh] flex flex-col bg-transparent md:border-x md:border-white/10 md:shadow-2xl">
           {children}
        </div>
      </body>
    </html>
  );
}
