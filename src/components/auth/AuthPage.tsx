import React, { useEffect, useState } from 'react';
import { useSignIn, useSignUp } from '@clerk/react/legacy';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  RotateCw,
  User as UserIcon,
} from 'lucide-react';
import { notify } from '../../lib/notifications';
import { sound } from '../../lib/audio/soundEngine';
import { extractClerkErrorMessage } from '../../utils/errors';
import { getPasswordStrength } from '../../utils/formatters';
import { BrandMark, BrandWordmark } from '../ui/BrandMark';
import { OAuthButtons } from './OAuthButtons';

export interface AuthPageProps {
  onAuthSuccess?: (user: unknown, token: string) => void;
  initialMode?: 'login' | 'signup';
  onBackToHome?: () => void;
}

export function AuthPage({ initialMode = 'login', onBackToHome }: AuthPageProps) {
  const { isLoaded: isSignInLoaded, signIn, setActive: setSignInActive } = useSignIn();
  const { isLoaded: isSignUpLoaded, signUp, setActive: setSignUpActive } = useSignUp();

  const [isLogin, setIsLogin] = useState(initialMode !== 'signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [verifying, setVerifying] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [resending, setResending] = useState(false);

  useEffect(() => {
    setIsLogin(initialMode !== 'signup');
    setError(null);
    setVerifying(false);
  }, [initialMode]);

  const switchMode = (login: boolean) => {
    setIsLogin(login);
    setError(null);
    setVerifying(false);
  };

  const strength = !isLogin ? getPasswordStrength(password) : null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignInLoaded || !signIn) return;
    setLoading(true);
    setError(null);

    try {
      const result = await signIn.create({
        identifier: email.trim(),
        password,
      });

      if (result.status === 'complete') {
        await setSignInActive({ session: result.createdSessionId });
        notify.success('Signed in to Obsidian Code');
        sound.checkpointSaved();
      } else {
        setError(`Additional verification required (${result.status})`);
      }
    } catch (err: unknown) {
      const msg = extractClerkErrorMessage(
        err,
        'Authentication failed. Please check your credentials.'
      );
      setError(msg);
      notify.error('Sign In Failed', msg);
      sound.executionFailed();
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignUpLoaded || !signUp) return;
    setLoading(true);
    setError(null);

    if (password.length < 8) {
      const msg = 'Password must be at least 8 characters long.';
      setError(msg);
      notify.error('Sign Up Failed', msg);
      setLoading(false);
      return;
    }

    try {
      const result = await signUp.create({
        emailAddress: email.trim(),
        password,
        firstName: name.trim(),
      });

      if (result.status === 'complete') {
        await setSignUpActive({ session: result.createdSessionId });
        notify.success(`Welcome to Obsidian Code, ${name.trim()}!`);
        sound.checkpointSaved();
      } else if (result.status === 'missing_requirements') {
        await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
        setVerifying(true);
        notify.info(`Verification code sent to ${email.trim()}`);
      } else {
        setError(`Sign up status: ${result.status}`);
      }
    } catch (err: unknown) {
      const msg = extractClerkErrorMessage(
        err,
        'Failed to create account. Please check your details.'
      );
      setError(msg);
      notify.error('Sign Up Failed', msg);
      sound.executionFailed();
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isSignUpLoaded || !signUp) return;
    setLoading(true);
    setError(null);

    try {
      const result = await signUp.attemptEmailAddressVerification({
        code: verificationCode.trim(),
      });

      if (result.status === 'complete') {
        await setSignUpActive({ session: result.createdSessionId });
        notify.success('Email verified successfully! Welcome to Obsidian Code.');
        sound.checkpointSaved();
      } else {
        setError(`Verification status: ${result.status}`);
      }
    } catch (err: unknown) {
      const msg = extractClerkErrorMessage(
        err,
        'Invalid or expired verification code.'
      );
      setError(msg);
      notify.error('Verification Failed', msg);
      sound.executionFailed();
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    if (!isSignUpLoaded || !signUp) return;
    setResending(true);
    setError(null);

    try {
      await signUp.prepareEmailAddressVerification({ strategy: 'email_code' });
      notify.success('A new verification code has been sent to your email.');
    } catch (err: unknown) {
      const msg = extractClerkErrorMessage(err, 'Failed to resend code');
      setError(msg);
    } finally {
      setResending(false);
    }
  };

  const handleOAuth = async (strategy: 'oauth_google' | 'oauth_github') => {
    if (isLogin && (!isSignInLoaded || !signIn)) return;
    if (!isLogin && (!isSignUpLoaded || !signUp)) return;

    setError(null);
    setLoading(true);
    const providerName = strategy === 'oauth_google' ? 'Google' : 'GitHub';
    const redirectUrl = `${window.location.origin}/sso-callback`;
    const redirectUrlComplete = `${window.location.origin}/`;

    try {
      if (isLogin && signIn) {
        await signIn.authenticateWithRedirect({
          strategy,
          redirectUrl,
          redirectUrlComplete,
          continueSignUp: true,
        });
      } else if (signUp) {
        await signUp.authenticateWithRedirect({
          strategy,
          redirectUrl,
          redirectUrlComplete,
          continueSignIn: true,
        });
      }
    } catch (err: unknown) {
      const msg = extractClerkErrorMessage(err, `${providerName} authentication failed`);
      setError(msg);
      notify.error('OAuth Failed', msg);
      setLoading(false);
    }
  };

  return (
    <div className="h-dvh w-full overflow-y-auto bg-parchment bg-grid-surface p-4 sm:p-6 flex select-none relative transition-colors duration-150">
      <div className="m-auto w-full max-w-110 flex flex-col gap-4">
        <div className="w-full glass-modal rounded-2xl p-6 sm:p-8 relative overflow-hidden">
          {onBackToHome ? (
            <div className="mb-3">
              <button
                type="button"
                onClick={onBackToHome}
                className="btn-ghost px-2 py-1 text-[12px] -ml-2"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Back to overview</span>
              </button>
            </div>
          ) : null}
          <div className="text-center mb-6">
            <BrandMark className="w-16 h-16 text-ink mx-auto mb-3" />
            <h1 className="text-[32px] leading-[1.1] text-ink">
              <BrandWordmark />
            </h1>
            <p className="text-[13px] text-driftwood mt-1">
              Collaborative code editor
            </p>
          </div>

          {verifying ? (
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <div className="text-center mb-4">
                <div className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/6 border border-white/9 text-amber mb-2.5 inset-glow">
                  <KeyRound className="w-4 h-4" />
                </div>
                <h2 className="headline-sm text-ink">Verify Your Email</h2>
                <p className="text-[13px] text-driftwood mt-1">
                  Enter the 6-digit code sent to{' '}
                  <span className="font-mono text-[12px] text-ink font-medium">{email}</span>
                </p>
              </div>

              {error ? (
                <div
                  role="alert"
                  id="auth-error-message"
                  className="text-[12.5px] text-crimson bg-crimson/10 border border-crimson/20 rounded-lg px-3 py-2 flex items-center gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-crimson" />
                  <span>{error}</span>
                </div>
              ) : null}

              <div>
                <label
                  htmlFor="verification-code"
                  className="text-[12px] font-medium text-driftwood block mb-1.5"
                >
                  Verification Code
                </label>
                <input
                  id="verification-code"
                  name="verificationCode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  spellCheck={false}
                  required
                  maxLength={6}
                  placeholder="123456…"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value)}
                  aria-invalid={!!error}
                  aria-describedby={error ? 'auth-error-message' : undefined}
                  className="input-atelier w-full h-11 text-center text-lg font-mono tracking-[0.35em] tabular-nums"
                />
              </div>

              <button
                type="submit"
                disabled={loading || verificationCode.trim().length === 0}
                className="btn-primary w-full h-10 text-[13.5px] rounded-[9px] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer"
              >
                <span>{loading ? 'Verifying…' : 'Verify & Continue'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-between pt-2 text-[12px]">
                <button
                  type="button"
                  onClick={() => {
                    setVerifying(false);
                    setError(null);
                    setVerificationCode('');
                  }}
                  className="btn-ghost px-2 py-1 text-[12.5px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Back to Sign Up</span>
                </button>
                <button
                  type="button"
                  onClick={handleResendCode}
                  disabled={resending}
                  className="text-amber hover:underline flex items-center gap-1 cursor-pointer font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RotateCw className={`w-3 h-3 ${resending ? 'animate-spin' : ''}`} />
                  <span>{resending ? 'Sending…' : 'Resend Code'}</span>
                </button>
              </div>
            </form>
          ) : (
            <>
              <div
                role="tablist"
                aria-label="Authentication mode"
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault();
                    switchMode(!isLogin);
                  }
                }}
                className="flex apple-segmented p-1 rounded-lg mb-5"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={isLogin}
                  onClick={() => switchMode(true)}
                  className={`flex-1 py-1.5 text-[12.5px] font-medium rounded-[7px] whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer ${
                    isLogin
                      ? 'apple-segment-active text-ink'
                      : 'text-driftwood hover:text-ink'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={!isLogin}
                  onClick={() => switchMode(false)}
                  className={`flex-1 py-1.5 text-[12.5px] font-medium rounded-[7px] whitespace-nowrap transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer ${
                    !isLogin
                      ? 'apple-segment-active text-ink'
                      : 'text-driftwood hover:text-ink'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error ? (
                <div
                  role="alert"
                  id="auth-error-message"
                  className="text-[12.5px] text-crimson bg-crimson/10 border border-crimson/20 rounded-lg px-3 py-2 flex items-center gap-2 mb-4"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 text-crimson" />
                  <span>{error}</span>
                </div>
              ) : null}

              <form onSubmit={isLogin ? handleSignIn : handleSignUp} className="space-y-4">
                {!isLogin ? (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="text-[12px] font-medium text-driftwood block mb-1.5"
                    >
                      Full Name
                    </label>
                    <div className="relative">
                      <UserIcon className="w-4 h-4 text-ash absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="auth-name"
                        name="name"
                        type="text"
                        required
                        autoComplete="name"
                        placeholder="Your name…"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        aria-invalid={!!error}
                        aria-describedby={error ? 'auth-error-message' : undefined}
                        className="input-atelier w-full h-9.5 pl-9 pr-3 text-[13px]"
                      />
                    </div>
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="text-[12px] font-medium text-driftwood block mb-1.5"
                  >
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-ash absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-email"
                      name="email"
                      type="email"
                      required
                      autoComplete="email"
                      spellCheck={false}
                      placeholder="you@example.com…"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      aria-invalid={!!error}
                      aria-describedby={error ? 'auth-error-message' : undefined}
                      className="input-atelier w-full h-9.5 pl-9 pr-3 text-[13px]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="text-[12px] font-medium text-driftwood block mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-ash absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      autoComplete={isLogin ? 'current-password' : 'new-password'}
                      placeholder={isLogin ? '••••••••••••' : 'Min 8 characters'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      aria-invalid={!!error}
                      aria-describedby={error ? 'auth-error-message' : undefined}
                      className="input-atelier w-full h-9.5 pl-9 pr-10 text-[13px]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ash hover:text-ink transition p-1 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {strength && password.length > 0 && (
                    <div className="mt-2 space-y-1" aria-live="polite">
                      <div className="grid grid-cols-4 gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <span
                            key={step}
                            className={`h-1 rounded-full transition-colors ${
                              step <= strength.score ? strength.colorClass : 'bg-white/8'
                            }`}
                          />
                        ))}
                      </div>
                      <div className="flex items-center justify-between text-[11px] font-sans text-ash">
                        <span>{strength.label}</span>
                        {strength.score >= 3 && (
                          <span className="inline-flex items-center gap-0.5 text-verdant">
                            <Check className="w-3 h-3" /> Ready
                          </span>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="btn-primary w-full h-10 text-[13.5px] rounded-[9px] mt-2 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer"
                >
                  <span>
                    {loading
                      ? isLogin
                        ? 'Signing in…'
                        : 'Creating account…'
                      : isLogin
                      ? 'Sign In'
                      : 'Create Account'}
                  </span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              <OAuthButtons disabled={loading} onSelectProvider={handleOAuth} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
