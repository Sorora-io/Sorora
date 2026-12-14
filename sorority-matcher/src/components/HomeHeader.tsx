import PublicPageNavigation from './PublicPageNavigation';
import PageHeader from './PageHeader';

export default function HomeHeader({ currentPage = '/' }: { currentPage?: string }) {
  return <div className="w-full border-b border-[color:var(--ss-surface-border)] bg-white/40">
    <PageHeader role="banner" aria-label="Main header" className="mx-auto w-full max-w-6xl px-5 py-5 md:px-8">
      <PublicPageNavigation currentPage={currentPage} />
    </PageHeader>
  </div>;
}
