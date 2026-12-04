import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AuthenticateWithRedirectCallback, useClerk, useUser } from '@clerk/react';
import { AuthPage } from './components/auth/AuthPage';
import { HeroPage } from './components/hero/HeroPage';
import { Dashboard } from './components/dashboard/Dashboard';
import { WorkspacePage } from './components/workspace/WorkspacePage';
import type { User } from './lib/types';
import { api } from './lib/api';
import { notify } from './lib/notifications';
import { LoadingState } from './components/ui/LoadingState';

type AppRoute = 'auth' | 'dashboard' | 'workspace';

function getInviteTokenFromPath(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/\/join\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function getWorkspaceIdFromPath(): string | null {
  if (typeof window === 'undefined') return null;
  const match = window.location.pathname.match(/\/workspace\/([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

function getUnauthViewFromPath(): 'hero' | 'auth' {
  if (typeof window === 'undefined') return 'hero';
  const path = window.location.pathname;
  if (
    path === '/login' ||
    path === '/signup' ||
    path === '/auth' ||
    path.startsWith('/join/')
  ) {
    return 'auth';
  }
  return 'hero';
}

function getAuthModeFromPath(): 'login' | 'signup' {
  if (typeof window === 'undefined') return 'login';
  return window.location.pathname === '/signup' ? 'signup' : 'login';
}

export function App() {
  const { isLoaded: isClerkLoaded, isSignedIn, user: clerkUser } = useUser();
  const { signOut, session: clerkSession } = useClerk();

  const clerkUserRef = useRef(clerkUser);
  clerkUserRef.current = clerkUser;
  const clerkSessionRef = useRef(clerkSession);
  clerkSessionRef.current = clerkSession;

  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const currentUserRef = useRef<User | null>(null);
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('auth');
  const [unauthView, setUnauthView] = useState<'hero' | 'auth'>(getUnauthViewFromPath);
  const [authInitialMode, setAuthInitialMode] = useState<'login' | 'signup'>(getAuthModeFromPath);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [pendingInviteToken, setPendingInviteToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncAttempt, setSyncAttempt] = useState(0);

  const updateUser = useCallback((user: User | null) => {
    currentUserRef.current = user;
    setCurrentUser(user);
  }, []);

  // Capture /join/<token> from URL on initial mount
  useEffect(() => {
    const initialToken = getInviteTokenFromPath();
    if (initialToken && typeof window !== 'undefined') {
      try {
        sessionStorage.setItem('pending_invite', initialToken);
      } catch {
        // Ignore sessionStorage errors
      }
    }
  }, []);

  // Sync Clerk session with backend using primitive clerkUser?.id so token refreshes do not re-run routing
  useEffect(() => {
    if (!isClerkLoaded) return;

    let cancelled = false;
    const userSnapshot = clerkUserRef.current;

    if (isSignedIn && userSnapshot && userSnapshot.id) {
      const email = userSnapshot.primaryEmailAddress?.emailAddress || '';
      const name =
        userSnapshot.fullName ||
        userSnapshot.firstName ||
        userSnapshot.username ||
        email.split('@')[0] ||
        'Developer';
      const avatar = userSnapshot.imageUrl;

      const syncSession = async () => {
        const sessionToken = await clerkSessionRef.current?.getToken();
        if (!sessionToken) {
          throw new Error('No active Clerk session token is available.');
        }
        return api.syncClerkUser({
          clerkId: userSnapshot.id,
          email,
          name,
          avatar,
          sessionToken,
        });
      };

      setSyncError(null);
      syncSession()
        .then(({ user }) => {
          if (cancelled) return;
          updateUser(user);
          setSyncError(null);

          let inviteToken = getInviteTokenFromPath();
          if (!inviteToken && typeof window !== 'undefined') {
            try {
              inviteToken = sessionStorage.getItem('pending_invite');
            } catch {
              inviteToken = null;
            }
          }

          if (inviteToken) {
            setPendingInviteToken(inviteToken);
            setCurrentRoute('dashboard');
            return;
          }

          const workspaceId = getWorkspaceIdFromPath();
          if (workspaceId) {
            setActiveProjectId(workspaceId);
            setCurrentRoute('workspace');
          } else {
            setCurrentRoute('dashboard');
          }
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          console.error('Failed to sync Clerk user with backend:', err);
          updateUser(null);
          setSyncError(err instanceof Error ? err.message : 'Unable to sync authenticated session.');
        })
        .finally(() => {
          if (!cancelled) {
            setLoading(false);
          }
        });
    } else {
      updateUser(null);
      setSyncError(null);
      setLoading(false);
      setCurrentRoute('auth');
    }

    const handlePopState = () => {
      const joinTok = getInviteTokenFromPath();
      if (joinTok) {
        if (currentUserRef.current) {
          setPendingInviteToken(joinTok);
          setCurrentRoute('dashboard');
        } else if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem('pending_invite', joinTok);
          } catch {
            // Ignore sessionStorage errors
          }
        }
        return;
      }

      const workspaceId = getWorkspaceIdFromPath();
      if (workspaceId) {
        setActiveProjectId(workspaceId);
        setCurrentRoute('workspace');
      } else if (currentUserRef.current) {
        setCurrentRoute('dashboard');
      } else {
        setUnauthView(getUnauthViewFromPath());
        setAuthInitialMode(getAuthModeFromPath());
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      cancelled = true;
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isClerkLoaded, isSignedIn, clerkUser?.id, syncAttempt, updateUser]);

  const handleOpenProject = useCallback((projectId: string) => {
    setActiveProjectId(projectId);
    setCurrentRoute('workspace');
    window.history.pushState({}, '', `/workspace/${projectId}`);
  }, []);

  const handleBackToDashboard = useCallback(() => {
    setActiveProjectId(null);
    setCurrentRoute('dashboard');
    window.history.pushState({}, '', '/dashboard');
  }, []);

  const handleOpenAuth = useCallback((mode: 'login' | 'signup') => {
    setAuthInitialMode(mode);
    setUnauthView('auth');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', mode === 'signup' ? '/signup' : '/login');
    }
  }, []);

  const handleBackToHero = useCallback(() => {
    setUnauthView('hero');
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', '/');
    }
  }, []);

  const handleLogout = useCallback(async () => {
    try {
      await signOut();
    } catch (err) {
      console.error('Error during Clerk signOut:', err);
    }
    await api.logout();
    updateUser(null);
    setActiveProjectId(null);
    setAuthInitialMode('login');
    setUnauthView('auth');
    setCurrentRoute('auth');
    window.history.pushState({}, '', '/login');
    notify.info('Logged out');
  }, [signOut, updateUser]);

  const handleClearInviteToken = useCallback(() => {
    setPendingInviteToken(null);
  }, []);

  if (typeof window !== 'undefined' && window.location.pathname === '/sso-callback') {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-parchment text-driftwood font-mono text-xs">
        <AuthenticateWithRedirectCallback
          signInUrl="/"
          signUpUrl="/"
          continueSignUpUrl="/"
          signInForceRedirectUrl="/"
          signUpForceRedirectUrl="/"
          signInFallbackRedirectUrl="/"
          signUpFallbackRedirectUrl="/"
        />
      </div>
    );
  }

  if (loading || !isClerkLoaded) {
    return <LoadingState fullscreen label="Loading Obsidian Code..." />;
  }

  if (isSignedIn && syncError && !currentUser) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-parchment p-6 select-none">
        <div className="w-full max-w-md glass-modal rounded-2xl p-7 text-center space-y-4">
          <h1 className="headline-sm text-ink">Unable to Sync Session</h1>
          <p className="text-[13px] text-driftwood leading-relaxed">{syncError}</p>
          <div className="flex items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="btn-secondary text-[13px]"
            >
              Sign Out
            </button>
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setSyncError(null);
                setSyncAttempt((prev) => prev + 1);
              }}
              className="btn-primary text-[13px]"
            >
              Retry Connection
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (currentRoute === 'auth' || !currentUser) {
    if (unauthView === 'hero') {
      return <HeroPage onOpenAuth={handleOpenAuth} />;
    }
    return <AuthPage initialMode={authInitialMode} onBackToHome={handleBackToHero} />;
  }

  if (currentRoute === 'workspace' && activeProjectId) {
    return (
      <WorkspacePage
        key={activeProjectId}
        projectId={activeProjectId}
        currentUser={currentUser}
        onLogout={handleLogout}
        onBackToDashboard={handleBackToDashboard}
      />
    );
  }

  return (
    <Dashboard
      user={currentUser}
      onOpenProject={handleOpenProject}
      onLogout={handleLogout}
      initialInviteToken={pendingInviteToken}
      onClearInviteToken={handleClearInviteToken}
    />
  );
}

export default App;
