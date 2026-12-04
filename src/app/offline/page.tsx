import { Logo } from '@/components/Logo';

export const dynamic = 'force-static';

export const metadata = { title: 'Offline' };

export default function OfflinePage() {
  return (
    <div className="flex min-h-[80vh] flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo className="text-3xl" />
      <h1 className="font-display text-3xl font-bold text-ink-1">You’re offline</h1>
      <p className="max-w-sm text-sm text-ink-3">
        Check your connection and try again. Streaming needs the internet, but everything else will be
        back as soon as you’re online.
      </p>
      <a
        href="/"
        className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-[#0A1F2B] transition hover:bg-accent-hover"
      >
        Try again
      </a>
    </div>
  );
}
