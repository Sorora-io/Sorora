import PasswordInput from '../components/PasswordInput';
import { useEffect, useState, useRef, ReactNode } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { stashPendingGroupAction, clearPendingGroupAction, useGroup } from '../contexts/GroupContext';
import { createGroup, requestToJoinGroup, findGroupByJoinCode, groupLabel, MembershipRole } from '../lib/groups';
import Button from '../components/Button';
import SceneShell from '../components/SceneShell';

// The design canvas breaks signup into a set of one-question-per-scene
// steps. This component owns that flow AND the plain email/password
// sign-in scene, choosing which to render based on the URL params
// (?mode=signup&path=join|create) and internal step state.
type SignupPath = 'join' | 'create';
type SignupStep =
  | 'find-chapter'
  | 'chapter-name'
  | 'chapter-school'
  | 'role'
  | 'account';

const Heading = ({ text, italic = false }: { text: string; italic?: boolean }) => (
  <h1
    className={`font-display text-[34px] md:text-[46px] leading-[1.1] font-medium text-[color:var(--ss-ink-1)] whitespace-pre-line ${
      italic ? 'italic' : ''
    }`}
  >
    {text}
  </h1>
);

const Sub = ({ text }: { text: string }) => (
  <p className="mt-4 max-w-lg text-[color:var(--ss-ink-5)] text-base leading-relaxed whitespace-pre-line">
    {text}
  </p>
);

const Login = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const { user, signIn, signUp, sendPasswordReset } = useAuth();
  const { refresh, setActiveGroupId } = useGroup();

  const mergeId = searchParams.get('merge');
  const mergeDestination = mergeId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(mergeId) ? `/account-merge/${mergeId}` : '/dashboard';

  const joinCodeFromLink = searchParams.get('join')?.toUpperCase() ?? '';
  const modeFromLink = searchParams.get('mode');
  const pathFromLink = searchParams.get('path') as SignupPath | null;

  const [mode, setMode] = useState<'signin' | 'signup'>(
    joinCodeFromLink || modeFromLink === 'signup' ? 'signup' : 'signin'
  );
  const [path, setPath] = useState<SignupPath>(
    pathFromLink === 'create' ? 'create' : joinCodeFromLink ? 'join' : pathFromLink ?? 'join'
  );

  const initialStep: SignupStep =
    path === 'create' ? 'chapter-name' : 'find-chapter';
  const [step, setStep] = useState<SignupStep>(initialStep);

  // Form state
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [joinCode, setJoinCode] = useState(joinCodeFromLink);
  const [invitedGroupLabel, setInvitedGroupLabel] = useState('');
  const [resolvedGroupId, setResolvedGroupId] = useState<string | undefined>();

  const [groupName, setGroupName] = useState('');
  const [school, setSchool] = useState('');
  const [role, setRole] = useState<MembershipRole>('big');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  const [forgotMode, setForgotMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetRecipient, setResetRecipient] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetLoading, setResetLoading] = useState(false);

  useEffect(() => {
    if (!joinCodeFromLink) return;
    findGroupByJoinCode(joinCodeFromLink).then(({ group }) => {
      if (group) setInvitedGroupLabel(groupLabel(group));
    }).catch(() => { /* The Continue action provides visible lookup recovery. */ });
  }, [joinCodeFromLink]);

  useEffect(() => {
    if (user && mode === 'signin' && !loading && !forgotMode) navigate(mergeDestination, { replace: true });
  }, [user, mode, loading, forgotMode, navigate, mergeDestination]);

  const finishingChapter = useRef(false);
  const finishChapter = async () => {
    if (finishingChapter.current) return;
    finishingChapter.current = true;
    setLoading(true);
    setError('');
    try {
      let groupId = resolvedGroupId;
      let destination = path === 'create' ? '/dashboard' : '/group/pending';
      if (path === 'create') {
        const result = await createGroup(groupName.trim(), school.trim());
        if (result.error || !result.group) throw new Error(result.error ?? 'Could not create your chapter.');
        groupId = result.group.id;
      } else {
        if (!groupId) throw new Error('Please go back and verify your chapter code.');
        const result = await requestToJoinGroup(groupId, role);
        if (result.error) throw new Error(result.error);
        if (result.membership?.status === 'approved') destination = '/dashboard';
      }
      await refresh();
      setActiveGroupId(groupId!);
      navigate(destination, { replace: true });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not save your chapter. Please try again.');
    } finally {
      finishingChapter.current = false;
      setLoading(false);
    }
  };

  const backTo = (target: SignupStep | 'exit') => () => {
    setError('');
    if (target === 'exit') {
      // location.key === 'default' means this is the first entry in the
      // history stack (deep-link / bookmark). Otherwise the user came from
      // the tour, so pop history to preserve the slide they were on
      // instead of remounting Index and losing its `step` state.
      if (location.key !== 'default') navigate(-1);
      else navigate('/');
    } else {
      setStep(target);
    }
  };

  const validateJoinCode = async () => {
    if (!joinCode.trim()) {
      setError('Please enter your chapter code.');
      return false;
    }
    setLoading(true);
    try {
      const { group, error: codeError } = await findGroupByJoinCode(joinCode);
      if (codeError || !group) {
        setError(codeError ?? 'No chapter found with that code.');
        return false;
      }
      setResolvedGroupId(group.id);
      setInvitedGroupLabel(groupLabel(group));
      return true;
    } catch {
      setError('Could not verify your chapter code. Check your connection and try again.');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const submitAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!firstName.trim() || !lastName.trim() || !email.trim() || !password) {
      setError('Please fill in every field.');
      return;
    }
    setLoading(true);
    const displayName = `${firstName.trim()} ${lastName.trim()}`.trim();
    // Persist before signUp: its auth event can arrive before its promise resolves.
    stashPendingGroupAction(
      path === 'create'
        ? { mode: 'create', email: email.trim(), groupName: groupName.trim(), school: school.trim() }
        : { mode: 'join', email: email.trim(), groupId: resolvedGroupId, role }
    );
    let result;
    try {
      result = await signUp(email.trim(), password, displayName);
    } catch {
      clearPendingGroupAction();
      setError('Could not create your account. Please try again.');
      setLoading(false);
      return;
    }
    const { session, error: signUpError } = result;
    if (signUpError) {
      clearPendingGroupAction();
      setError(signUpError.message);
      setLoading(false);
      return;
    }
    // With email confirmation disabled Supabase returns a session on
    // signup, so drop the user straight into the dashboard; the
    // GroupContext picks up the stashed create/join action from there.
    // If confirmation is on we fall back to the check-your-email note.
    if (session) {
      navigate('/dashboard');
      return;
    }
    setSuccessMessage(
      path === 'create'
        ? 'Check your email to confirm your account. Once confirmed, your chapter will be created automatically.'
        : `Check your email to confirm your account. Once confirmed, your request to join ${invitedGroupLabel} will be submitted automatically.`
    );
    setLoading(false);
  };

  if (successMessage) {
    return (
      <SceneShell centered topRightLabel={null}>
        <Heading text="Check your email." />
        <p role="status" className="mt-6 max-w-lg">{successMessage}</p>
      </SceneShell>
    );
  }

  // -----------------------------------------------------------------------
  // Forgot-password scene
  // -----------------------------------------------------------------------
  if (mode === 'signin' && forgotMode) {
    const handleSendReset = async (e: React.FormEvent) => {
      e.preventDefault();
      if (resetLoading) return;
      const recipient = resetEmail.trim();
      setResetLoading(true);
      setResetError('');
      try {
        const { error } = await sendPasswordReset(recipient);
        if (error) setResetError(error.message);
        else { setResetRecipient(recipient); setResetSent(true); }
      } catch {
        setResetError('Could not send your reset link. Check your connection and try again.');
      } finally {
        setResetLoading(false);
      }
    };

    return (
      <SceneShell
        topRightLabel="Back to sign in"
        onTopRight={() => {
          setForgotMode(false);
          setResetSent(false);
          setResetError('');
        }}
        footer={
          resetSent ? (
            <Button variant="outline" size="lg" onClick={() => setForgotMode(false)}>
              <ArrowLeft size={16} /> Back to sign in
            </Button>
          ) : null
        }
      >
        <Heading text="Send me a reset link." />
        <Sub text="Enter your email and we'll send you a link to set a new password." />

        {resetSent ? (
          <p className="mt-8 ss-surface w-full max-w-md text-[color:var(--ss-ink-2)]">
            Check {resetRecipient} for a link to set a new password.
          </p>
        ) : (
          <form
            onSubmit={handleSendReset}
            className="mt-8 w-full max-w-md flex flex-col gap-4 text-left"
          >
            <div>
              <label className="ss-label" htmlFor="reset-email">Email</label>
              <input
                id="reset-email"
                disabled={resetLoading}
                type="email"
                className="ss-input"
                value={resetEmail}
                onChange={e => setResetEmail(e.target.value)}
                placeholder="you@university.edu"
                required
              />
            </div>
            {resetError && (
              <p className="text-[color:var(--ss-error)] text-sm">{resetError}</p>
            )}
            <Button type="submit" size="lg" fullWidth disabled={resetLoading}>
              {resetLoading ? '...' : 'Send reset link'}
            </Button>
          </form>
        )}
      </SceneShell>
    );
  }

  // -----------------------------------------------------------------------
  // Sign-in scene (plain form)
  // -----------------------------------------------------------------------
  if (mode === 'signin') {
    const handleSignIn = async (e: React.FormEvent) => {
      e.preventDefault();
      setError('');
      setLoading(true);
      try {
        const { error: signInError } = await signIn(email, password);
        if (signInError) setError(signInError.message);
        else navigate(mergeDestination);
      } catch {
        setError('Could not sign in. Check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };

    return (
      <SceneShell topRightLabel={null}>
        <Heading text="Welcome back to sorora." />
        <Sub text="Sign in to jump back into your chapter." />

        {successMessage && (
          <p className="mt-6 ss-surface w-full max-w-md text-[color:var(--ss-ink-2)] text-sm">
            {successMessage}
          </p>
        )}

        <form
          onSubmit={handleSignIn}
          className="mt-8 w-full max-w-md flex flex-col gap-4 text-left"
        >
          <div>
            <label className="ss-label" htmlFor="signin-email">Email</label>
            <input
              id="signin-email"
              type="email"
              className="ss-input"
              value={email}
              onChange={e => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </div>
          <div>
            <label className="ss-label" htmlFor="signin-password">Password</label>
            <PasswordInput
              id="signin-password"
              autoComplete="current-password"
              type="password"
              className="ss-input"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="••••••••"
              required
              minLength={6}
            />
          </div>
          {error && <p className="text-[color:var(--ss-error)] text-sm">{error}</p>}
          <Button type="submit" size="lg" fullWidth disabled={loading}>
            {loading ? '...' : 'Sign in'}
          </Button>
          <div className="flex justify-end">
            <Button
              variant="ghost"
              size="sm"
              className="!min-h-0 !px-3 !py-1 !text-xs"
              onClick={() => {
                setForgotMode(true);
                setError('');
              }}
            >
              Forgot password?
            </Button>
          </div>
        </form>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-1 text-sm">
          <span className="text-[color:var(--ss-ink-5)]">Don’t have an account?</span>
          <Button
            variant="ghost"
            size="sm"
            className="!min-h-[44px] !px-2 font-semibold"
            onClick={() => {
              setMode('signup');
              setStep('find-chapter');
              setPath('join');
              setError('');
              setSuccessMessage('');
            }}
          >
            Sign up
          </Button>
        </div>
      </SceneShell>
    );
  }

  // -----------------------------------------------------------------------
  // Signup wizard scenes
  // -----------------------------------------------------------------------

  const BackButton = ({ target }: { target: SignupStep | 'exit' }) => (
    <Button size="lg" variant="outline" onClick={backTo(target)}>
      <ArrowLeft size={16} /> Back
    </Button>
  );

  const NavRow = ({ children }: { children: ReactNode }) => (
    <div className="flex flex-wrap items-center justify-center gap-3">{children}</div>
  );

  if (step === 'find-chapter') {
    const handleContinue = async () => {
      setError('');
      const ok = await validateJoinCode();
      if (ok) setStep('role');
    };
    return (
      <SceneShell
        topRightLabel={null}
        footer={
          <>
            <NavRow>
              <BackButton target="exit" />
              <Button size="lg" onClick={handleContinue} disabled={loading}>
                {loading ? '...' : 'Continue'} <ArrowRight size={16} />
              </Button>
            </NavRow>
            <Button
              variant="ghost"
              size="sm"
              className="!min-h-[44px] !px-3"
              onClick={() => {
                setError('');
                setPath('create');
                setStep('chapter-name');
              }}
            >
              Create a chapter instead
            </Button>
          </>
        }
      >
        <Heading text="Let’s find your chapter." />
        <Sub text="Enter the code your chapter shared with you." />
        <div className="mt-8 w-full max-w-md text-left">
          <label className="ss-label" htmlFor="join-code">Chapter code</label>
          <input
            id="join-code"
            type="text"
            className="ss-input uppercase tracking-widest"
            value={joinCode}
            onChange={e => setJoinCode(e.target.value.toUpperCase())}
            placeholder="e.g. XK7P2QRT"
          />
          {error && <p className="mt-3 text-[color:var(--ss-error)] text-sm">{error}</p>}
        </div>
      </SceneShell>
    );
  }

  if (step === 'chapter-name') {
    return (
      <SceneShell
        topRightLabel={null}
        footer={
          <NavRow>
            <BackButton target="exit" />
            <Button
              size="lg"
              onClick={() => {
                if (!groupName.trim()) {
                  setError('Please enter your chapter’s name.');
                  return;
                }
                setError('');
                setStep('chapter-school');
              }}
            >
              Continue <ArrowRight size={16} />
            </Button>
          </NavRow>
        }
      >
        <Heading text="What’s your sorority’s name?" italic />
        <Sub text="Use the full name so members know they’re joining the right organization." />
        <div className="mt-8 w-full max-w-md text-left">
          <label className="ss-label" htmlFor="chapter-name-input">Sorority group name</label>
          <input
            id="chapter-name-input"
            type="text"
            className="ss-input"
            value={groupName}
            onChange={e => setGroupName(e.target.value)}
            placeholder="e.g. Alpha Chi Omega"
          />
          {error && <p className="mt-3 text-[color:var(--ss-error)] text-sm">{error}</p>}
        </div>
      </SceneShell>
    );
  }

  if (step === 'chapter-school') {
    return (
      <SceneShell
        topRightLabel={null}
        footer={
          <NavRow>
            <BackButton target="chapter-name" />
            <Button
              size="lg"
              disabled={loading}
              onClick={() => {
                if (!school.trim()) {
                  setError('Please enter your school.');
                  return;
                }
                setError('');
                setRole('admin');
                if (user) void finishChapter();
                else setStep('account');
              }}
            >
              Continue <ArrowRight size={16} />
            </Button>
          </NavRow>
        }
      >
        <Heading text="Where’s your chapter?" />
        <Sub text={groupName || 'Your sorority'} />
        <div className="mt-8 w-full max-w-md text-left">
          <label className="ss-label" htmlFor="school-input">School</label>
          <input
            id="school-input"
            type="text"
            className="ss-input"
            value={school}
            onChange={e => setSchool(e.target.value)}
            placeholder="e.g. New York University"
          />
          {error && <p className="mt-3 text-[color:var(--ss-error)] text-sm">{error}</p>}
        </div>
      </SceneShell>
    );
  }

  if (step === 'role') {
    return (
      <SceneShell
        topRightLabel={null}
        footer={
          <NavRow>
            <BackButton target="find-chapter" />
            <Button size="lg" disabled={loading} onClick={() => { setError(''); if (user) void finishChapter(); else setStep('account'); }}>
              Continue <ArrowRight size={16} />
            </Button>
          </NavRow>
        }
      >
        <Heading text="Are you a Big or a Little?" />
        <Sub
          text={
            invitedGroupLabel
              ? `You’re joining ${invitedGroupLabel}.`
              : 'Choose the role you’re joining as.'
          }
        />
        {error && <p role="alert" className="mt-4 text-[color:var(--ss-error)]">{error}</p>}
        <div className="mt-8 flex flex-col sm:flex-row gap-3">
          {(['big', 'little'] as const).map(r => (
            <Button
              key={r}
              variant={role === r ? 'primary' : 'outline'}
              type="button"
              onClick={() => setRole(r)}
              aria-pressed={role === r}
              className={`px-8 py-3 rounded-control text-[15px] font-medium border transition-colors min-h-[48px] ${
                role === r
                  ? 'bg-[color:var(--ss-jade-deep)] text-white border-transparent'
                  : 'bg-transparent text-[color:var(--ss-ink-2)] border-[color:var(--ss-jade-line)] hover:bg-[color:var(--ss-button-hover)]'
              }`}
            >
              {r === 'big' ? "I'm a Big" : "I'm a Little"}
            </Button>
          ))}
        </div>
      </SceneShell>
    );
  }

  // step === 'account'
  return (
    <SceneShell
      topRightLabel={null}
      footer={
        <NavRow>
          <BackButton target={path === 'create' ? 'chapter-school' : 'role'} />
          <Button
            size="lg"
            type="submit"
            form="account-form"
            disabled={loading}
          >
            {loading ? '...' : 'Create my profile'} <ArrowRight size={16} />
          </Button>
        </NavRow>
      }
    >
      <Heading text="Make yourself at home." italic />
      <Sub text="Start with the basics. You can add more to your profile later." />

      <form
        id="account-form"
        onSubmit={submitAccount}
        className="mt-8 w-full max-w-md flex flex-col gap-4 text-left"
      >
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="ss-label" htmlFor="first-name">First name</label>
            <input
              id="first-name"
              type="text"
              className="ss-input"
              value={firstName}
              onChange={e => setFirstName(e.target.value)}
              placeholder="Jade"
              required
            />
          </div>
          <div>
            <label className="ss-label" htmlFor="last-name">Last name</label>
            <input
              id="last-name"
              type="text"
              className="ss-input"
              value={lastName}
              onChange={e => setLastName(e.target.value)}
              placeholder="Leong"
              required
            />
          </div>
        </div>
        <div>
          <label className="ss-label" htmlFor="signup-email">Email</label>
          <input
            id="signup-email"
            type="email"
            className="ss-input"
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@university.edu"
            required
          />
        </div>
        <div>
          <label className="ss-label" htmlFor="signup-password">Password</label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            type="password"
            className="ss-input"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Choose a password"
            required
            minLength={6}
          />
        </div>
        {error && <p className="text-[color:var(--ss-error)] text-sm">{error}</p>}
      </form>
    </SceneShell>
  );
};

export default Login;
