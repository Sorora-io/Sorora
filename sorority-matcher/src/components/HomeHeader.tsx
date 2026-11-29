import HomeWordmark from './HomeWordmark';
import PageHeader from './PageHeader';

export default function HomeHeader() {
  return <div className="w-full border-b border-[color:var(--ss-surface-border)] bg-white/40">
    <PageHeader role="banner" aria-label="Main header" className="mx-auto w-full max-w-6xl px-5 py-5 md:px-8">
      <HomeWordmark />
    </PageHeader>
  </div>;
}
