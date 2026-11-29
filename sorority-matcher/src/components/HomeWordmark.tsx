import { useNavigate } from 'react-router-dom';
import Button from './Button';

export default function HomeWordmark() {
  const navigate = useNavigate();

  return (
    <Button
      variant="ghost"
      className="ss-wordmark !min-h-[44px] !px-1 !py-0 !text-2xl font-display italic !font-medium !text-[color:var(--ss-ink-1)]"
      onClick={() => navigate('/')}
      aria-label="Sorora home"
    >
      sorora
    </Button>
  );
}
