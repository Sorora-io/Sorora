import { useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useGroup } from '../contexts/GroupContext';
import { useMyProfile } from '../hooks/useMyProfile';
import Button from '../components/Button';
import SceneShell, { SceneDots } from '../components/SceneShell';

interface Slide {
  heading: string;
  body?: string;
}

const SLIDES: Slide[] = [
  {
    heading: 'Big–Little matching,\nmade simpler.',
    body: 'One place to collect preferences, keep your chapter organized, and bring pairings together.',
  },
  {
    heading: 'Everyone’s preferences.\nOne clear process.',
    body: 'Bigs and Littles submit their own rankings. Your chapter can see what’s ready and what still needs attention.',
  },
  {
    heading: 'Less coordinating.\nMore confidence.',
    body: 'Your admin reviews submissions and generates pairings from your chapter’s preferences and matching rules.',
  },
  {
    heading: 'Join or create a chapter',
  },
];

const CHAPTER_PATHS = [
  { value: 'join', label: 'Join a chapter', description: 'I have a code from my chapter.' },
  { value: 'create', label: 'Create a chapter', description: 'I’m setting up my chapter on Sorora.' },
] as const;

const Heading = ({ text }: { text: string }) => (
  <h1 className="font-display text-[38px] md:text-[56px] leading-[1.05] font-medium text-[color:var(--ss-ink-1)] whitespace-pre-line">
    {text}
  </h1>
);

const OpeningWordmark = () => (
  <h1
    className="font-display text-[color:var(--ss-ink-1)] leading-none"
    style={{
      fontSize: 'clamp(72px, 15vw, 136px)',
      letterSpacing: '-7px',
      fontWeight: 500,
    }}
  >
    sorora
  </h1>
);

const Index = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { memberships, membership, initialized, error: membershipError } = useGroup();
  const [searchParams] = useSearchParams();

  const { data: profile, isPending: profilePending } = useMyProfile();

  const signedIn = !!user;

  // Only confirmed chapter members skip the entry screen. Pending members and
  // failed membership requests retain their onboarding or recovery path.
  if (signedIn && initialized && !membershipError && membership?.status === 'approved') {
    return <Navigate to="/dashboard" replace />;
  }

  if (signedIn) {
    return (
      <SceneShell
        centered
        showHeader={false}
        topRightLabel={null}
        footer={
          <Button size="lg" onClick={() => navigate('/dashboard')}>
            Go to my dashboard
          </Button>
        }
      >
        <h1 className="font-display text-[38px] md:text-[56px] leading-[1.05] font-medium text-[color:var(--ss-ink-1)] min-h-[2.1em]" aria-busy={profilePending}>
          {profilePending ? (
            <>
              Welcome back
              <span role="status" aria-label="Loading your profile" className="block mx-auto mt-2 h-[0.85em] w-40 rounded-lg bg-[color:var(--ss-pill-bg)] motion-safe:animate-pulse" />
            </>
          ) : (
            <>Welcome back{profile?.name?.trim() ? <>,<br />{profile.name.trim().split(/\s+/)[0]}.</> : '.'}</>
          )}
        </h1>
        <p className="mt-6 max-w-lg text-[color:var(--ss-ink-5)] text-lg min-h-[3.5em]">
          {!initialized ? (
            <span role="status" aria-label="Loading your chapter" className="block mt-1 h-5 w-64 max-w-full rounded bg-[color:var(--ss-pill-bg)] motion-safe:animate-pulse" />
          ) : membershipError ? (
            'Your chapter information is temporarily unavailable.'
          ) : memberships.length > 0
            ? 'Everything you need for your chapter is a click away.'
            : "You haven't joined a chapter yet. Let's fix that."}
        </p>
      </SceneShell>
    );
  }

  return searchParams.get('tour') === '1' ? (
    <PublicTour />
  ) : (
    <SceneShell
      centered
      showHeader={false}
      footer={<Button size="lg" onClick={() => navigate('/?tour=1')}>Take the tour</Button>}
    >
      <OpeningWordmark />
    </SceneShell>
  );
};

const PublicTour = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [chapterPath, setChapterPath] = useState<typeof CHAPTER_PATHS[number]['value'] | null>(null);
  const slideIndex = step - 1;
  const slide = SLIDES[slideIndex];
  const isLastSlide = step === SLIDES.length;

  return (
    <SceneShell
      stable
      showHeader={false}
      footer={
        <>
          <div className="ss-intro-actions grid w-full max-w-xs grid-cols-2 gap-3">
            <Button
              size="lg"
              variant="outline"
              className="!px-3"
              onClick={() => {
                if (isLastSlide) setChapterPath(null);
                if (step === 1) navigate('/', { replace: true });
                else setStep(step - 1);
              }}
            >
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </Button>
            <Button
              size="lg"
              className="!px-3"
              disabled={isLastSlide && !chapterPath}
              onClick={() => {
                if (!isLastSlide) setStep(step + 1);
                else if (chapterPath) navigate(`/login?mode=signup&path=${chapterPath}`);
              }}
            >
              Continue <ArrowRight size={16} aria-hidden="true" />
            </Button>
          </div>
          <SceneDots current={slideIndex} total={SLIDES.length} />
        </>
      }
    >
      <div className="ss-kicker">{`${step} / ${SLIDES.length}`}</div>
      <Heading text={slide.heading} />
      {slide.body && (
        <p className="mt-6 max-w-xl text-[color:var(--ss-ink-5)] text-lg leading-relaxed">{slide.body}</p>
      )}
      {isLastSlide && (
        <fieldset className="mt-6 grid w-full max-w-md gap-2 text-left">
          <legend className="sr-only">Chapter setup</legend>
          {CHAPTER_PATHS.map(({ value, label, description }) => (
            <label key={value} className="flex cursor-pointer items-start gap-3 rounded-control border border-[color:var(--ss-input-border)] px-4 py-3 has-[:checked]:border-[color:var(--ss-selection-border)] has-[:checked]:bg-[color:var(--ss-selection-bg)]">
              <input
                type="radio"
                name="chapter-path"
                value={value}
                checked={chapterPath === value}
                onChange={() => setChapterPath(value)}
                className="mt-1 h-4 w-4 shrink-0 accent-[color:var(--ss-jade-deep)]"
              />
              <span>
                <span className="block text-sm font-semibold text-[color:var(--ss-ink-1)]">{label}</span>
                <span className="ss-caption block">{description}</span>
              </span>
            </label>
          ))}
        </fieldset>
      )}
    </SceneShell>
  );
};

export default Index;
