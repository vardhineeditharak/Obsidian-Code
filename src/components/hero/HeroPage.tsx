import React, { useEffect, useRef, useState } from 'react';
import { Swarm, type SwarmHandle } from 'agent-swarm-effect';
import {
  ArrowRight,
  Cpu,
  Database,
  GitBranch,
  Layers,
  Lock,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { BrandMark, BrandWordmark } from '../ui/BrandMark';
import { ObsidianBackground } from '../ui/ObsidianBackground';
import { ConvergenceShowcase } from './ConvergenceShowcase';
import { FunctionalityShowcase } from './FunctionalityShowcase';

export interface HeroPageProps {
  onOpenAuth: (mode: 'login' | 'signup') => void;
}

const OBSIDIAN_SWARM_THEME = {
  ink: '#eeeeee',
  paper: '#171717',
  accent: '#7c3aed',
} as const;

const GITHUB_REPO_URL = 'https://github.com/vardhineeditharak/Obsidian-Code';

const GITHUB_MARK = (
  <svg
    className="w-4 h-4 fill-current shrink-0"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
  </svg>
);

interface TechGroup {
  title: string;
  eyebrow: string;
  icon: React.ReactNode;
  description: string;
  technologies: string[];
}

const ARCHITECTURE_GROUPS: TechGroup[] = [
  {
    title: 'CRDT & Sync Engine',
    eyebrow: 'Convergence layer',
    icon: <GitBranch className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
    description:
      'Conflict-free replicated text and metadata maps synchronize concurrent edits deterministically across Hybrid (WebSocket + IndexedDB) and WebSocket-only transports.',
    technologies: ['Yjs', 'y-monaco', 'y-websocket', 'y-indexeddb', 'y-protocols/awareness'],
  },
  {
    title: 'Editor & Client Interface',
    eyebrow: 'Frontend workspace',
    icon: <Layers className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
    description:
      'Multi-file tabbed Monaco editing with split panes, language diagnostics, project-wide search and replace, ZIP archiving, and agent-swarm composition.',
    technologies: [
      'React',
      'TypeScript',
      'Monaco Editor',
      'Tailwind CSS',
      'Vite',
      'Lucide & MorphIcons',
      'JSZip',
      'agent-swarm-effect',
    ],
  },
  {
    title: 'Execution & Realtime Relay',
    eyebrow: 'Backend & sandbox',
    icon: <Terminal className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
    description:
      'Express REST endpoints and an authenticated WebSocket room relay paired with isolated ephemeral process execution and HTML/CSS preview rendering.',
    technologies: ['Node.js', 'Express', 'WebSockets (ws)', 'ProcessRunner', 'Sandbox Preview'],
  },
  {
    title: 'Persistence & Access Control',
    eyebrow: 'Auth & RBAC',
    icon: <ShieldCheck className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
    description:
      'Document snapshots, named version checkpoints, Clerk and HS256 JWT sessions, Zod payload validation, and Owner / Editor / Viewer room enforcement.',
    technologies: ['MongoDB / Mongoose', 'Clerk', 'HS256 JWT', 'bcryptjs', 'Zod', 'RBAC'],
  },
];

const ARCHITECTURE_FLOW = [
  {
    label: 'Monaco + Yjs Client',
    detail: 'Local keystrokes mutate Y.Text and lineAuthors',
    icon: <Cpu className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    label: 'IndexedDB Offline Store',
    detail: 'Buffers state offline for zero-loss reconnect',
    icon: <Database className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    label: 'WebSocket Relay + RBAC',
    detail: 'Verifies JWT and drops unauthorized Viewer writes',
    icon: <Lock className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    label: 'MongoDB & Sandbox',
    detail: 'Persists checkpoints and runs isolated toolchains',
    icon: <Terminal className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />,
  },
];

const NAV_SECTIONS = [
  { id: 'convergence', label: 'Convergence' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'architecture', label: 'Architecture' },
] as const;

type SectionId = (typeof NAV_SECTIONS)[number]['id'];

/**
 * Hero Page introducing Obsidian Code's technologies, CRDT convergence,
 * workspace capabilities, and security architecture using agent-swarm-effect.
 */
export function HeroPage({ onOpenAuth }: HeroPageProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const heroSwarmRef = useRef<SwarmHandle>(null);
  const sectionSwarmRef = useRef<SwarmHandle>(null);

  const [activeSection, setActiveSection] = useState<SectionId>('convergence');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [isScrolled, setIsScrolled] = useState<boolean>(false);

  const hasIntersectionObserver = typeof IntersectionObserver !== 'undefined';
  const mountTrigger = hasIntersectionObserver ? 'mount' : 'manual';
  const visibleTrigger = hasIntersectionObserver ? 'visible' : 'manual';

  useEffect(() => {
    if (!hasIntersectionObserver) {
      heroSwarmRef.current?.reveal();
      sectionSwarmRef.current?.reveal();
    }
  }, [hasIntersectionObserver]);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const maxScroll = Math.max(1, el.scrollHeight - el.clientHeight);
    const progress = Math.min(1, Math.max(0, el.scrollTop / maxScroll));
    setScrollProgress(progress);
    setIsScrolled(el.scrollTop > 12);

    const anchorLine = el.getBoundingClientRect().top + 140;
    let current: SectionId = 'convergence';
    for (const section of NAV_SECTIONS) {
      const node = document.getElementById(section.id);
      if (node && node.getBoundingClientRect().top <= anchorLine) {
        current = section.id;
      }
    }
    setActiveSection(current);
  };

  const handleScrollTop = () => {
    const el = scrollContainerRef.current;
    if (!el || typeof el.scrollTo !== 'function') return;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    el.scrollTo({
      top: 0,
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
    });
    setActiveSection('convergence');
  };

  const handleSmoothNav = (e: React.MouseEvent<HTMLAnchorElement>, sectionId: SectionId) => {
    const target = document.getElementById(sectionId);
    setActiveSection(sectionId);
    if (!target || typeof target.scrollIntoView !== 'function') return;
    e.preventDefault();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
  };

  return (
    <div
      ref={scrollContainerRef}
      onScroll={handleScroll}
      className="h-dvh w-full overflow-y-auto overflow-x-hidden scroll-smooth bg-parchment text-ink select-none relative"
    >
      <ObsidianBackground />
      {/* Top Navigation */}
      <header
        className={`sticky top-0 z-30 border-b transition-colors duration-200 ${
          isScrolled
            ? 'apple-glass-header border-white/10'
            : 'bg-parchment/90 border-white/6'
        }`}
      >
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={handleScrollTop}
            aria-label="Scroll to top"
            className="flex items-center gap-3 min-w-0 rounded-md px-2 py-1 -ml-2 hover:bg-white/5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            <BrandMark className="w-12 h-12 text-ink shrink-0" />
            <BrandWordmark className="text-[26px] leading-none text-ink truncate" />
          </button>

          <nav
            aria-label="Hero sections"
            className="hidden md:flex items-center gap-0.5 bg-bone border border-white/8 p-0.5 rounded-md"
          >
            {NAV_SECTIONS.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={(e) => handleSmoothNav(e, item.id)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`px-3 py-1 rounded-sm text-[13px] font-medium transition-[background-color,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    isActive
                      ? 'bg-linen text-ink border border-white/10'
                      : 'text-ash hover:text-ink border border-transparent'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => onOpenAuth('login')}
            className="btn-secondary min-h-0 h-8 px-3.5 rounded-[7px] text-[13px] font-medium shrink-0"
          >
            Sign In
          </button>
        </div>

        {/* Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[1.5px] bg-amethyst origin-left transition-transform duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${scrollProgress})` }}
        />
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-6 pt-12 sm:pt-20 pb-20 space-y-20 sm:space-y-24">
        {/* Hero Headline & Live CRDT Convergence Centerpiece */}
        <Swarm
          ref={heroSwarmRef}
          as="section"
          id="convergence"
          trigger={mountTrigger}
          speed={1.3}
          theme={OBSIDIAN_SWARM_THEME}
          namePrefix="agent"
          font="500 10px 'JetBrains Mono', ui-monospace, monospace"
          className="scroll-mt-20 space-y-10"
        >
          <div className="grid grid-cols-1 lg:grid-cols-[1.12fr_0.88fr] items-center gap-8 xl:gap-10">
            <div className="max-w-3xl space-y-6">
              <h1
                data-swarm="Headline"
                className="font-sans text-[36px] sm:text-[52px] leading-[1.06] tracking-[-0.03em] font-medium text-ink text-balance"
              >
                Collaborative code editing with deterministic CRDT convergence
              </h1>

              <p
                data-swarm="Overview"
                className="text-[16px] sm:text-[18px] text-driftwood leading-[1.55] max-w-2xl font-normal"
              >
                <BrandWordmark className="text-[1.15em] text-ink" /> is a browser-based collaborative
                development environment built with Yjs CRDTs, Monaco Editor, WebSocket state-vector
                sync, IndexedDB offline caching, room-level RBAC, and an isolated multi-language
                execution sandbox.
              </p>

              <div
                data-swarm="Controls"
                data-swarm-skip=""
                className="pt-1"
              >
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="btn-primary h-11 px-5 text-[14px] rounded-md"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </div>

            <div
              data-swarm="Emblem"
              data-swarm-skip=""
              className="hidden lg:flex items-center justify-center"
            >
              <img
                src="/hero-emblem.png"
                alt="Obsidian Code isometric architecture emblem"
                draggable={false}
                className="w-92 h-92 xl:w-104 xl:h-104 object-contain select-none"
              />
            </div>
          </div>

          <ConvergenceShowcase />
        </Swarm>

        {/* Interactive Functionality Animations */}
        <section id="capabilities" className="scroll-mt-20 space-y-6">
          <div className="space-y-2 max-w-2xl">
            <span className="text-eyebrow text-amber">System capabilities</span>
            <h2 className="headline-lg text-ink font-medium">
              Synchronized editing, isolated execution, and checkpoint recovery
            </h2>
            <p className="text-[15px] text-driftwood leading-relaxed">
              Inspect how <BrandWordmark className="text-[1.15em] text-ink" /> coordinates
              split-pane Monaco editing, ephemeral runtime sandboxes, version diffs, and WebSocket
              authorization guards.
            </p>
          </div>

          <FunctionalityShowcase />
        </section>

        {/* Technology Stack & Architecture Section */}
        <Swarm
          ref={sectionSwarmRef}
          as="section"
          id="architecture"
          trigger={visibleTrigger}
          speed={1.35}
          theme={OBSIDIAN_SWARM_THEME}
          namePrefix="arch"
          font="500 10px 'JetBrains Mono', ui-monospace, monospace"
          className="scroll-mt-20 space-y-8"
        >
          <div data-swarm="Architecture" className="space-y-2 max-w-2xl">
            <span className="text-eyebrow text-amber">Technology architecture</span>
            <h2 className="headline-lg text-ink font-medium">
              Engineered from CRDT state vectors to sandboxed runtimes
            </h2>
            <p className="text-[15px] text-driftwood leading-relaxed">
              Each layer handles a specific responsibility: conflict-free replication, offline
              recovery, role enforcement, and ephemeral code execution.
            </p>
          </div>

          {/* End-to-End Data Flow */}
          <div
            data-swarm="Pipeline"
            data-swarm-skip=""
            className="card-atelier grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {ARCHITECTURE_FLOW.map((node, index) => (
              <div
                key={node.label}
                className="rounded-lg bg-parchment border border-white/8 p-4 flex flex-col gap-2"
              >
                <div className="flex items-center justify-between">
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/4 border border-white/8">
                    {node.icon}
                  </div>
                  <span className="font-mono text-[12px] text-ash tabular-nums">
                    Stage {index + 1}
                  </span>
                </div>
                <div className="text-[14px] font-medium text-ink mt-1">{node.label}</div>
                <p className="text-[13px] text-driftwood leading-snug">{node.detail}</p>
              </div>
            ))}
          </div>

          {/* Tech Stack Grid */}
          <div
            data-swarm="Tech Stack"
            data-swarm-skip=""
            className="grid grid-cols-1 md:grid-cols-2 gap-4"
          >
            {ARCHITECTURE_GROUPS.map((group) => (
              <article key={group.title} className="card-atelier space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-eyebrow">{group.eyebrow}</span>
                    <h3 className="headline-sm text-ink font-medium mt-1">{group.title}</h3>
                  </div>
                  <div className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-white/4 border border-white/8 shrink-0">
                    {group.icon}
                  </div>
                </div>

                <p className="text-[14px] text-driftwood leading-relaxed">
                  {group.description}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {group.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="px-2.5 py-1 rounded-md bg-parchment border border-white/8 font-mono text-[12px] text-ink"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </Swarm>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/8 bg-bone/60">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[13px] text-ash">
          <div className="flex items-center gap-3">
            <BrandMark className="w-9 h-9 text-ink" />
            <BrandWordmark className="text-[21px] leading-none text-driftwood" />
            <span aria-hidden="true">·</span>
            <span>Collaborative CRDT Code Editor &amp; Execution Sandbox</span>
          </div>

          <a
            href={GITHUB_REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Obsidian Code GitHub repository"
            title="View source on GitHub"
            className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-driftwood hover:text-ink hover:bg-white/6 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
          >
            {GITHUB_MARK}
            <span className="text-[13px] font-medium">GitHub</span>
          </a>
        </div>
      </footer>
    </div>
  );
}
