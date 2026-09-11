import type {Metadata} from 'next';
import './globals.css'; // Global styles

export const metadata: Metadata = {
  title: 'The Skeld 3D - Social Deduction',
  description: 'A 3D multiplayer social deduction game inspired by Among Us set on The Skeld spaceship, featuring serverless WebRTC multiplayer, procedural 3D map, tasks, sabotage, and meetings.',
  openGraph: {
    title: 'The Skeld 3D - Social Deduction',
    description: 'A 3D multiplayer social deduction game inspired by Among Us set on The Skeld spaceship, featuring serverless WebRTC multiplayer, procedural 3D map, tasks, sabotage, and meetings.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'The Skeld 3D - Social Deduction',
    description: 'A 3D multiplayer social deduction game inspired by Among Us set on The Skeld spaceship.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" className="dark bg-slate-950 text-slate-100 antialiased overflow-hidden select-none">
      <body suppressHydrationWarning className="h-[100dvh] w-[100dvw] overflow-hidden bg-slate-950 touch-none">
        {children}
      </body>
    </html>
  );
}
