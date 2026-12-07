import { Inter, Bricolage_Grotesque, Unbounded } from 'next/font/google';
import type { Metadata } from 'next';
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import { Navbar } from '@/components/Navbar';
import { IntroSplash } from '@/components/IntroSplash';
import { ProfileGate } from '@/components/ProfileGate';
import { ToastProvider } from '@/components/ToastProvider';
import { Logo } from '@/components/Logo';
import { CommandPalette } from '@/components/CommandPalette';
import { PwaRegister } from '@/components/PwaRegister';
import { TvMode } from '@/components/TvMode';
import { ShortcutsHelp } from '@/components/ShortcutsHelp';
import { SpinWheel } from '@/components/SpinWheel';
import { Fx } from '@/components/fx/Fx';
import { WhatsNew } from '@/components/WhatsNew';
import dynamic from 'next/dynamic';
import { SITE_NAME } from '@/lib/brand';
import { getSiteUrl } from '@/lib/site';
import './globals.css';

const ScrollToTop = dynamic(
  () => import('@/components/ScrollToTop').then((m) => ({ default: m.ScrollToTop }))
);

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: `${SITE_NAME} — Movies, TV, Anime & Live Sports`,
    template: `%s · ${SITE_NAME}`,
  },
  description:
    'Movies, TV shows, anime and live sports in one place. Jump in, and pick up right where you left off on any device.',
  // Google Search Console site-ownership verification (unchanged).
  verification: {
    google: 'google-site-verification: googlece7f594820bdf5e8.html',
  },
  openGraph: {
    title: `${SITE_NAME} — Movies, TV, Anime & Live Sports`,
    description:
      'Movies, TV shows, anime and live sports in one place. Jump in, and pick up right where you left off on any device.',
    siteName: SITE_NAME,
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE_NAME} — Movies, TV, Anime & Live Sports`,
    description:
      'Movies, TV shows, anime and live sports in one place. Jump in, and pick up right where you left off on any device.',
  },
};

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });

// Display face - Bricolage Grotesque has real character at large sizes
// (slightly quirky, ink-trap feel) while staying readable in the nav.
const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-bricolage',
});

// Wordmark face - wide, geometric and distinctive, used only for the
// site name (nav + footer) so it reads as a logo, not as body text.
const unbounded = Unbounded({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-brand',
});

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://image.tmdb.org" />
        <link rel="preconnect" href="https://api.themoviedb.org" />
        <link rel="dns-prefetch" href="https://image.tmdb.org" />
        <link rel="dns-prefetch" href="https://api.themoviedb.org" />
        {/* Sets data-lite on <html> synchronously, before first paint,
            so returning visitors who've enabled Lite Mode never see a
            flash of the full heavy UI before it switches off. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var d=document.documentElement,ls=localStorage,ss=sessionStorage,lite=ls.getItem('tigerstream:lite-mode')==='1';d.dataset.lite=lite?'true':'false';var red=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches,p=[];if(!lite&&!red&&!ss.getItem('tigerstream:intro-shown'))p.push('splash');if(!lite&&!ss.getItem('tigerstream:profile-selected'))p.push('gate');if(p.length){d.dataset.boot='pending';d.dataset.bootPending=p.join(',');setTimeout(function(){d.dataset.boot='ready'},7000);}}catch(e){}try{var a=JSON.parse(localStorage.getItem('tigerstream:accent-rgb')||'null');if(a){document.documentElement.style.setProperty('--accent-rgb',a[0]);document.documentElement.style.setProperty('--accent-hover-rgb',a[1]);}document.documentElement.dataset.tv=localStorage.getItem('tigerstream:tv-mode')==='1'?'true':'false';}catch(e){}`,
          }}
        />
      </head>
      <body className={`min-h-screen font-sans ${inter.variable} ${bricolage.variable} ${unbounded.variable}`}>
        {/* Static aurora: three soft pools of blue and violet light behind the glass panels - no
            animation, no blur filter, so it costs almost nothing to
            paint. Removed entirely in Lite Mode. */}
        <div
          aria-hidden="true"
          data-lite-hide="true"
          className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(45%_40%_at_15%_10%,rgba(40,110,220,0.35),transparent_70%),radial-gradient(40%_45%_at_85%_25%,rgba(127,184,217,0.22),transparent_70%),radial-gradient(50%_45%_at_60%_90%,rgba(90,60,200,0.25),transparent_70%)]"
        />

        <div id="boot-cover" aria-hidden="true" />

        <ToastProvider>
          <IntroSplash />
          <ProfileGate />
          <Navbar />
          <CommandPalette />
          <PwaRegister />
          <TvMode />
          <ShortcutsHelp />
          <SpinWheel />
          <Fx />
          <WhatsNew />
          <main>{children}</main>
          <ScrollToTop />
          <footer className="mt-16 glass border-x-0 border-b-0 py-12 text-sm text-ink-3">
            <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-[1fr_auto]">
              <div className="max-w-md">
                <Logo className="text-lg" />
                <p className="mt-3 text-xs leading-relaxed text-ink-3">
                  {SITE_NAME} operates as a content aggregator and does not host any media files on
                  its servers. All content is sourced from third-party providers and embedded
                  services. For copyright concerns or DMCA takedown requests, please contact the
                  respective content providers directly.
                </p>
              </div>
              <nav className="grid grid-cols-2 gap-x-12 gap-y-2.5 sm:grid-cols-4 md:grid-cols-2">
                <a href="/" className="transition hover:text-accent">Home</a>
                <a href="/movies" className="transition hover:text-accent">Movies</a>
                <a href="/tv" className="transition hover:text-accent">TV Shows</a>
                <a href="/anime" className="transition hover:text-accent">Anime</a>
                <a href="/sports" className="transition hover:text-accent">Sports</a>
                <a href="/genres" className="transition hover:text-accent">Genres</a>
                <a href="/history" className="transition hover:text-accent">History</a>
                <a href="/favorites" className="transition hover:text-accent">My List</a>
              </nav>
            </div>
          </footer>
        </ToastProvider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
