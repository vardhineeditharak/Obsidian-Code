// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import fs from 'node:fs';
import path from 'node:path';

const { mockClerkState, mockApi } = vi.hoisted(() => ({
  mockClerkState: {
    isLoaded: true,
    isSignedIn: false,
    user: null,
    getToken: vi.fn(),
  },
  mockApi: {
    syncClerkUser: vi.fn(),
    logout: vi.fn(),
    getProjects: vi.fn(),
  },
}));

vi.mock('@clerk/react/legacy', () => ({
  useSignIn: () => ({
    isLoaded: true,
    signIn: { create: vi.fn(), authenticateWithRedirect: vi.fn() },
    setActive: vi.fn(),
  }),
  useSignUp: () => ({
    isLoaded: true,
    signUp: {
      create: vi.fn(),
      prepareEmailAddressVerification: vi.fn(),
      attemptEmailAddressVerification: vi.fn(),
      authenticateWithRedirect: vi.fn(),
    },
    setActive: vi.fn(),
  }),
}));

vi.mock('@clerk/react', () => ({
  useUser: () => ({
    isLoaded: mockClerkState.isLoaded,
    isSignedIn: mockClerkState.isSignedIn,
    user: mockClerkState.user,
  }),
  useClerk: () => ({
    signOut: vi.fn(),
    session: { getToken: mockClerkState.getToken },
  }),
  AuthenticateWithRedirectCallback: () =>
    React.createElement('div', { 'data-testid': 'sso-callback' }, 'SSO'),
}));

vi.mock('../src/lib/api', () => ({
  api: mockApi,
}));

vi.mock('../src/lib/notifications', () => ({
  notify: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
}));

vi.mock('../src/lib/audio/soundEngine', () => ({
  sound: { checkpointSaved: vi.fn(), executionFailed: vi.fn() },
}));

vi.mock('../src/components/workspace/WorkspacePage', () => ({
  WorkspacePage: () => React.createElement('div', { 'data-testid': 'workspace-page' }, 'Workspace'),
}));

import { HeroPage } from '../src/components/hero/HeroPage';
import { ConvergenceShowcase } from '../src/components/hero/ConvergenceShowcase';
import { FunctionalityShowcase } from '../src/components/hero/FunctionalityShowcase';
import { App } from '../src/App';

describe('HeroPage, Agent Swarm Integration & Convergence Animations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState({}, '', '/');
    mockClerkState.isLoaded = true;
    mockClerkState.isSignedIn = false;
    mockClerkState.user = null;
  });

  afterEach(() => {
    cleanup();
  });

  it('renders HeroPage with agent-swarm-effect roots, BrandMark, tech stack, and no pricing or version numbers', () => {
    const onOpenAuth = vi.fn();
    const { container } = render(<HeroPage onOpenAuth={onOpenAuth} />);

    // agent-swarm-effect attaches data-swarm-root to Swarm wrapper elements
    const swarmRoots = container.querySelectorAll('[data-swarm-root]');
    expect(swarmRoots.length).toBeGreaterThanOrEqual(2);

    // BrandMark, BrandWordmark, and core technologies
    expect(screen.getAllByAltText('Obsidian Code').length).toBeGreaterThanOrEqual(1);
    const wordmarks = screen.getAllByText('Obsidian Code');
    expect(wordmarks.length).toBeGreaterThanOrEqual(1);
    for (const el of wordmarks) {
      expect(el.className).toContain('font-wordmark');
    }
    expect(screen.getByText(/Collaborative code editing with deterministic CRDT convergence/i)).toBeTruthy();
    expect(screen.getByText('CRDT & Sync Engine')).toBeTruthy();
    expect(screen.getByText('Editor & Client Interface')).toBeTruthy();
    expect(screen.getByText('Execution & Realtime Relay')).toBeTruthy();
    expect(screen.getByText('Persistence & Access Control')).toBeTruthy();
    expect(screen.getByText('agent-swarm-effect')).toBeTruthy();

    // Ensure no Capstone mention, Replay Swarm button, duplicate Sign In / Open Workspace buttons, pricing fluff, or version numbers appear
    expect(screen.queryByText(/capstone/i)).toBeNull();
    expect(screen.queryByRole('button', { name: /Replay/i })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Sign In' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: /Open Workspace/i })).toHaveLength(1);

    const githubLink = screen.getByRole('link', { name: /Obsidian Code GitHub repository/i });
    expect(githubLink.getAttribute('href')).toBe('https://github.com/vardhineeditharak/Obsidian-Code');
    expect(githubLink.getAttribute('target')).toBe('_blank');
    expect(githubLink.getAttribute('rel')).toContain('noopener');

    const text = container.textContent ?? '';
    expect(text).not.toMatch(/\b(pricing|enterprise plan|free trial|per month|\$\d+)\b/i);
    expect(text).not.toMatch(/\b(React 19|Express 5|Vite 8|Tailwind v4|v2\.0\.0)\b/i);

    // Trigger Auth CTAs
    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));
    expect(onOpenAuth).toHaveBeenCalledWith('login');

    fireEvent.click(screen.getByRole('button', { name: /Open Workspace/i }));
    expect(onOpenAuth).toHaveBeenCalledWith('signup');
  });

  it('runs real Yjs CRDT convergence phases and interactive controls in ConvergenceShowcase', () => {
    render(<ConvergenceShowcase />);

    expect(screen.getByText('Live Yjs CRDT Convergence')).toBeTruthy();
    expect(screen.getByText('Replica A · Alice')).toBeTruthy();
    expect(screen.getByText('Replica B · Bob')).toBeTruthy();
    expect(screen.getByText(/Replica A === Replica B \(Converged\)/)).toBeTruthy();

    // Pause / Play toggle works while playing, without redundant Split button
    expect(screen.queryByRole('button', { name: /Simulate offline split/i })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /Pause convergence animation/i }));
    expect(screen.getByRole('button', { name: /Play convergence animation/i })).toBeTruthy();

    // Switch to Concurrent Local Edits phase -> replicas diverge
    fireEvent.click(screen.getByRole('tab', { name: 'Concurrent Local Edits' }));
    expect(screen.getByText(/Divergent local states queued for delta reconciliation/)).toBeTruthy();

    // Switch to Deterministic Merge phase -> replicas converge via real Y.Doc updates
    fireEvent.click(screen.getByRole('tab', { name: 'Deterministic Merge' }));
    expect(screen.getByText(/Replica A === Replica B \(Converged\)/)).toBeTruthy();
  });

  it('switches across all capability animations in FunctionalityShowcase', () => {
    render(<FunctionalityShowcase />);

    expect(screen.getByText('Primary Pane')).toBeTruthy();
    expect(screen.getByText('Secondary Split')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Ephemeral Sandbox/i }));
    expect(screen.getByText('Desktop / Mobile Preview')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /Checkpoints & Diffs/i }));
    expect(screen.getByText('Named Checkpoints')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: /WebSocket & REST RBAC/i }));
    expect(screen.getByText('Write frame dropped at WebSocket guard')).toBeTruthy();
  });

  it('routes unauthenticated visitors to HeroPage at / and navigates to AuthPage and back', async () => {
    render(<App />);

    // Root / renders HeroPage
    await screen.findByText('Live Yjs CRDT Convergence');

    // Clicking Open Workspace transitions to AuthPage on /signup with Create Account selected
    fireEvent.click(screen.getAllByRole('button', { name: /Open Workspace/i })[0]);
    await waitFor(() => {
      expect(window.location.pathname).toBe('/signup');
      expect(screen.getByRole('tab', { name: 'Create Account' }).getAttribute('aria-selected')).toBe('true');
    });

    // Clicking Back to overview returns to HeroPage at /
    fireEvent.click(screen.getByRole('button', { name: /Back to overview/i }));
    await waitFor(() => {
      expect(window.location.pathname).toBe('/');
      expect(screen.getByText('Live Yjs CRDT Convergence')).toBeTruthy();
    });
  });

  it('adheres to secure frontend rendering and unslop guidelines', () => {
    const heroDir = path.resolve(__dirname, '..', 'src', 'components', 'hero');
    for (const file of ['HeroPage.tsx', 'ConvergenceShowcase.tsx', 'FunctionalityShowcase.tsx']) {
      const source = fs.readFileSync(path.join(heroDir, file), 'utf-8');
      expect(source).not.toContain('dangerouslySetInnerHTML');
      expect(source).not.toContain('innerHTML');
      expect(source).not.toContain('outerHTML');
      expect(source).not.toContain('document.write');
      expect(source).not.toMatch(/\b(alert|confirm|prompt)\s*\(/);
      expect(source).not.toContain('Sparkles');
      expect(source).not.toContain('animate-pulse');
      expect(source).not.toContain('transition-all');
      expect(source).not.toContain('Replay Swarm');
    }
  });
});
