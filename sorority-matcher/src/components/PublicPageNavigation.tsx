import { useNavigate } from 'react-router-dom';
import Button from './Button';

const pages = [
  { path: '/', label: 'Home' },
  { path: '/about', label: 'About' },
  { path: '/faq', label: 'FAQ' },
  { path: '/contact', label: 'Contact' },
];

export default function PublicPageNavigation({ currentPage }: { currentPage: string }) {
  const navigate = useNavigate();

  return (
    <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-1">
      <span className="font-display text-2xl font-medium italic text-[color:var(--ss-ink-1)]">sorora</span>
      <nav aria-label="Site navigation" className="flex flex-wrap items-center gap-1">
        {pages.map(({ path, label }) => (
          <Button
            key={path}
            variant="ghost"
            size="sm"
            className={`!min-h-[44px] !px-2.5 ${currentPage === path ? '!bg-[color:var(--ss-selection-bg)] !text-[color:var(--ss-selection-text)]' : ''}`}
            aria-current={currentPage === path ? 'page' : undefined}
            onClick={() => navigate(path)}
          >
            {label}
          </Button>
        ))}
      </nav>
    </div>
  );
}
