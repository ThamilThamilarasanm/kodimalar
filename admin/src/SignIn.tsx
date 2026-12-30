import { useEffect, useState, type ReactNode } from 'react';
import { messageFor } from './errors.ts';
import { auth, isAdmin } from './supabase.ts';

type Step =
  | { name: 'loading' }
  | { name: 'failed'; message: string }
  | { name: 'password' }
  | { name: 'set up' }
  | { name: 'code'; factorId: string }
  | { name: 'not admin' }
  | { name: 'ready' };

type Setup = { factorId: string; qrCode: string; secret: string };

async function findStep(): Promise<Step> {
  const { data: { session } } = await auth.getSession();
  if (!session) return { name: 'password' };

  const level = await auth.mfa.getAuthenticatorAssuranceLevel();
  if (level.error) throw level.error;
  if (level.data.currentLevel === 'aal2') {
    return { name: (await isAdmin()) ? 'ready' : 'not admin' };
  }
  const factors = await auth.mfa.listFactors();
  if (factors.error) throw factors.error;
  const verified = factors.data.totp[0];
  return verified ? { name: 'code', factorId: verified.id } : { name: 'set up' };
}

async function startSetup(): Promise<Setup> {
  // An abandoned earlier attempt would block a new one.
  const factors = await auth.mfa.listFactors();
  if (factors.error) throw factors.error;
  for (const factor of factors.data.all.filter((f) => f.status === 'unverified')) {
    await auth.mfa.unenroll({ factorId: factor.id });
  }
  const { data, error } = await auth.mfa.enroll({ factorType: 'totp', issuer: 'Kodimalar Admin' });
  if (error) throw error;
  return { factorId: data.id, qrCode: data.totp.qr_code, secret: data.totp.secret };
}

/** Shows the page only to an admin who finished both sign-in steps. */
export function SignInGate({ children }: { children: ReactNode }) {
  const [step, setStep] = useState<Step>({ name: 'loading' });

  const refresh = () =>
    findStep().then(setStep, (error) => setStep({ name: 'failed', message: messageFor(error) }));

  useEffect(() => {
    void refresh();
    const { data } = auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setStep({ name: 'password' });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (step.name === 'ready') return children;
  return (
    <main className="sign-in">
      <img src="/logo/logo-stacked.svg" alt="Kodimalar" width={180} />
      {step.name === 'loading' && <p role="status">Loading…</p>}
      {step.name === 'failed' && (
        <>
          <p role="alert" className="message error">{step.message}</p>
          <button className="primary" onClick={() => void refresh()}>Try again</button>
        </>
      )}
      {step.name === 'password' && <PasswordForm onDone={refresh} />}
      {step.name === 'set up' && <SetUp onDone={refresh} />}
      {step.name === 'code' && (
        <>
          <h1>Enter your code</h1>
          <p>Open the authenticator app on your phone and enter the code for Kodimalar Admin.</p>
          <CodeForm factorId={step.factorId} onDone={refresh} />
        </>
      )}
      {step.name === 'not admin' && (
        <p role="alert" className="message error">
          This account may not use the admin page. Sign out and use an admin account.
        </p>
      )}
      {!['loading', 'password'].includes(step.name) && (
        <button className="link" onClick={() => void auth.signOut({ scope: 'local' })}>Sign out</button>
      )}
    </main>
  );
}

/** Runs one attempt at a time and keeps its error message. */
function useAttempt() {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const attempt = async (run: () => Promise<unknown>) => {
    setBusy(true);
    setMessage('');
    try {
      await run();
    } catch (error) {
      setMessage(messageFor(error));
    } finally {
      setBusy(false);
    }
  };
  const alert = message && <p role="alert" className="message error">{message}</p>;
  return { busy, alert, attempt };
}

function PasswordForm({ onDone }: { onDone: () => Promise<void> }) {
  const { busy, alert, attempt } = useAttempt();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void attempt(async () => {
          const { error } = await auth.signInWithPassword({
            email: String(form.get('email')).trim(),
            password: String(form.get('password')),
          });
          if (error) throw error;
          await onDone();
        });
      }}
    >
      <h1>Sign in</h1>
      <label>Email<input name="email" type="email" autoComplete="username" required /></label>
      <label>
        Password
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {alert}
      <button className="primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button>
    </form>
  );
}

function SetUp({ onDone }: { onDone: () => Promise<void> }) {
  const [setup, setSetup] = useState<Setup>();
  const { busy, alert, attempt } = useAttempt();
  if (!setup) {
    return (
      <>
        <h1>Protect your account</h1>
        <p>
          Signing in needs a code from your phone as well as your password. First install an
          authenticator app, such as Google Authenticator, from the Play Store.
        </p>
        {alert}
        <button
          className="primary"
          disabled={busy}
          onClick={() => void attempt(async () => setSetup(await startSetup()))}
        >
          I have the app
        </button>
      </>
    );
  }
  return (
    <>
      <h1>Add Kodimalar to the app</h1>
      <p>In the authenticator app, choose <strong>+</strong>, then <strong>Scan a QR code</strong>.</p>
      <img className="qr" src={setup.qrCode} alt="QR code for the authenticator app" />
      <p>
        On the same phone? Choose <strong>Enter a setup key</strong> and use:{' '}
        <code>{setup.secret}</code>
      </p>
      <CodeForm factorId={setup.factorId} onDone={onDone} />
    </>
  );
}

function CodeForm({ factorId, onDone }: { factorId: string; onDone: () => Promise<void> }) {
  const { busy, alert, attempt } = useAttempt();
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const code = String(new FormData(event.currentTarget).get('code')).replace(/\s/g, '');
        void attempt(async () => {
          const { error } = await auth.mfa.challengeAndVerify({ factorId, code });
          if (error) throw error;
          await onDone();
        });
      }}
    >
      <label>
        6-digit code
        <input
          name="code" inputMode="numeric" autoComplete="one-time-code"
          pattern="\s*\d{3}\s*\d{3}\s*" title="The 6 digits shown in the app" required
        />
      </label>
      {alert}
      <button className="primary" disabled={busy}>{busy ? 'Checking…' : 'Continue'}</button>
    </form>
  );
}
