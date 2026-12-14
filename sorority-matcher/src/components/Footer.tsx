import { Link } from 'react-router-dom';
import { Instagram } from 'lucide-react';

// Global site footer — rendered after every route in App.tsx so scene
// pages keep their full-viewport panel and it sits just below the fold,
// while content pages that scroll (Dashboard, About, FAQ) land it at the
// natural bottom. Instagram links out; the rest are in-app routes.
const Footer = () => {
  return (
    <footer className="w-full border-t border-[color:var(--ss-surface-border)] mt-16 py-6">
      <div className="mx-auto w-full max-w-6xl px-5 md:px-8 text-sm text-[color:var(--ss-ink-5)]">
        <div className="flex flex-col items-center justify-center gap-y-3 text-center sm:flex-row sm:flex-wrap sm:gap-x-8">
          <Link to="/" className="font-display italic text-lg text-[color:var(--ss-ink-3)] hover:text-[color:var(--ss-ink-1)] transition-colors">
            <span className="relative -top-0.5">sorora</span>
          </Link>
          <nav aria-label="Site" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link to="/about" className="hover:text-[color:var(--ss-ink-2)] underline-offset-4 hover:underline">About</Link>
            <Link to="/faq" className="hover:text-[color:var(--ss-ink-2)] underline-offset-4 hover:underline">FAQ</Link>
            <Link to="/contact" className="hover:text-[color:var(--ss-ink-2)] underline-offset-4 hover:underline">Contact us</Link>
          </nav>
          <a
            href="https://www.instagram.com/sorora.app/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="@sorora.app on Instagram"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-control px-1 hover:text-[color:var(--ss-ink-2)] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--ss-jade-soft)]"
          >
            <Instagram size={16} className="shrink-0" aria-hidden="true" />
            <span>@sorora.app</span>
          </a>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
