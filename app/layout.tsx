import type {Metadata} from 'next';
import { Inter, Cinzel } from 'next/font/google';
import './globals.css'; // Global styles

const inter = Inter({ subsets: ['latin'], variable: '--font-sans' });
const cinzel = Cinzel({ subsets: ['latin'], variable: '--font-cinzel' });

export const metadata: Metadata = {
  title: 'Dark Dungeons Delvers',
  description: 'Dungeonpunk Generator',
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className={`${inter.variable} ${cinzel.variable}`}>
      <body className="font-sans antialiased bg-zinc-950 text-zinc-200" suppressHydrationWarning>{children}</body>
    </html>
  );
}
