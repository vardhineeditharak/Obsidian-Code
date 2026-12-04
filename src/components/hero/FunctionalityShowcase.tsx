import React, { useEffect, useState } from 'react';
import {
  Check,
  Columns2,
  Eye,
  FileArchive,
  GitCommitHorizontal,
  History,
  Lock,
  Monitor,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Terminal,
  Users,
} from 'lucide-react';

type CapabilityId = 'workspace' | 'sandbox' | 'checkpoints' | 'rbac';

interface CapabilityTab {
  id: CapabilityId;
  label: string;
  eyebrow: string;
  summary: string;
  icon: React.ReactNode;
}

const CAPABILITY_TABS: CapabilityTab[] = [
  {
    id: 'workspace',
    label: 'Split Monaco & Presence',
    eyebrow: 'Collaborative workspace',
    summary:
      'Multi-file tabbed Monaco panes with live remote selections, follow mode, line authorship gutters, Quick Open, and project-wide Search & Replace.',
    icon: <Columns2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    id: 'sandbox',
    label: 'Ephemeral Sandbox',
    eyebrow: 'Execution & preview',
    summary:
      'Runs code inside isolated temporary directories with timeouts, output caps, and allowlisted environment variables across ten runtimes plus sandboxed HTML/CSS preview.',
    icon: <Terminal className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    id: 'checkpoints',
    label: 'Checkpoints & Diffs',
    eyebrow: 'Version snapshots',
    summary:
      'Capture named project checkpoints, inspect changes in inline or side-by-side Monaco Diff view, restore any prior state, or export the workspace as a ZIP archive.',
    icon: <History className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />,
  },
  {
    id: 'rbac',
    label: 'WebSocket & REST RBAC',
    eyebrow: 'Security boundary',
    summary:
      'Enforces Owner, Editor, and Viewer roles at both REST endpoints and the Yjs WebSocket relay, dropping unauthorized Viewer write frames before broadcast.',
    icon: <ShieldCheck className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />,
  },
];

const SANDBOX_RUNTIMES = [
  {
    name: 'TypeScript',
    file: 'solver.ts',
    command: 'tsx solver.ts',
    output: 'Converged 2 replicas in 0.42ms',
  },
  {
    name: 'Python',
    file: 'graph.py',
    command: 'python3 graph.py',
    output: 'Shortest path cost: 14 [A -> C -> F]',
  },
  {
    name: 'C++',
    file: 'main.cpp',
    command: 'g++ -O2 main.cpp && ./a.out',
    output: 'Segment tree verified across 1024 queries',
  },
  {
    name: 'Go',
    file: 'worker.go',
    command: 'go run worker.go',
    output: 'Pool drained cleanly with 0 leaks',
  },
  {
    name: 'Java',
    file: 'Main.java',
    command: 'javac Main.java && java Main',
    output: 'Main class extracted & executed cleanly',
  },
];

function WorkspaceVisual({ tick }: { tick: number }) {
  const cursorLine = (tick % 3) + 1;
  const following = tick % 4 < 2;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/[0.08]">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-linen border border-white/[0.1] text-[12px] font-mono text-ink">
            <span className="w-2 h-2 rounded-full bg-[#3178c6]" aria-hidden="true" />
            server.ts
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.03] border border-white/[0.06] text-[12px] font-mono text-driftwood">
            <span className="w-2 h-2 rounded-full bg-[#a78bfa]" aria-hidden="true" />
            docManager.ts
          </span>
        </div>

        <div className="flex items-center gap-2 text-[12px]">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border transition-colors duration-150 ${
              following
                ? 'bg-ember/15 border-ember/35 text-amber'
                : 'bg-white/[0.04] border-white/[0.08] text-ash'
            }`}
          >
            <Eye className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>{following ? 'Following Alice' : 'Independent View'}</span>
          </span>
          <span className="kbd-cap">Ctrl+P</span>
          <span className="kbd-cap">Ctrl+Shift+F</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl bg-parchment border border-white/[0.08] p-3 font-mono text-[12px] leading-[1.65]">
          <div className="text-[11px] font-sans font-medium text-ash mb-2 flex items-center justify-between">
            <span>Primary Pane</span>
            <span className="text-verdant font-mono">Hybrid · WS + IDB</span>
          </div>
          {[
            'const room = getRoomKey(projectId, fileId);',
            'const binding = new MonacoBinding(ytext, model);',
            'awareness.setLocalStateField("cursor", pos);',
          ].map((line, i) => {
            const active = i + 1 === cursorLine;
            return (
              <div
                key={line}
                className={`flex items-center gap-2 px-1.5 rounded transition-colors duration-200 ${
                  active ? 'bg-ember/15' : ''
                }`}
              >
                <span className="w-3 text-mist text-[11px] tabular-nums">{i + 1}</span>
                <span className="text-ink truncate">{line}</span>
                {active && (
                  <span className="px-1.5 py-0.5 rounded bg-amethyst text-[10px] text-white shrink-0">
                    Alice
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="rounded-xl bg-parchment border border-white/[0.08] p-3 font-mono text-[12px] leading-[1.65]">
          <div className="text-[11px] font-sans font-medium text-ash mb-2 flex items-center justify-between">
            <span>Secondary Split</span>
            <span className="text-driftwood font-mono">Line Authorship</span>
          </div>
          {[
            { text: 'export function bindSecondaryPane() {', author: '#a78bfa' },
            { text: '  return manager.attach(editorModel);', author: '#4ade80' },
            { text: '}', author: '#a78bfa' },
          ].map((row, i) => (
            <div key={row.text} className="flex items-center gap-2 px-1.5">
              <span
                className="w-[3px] h-3.5 rounded-full shrink-0"
                style={{ backgroundColor: row.author }}
                aria-hidden="true"
              />
              <span className="w-3 text-mist text-[11px] tabular-nums">{i + 1}</span>
              <span className="text-driftwood truncate">{row.text}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function SandboxVisual({ tick }: { tick: number }) {
  const runtimeIdx = Math.floor(tick / 2) % SANDBOX_RUNTIMES.length;
  const stageIdx = tick % 4;
  const runtime = SANDBOX_RUNTIMES[runtimeIdx];
  const stages = ['Source Snapshot', 'Ephemeral Dir', 'Toolchain Probe', 'Stdout & Cleanup'];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {SANDBOX_RUNTIMES.map((rt, idx) => (
            <span
              key={rt.name}
              className={`px-2 py-0.5 rounded-md text-[12px] font-mono border transition-colors duration-150 ${
                idx === runtimeIdx
                  ? 'bg-ember/15 border-ember/35 text-amber'
                  : 'bg-white/[0.03] border-white/[0.07] text-ash'
              }`}
            >
              {rt.name}
            </span>
          ))}
          <span className="px-2 py-0.5 rounded-md text-[12px] font-mono bg-white/[0.03] border border-white/[0.07] text-ash">
            + C, Ruby, PHP, Bash, JS
          </span>
        </div>

        <div className="inline-flex items-center gap-2 text-[12px] text-driftwood">
          <Monitor className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />
          <Smartphone className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />
          <span>Desktop / Mobile Preview</span>
        </div>
      </div>

      {/* 4-Stage Pipeline */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {stages.map((label, idx) => {
          const isCurrent = idx === stageIdx;
          const isDone = idx < stageIdx;
          return (
            <div
              key={label}
              className={`rounded-lg px-3 py-2 border text-[12px] transition-colors duration-200 ${
                isCurrent
                  ? 'bg-ember/15 border-ember/40 text-ink'
                  : isDone
                  ? 'bg-verdant/10 border-verdant/25 text-verdant'
                  : 'bg-parchment border-white/[0.07] text-ash'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[11px] tabular-nums mb-0.5">
                <span>0{idx + 1}</span>
                {isDone ? (
                  <Check className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                ) : isCurrent ? (
                  <Play className="w-3 h-3 fill-current" strokeWidth={1.5} aria-hidden="true" />
                ) : null}
              </div>
              <div className="font-medium truncate">{label}</div>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-parchment border border-white/[0.08] p-3 font-mono text-[12px] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-ash">
          <span>
            $ {runtime.command} <span className="text-mist">({runtime.file})</span>
          </span>
          <span className="text-verdant">exit 0 · temp dir wiped</span>
        </div>
        <div className="text-ink">{runtime.output}</div>
      </div>
    </div>
  );
}

function CheckpointsVisual({ tick }: { tick: number }) {
  const activeStep = tick % 3;
  const snapshots = [
    { name: 'Initial Yjs setup', tag: 'cp-01', delta: '+14 lines' },
    { name: 'Added RBAC guard', tag: 'cp-02', delta: '+28 / -4' },
    { name: 'Sandbox timeout fix', tag: 'cp-03', delta: '+9 / -2' },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-[0.9fr_1.1fr] gap-3">
      <div className="rounded-xl bg-parchment border border-white/[0.08] p-3 space-y-2">
        <div className="flex items-center justify-between text-[12px] text-ash pb-1 border-b border-white/[0.07]">
          <span className="font-medium text-driftwood">Named Checkpoints</span>
          <span className="kbd-cap">Ctrl+S</span>
        </div>
        {snapshots.map((cp, idx) => {
          const selected = idx === activeStep;
          return (
            <div
              key={cp.tag}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border transition-colors duration-150 ${
                selected
                  ? 'bg-ember/15 border-ember/40 text-ink'
                  : 'bg-white/[0.02] border-white/[0.06] text-driftwood'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <GitCommitHorizontal className="w-4 h-4 text-ash shrink-0" strokeWidth={1.5} aria-hidden="true" />
                <span className="text-[12px] font-medium truncate">{cp.name}</span>
              </div>
              <span className="text-[11px] font-mono text-ash tabular-nums shrink-0">{cp.delta}</span>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-parchment border border-white/[0.08] p-3 font-mono text-[12px] space-y-1.5">
        <div className="flex items-center justify-between text-[11px] text-ash pb-1 border-b border-white/[0.07]">
          <span>Monaco Diff · {snapshots[activeStep].tag}</span>
          <span className="inline-flex items-center gap-1.5 text-driftwood">
            <FileArchive className="w-3.5 h-3.5 text-ash" strokeWidth={1.5} aria-hidden="true" />
            <span>ZIP Export</span>
          </span>
        </div>
        <div className="px-2 py-0.5 rounded bg-crimson/12 text-crimson">
          - const timeoutMs = 0;
        </div>
        <div className="px-2 py-0.5 rounded bg-verdant/12 text-verdant">
          + const timeoutMs = EXECUTION_TIMEOUT_MS;
        </div>
        <div className="px-2 py-0.5 text-driftwood">
          {'  '}return runInEphemeralDir(files, timeoutMs);
        </div>
      </div>
    </div>
  );
}

function RbacVisual({ tick }: { tick: number }) {
  const pulseIdx = tick % 3;
  const roles = [
    {
      role: 'Owner',
      badgeClass: 'badge-role-owner',
      action: 'Manage members, roles & delete project',
      wsResult: 'SyncStep2 + Update accepted',
      allowed: true,
    },
    {
      role: 'Editor',
      badgeClass: 'badge-role-editor',
      action: 'Edit CRDT docs, run sandbox & checkpoints',
      wsResult: 'Yjs binary update broadcast to room',
      allowed: true,
    },
    {
      role: 'Viewer',
      badgeClass: 'badge-role-viewer',
      action: 'Read-only live follow & diff inspection',
      wsResult: 'Write frame dropped at WebSocket guard',
      allowed: false,
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-ash pb-2 border-b border-white/[0.07]">
        <span className="inline-flex items-center gap-1.5 text-driftwood font-medium">
          <Lock className="w-4 h-4 text-ash" strokeWidth={1.5} aria-hidden="true" />
          <span>Authenticated via Clerk &amp; HS256 JWT</span>
        </span>
        <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
          <Users className="w-3.5 h-3.5 text-ash" strokeWidth={1.5} aria-hidden="true" />
          <span>Expiring single-use /join invites</span>
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {roles.map((item, idx) => {
          const highlighted = idx === pulseIdx;
          return (
            <div
              key={item.role}
              className={`rounded-xl p-3 border transition-colors duration-200 ${
                highlighted
                  ? 'bg-linen border-white/[0.16]'
                  : 'bg-parchment border-white/[0.08]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${item.badgeClass}`}>
                  {item.role}
                </span>
                {item.allowed ? (
                  <ShieldCheck className="w-4 h-4 text-verdant" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <ShieldAlert className="w-4 h-4 text-warning-yellow" strokeWidth={1.5} aria-hidden="true" />
                )}
              </div>
              <p className="text-[12px] text-driftwood leading-snug mb-2">{item.action}</p>
              <div
                className={`text-[11px] font-mono px-2 py-1 rounded border ${
                  item.allowed
                    ? 'bg-verdant/10 border-verdant/20 text-verdant'
                    : 'bg-warning-yellow/10 border-warning-yellow/25 text-warning-yellow'
                }`}
              >
                {item.wsResult}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Interactive tabbed showcase animating Obsidian Code's workspace,
 * ephemeral execution sandbox, version checkpoints, and RBAC enforcement.
 */
export function FunctionalityShowcase() {
  const [activeTab, setActiveTab] = useState<CapabilityId>('workspace');
  const [tick, setTick] = useState<number>(0);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;

    const timer = window.setInterval(() => {
      setTick((t) => t + 1);
    }, 1600);
    return () => window.clearInterval(timer);
  }, []);

  const currentTab = CAPABILITY_TABS.find((t) => t.id === activeTab) ?? CAPABILITY_TABS[0];

  return (
    <div
      data-swarm="Capabilities"
      data-swarm-skip=""
      className="glass-panel p-5 sm:p-6 space-y-4"
    >
      {/* Segmented Tab Controls */}
      <div
        role="tablist"
        aria-label="Project capabilities"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5 apple-segmented p-1 rounded-xl"
      >
        {CAPABILITY_TABS.map((tab) => {
          const selected = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center justify-center gap-2 px-3 py-2 rounded-[8px] text-[12px] font-medium transition-[background-color,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer ${
                selected ? 'apple-segment-active text-ink' : 'text-driftwood hover:text-ink'
              }`}
            >
              <span className={selected ? 'text-amber' : 'text-ash'}>{tab.icon}</span>
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Tab Summary */}
      <div
        key={`summary-${activeTab}`}
        className="px-1 animate-[panel-reveal_240ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        <span className="text-eyebrow text-amber">{currentTab.eyebrow}</span>
        <p className="text-[14px] text-driftwood mt-1 leading-relaxed">{currentTab.summary}</p>
      </div>

      {/* Animated Feature Canvas */}
      <div
        key={`canvas-${activeTab}`}
        className="rounded-xl bg-bone border border-white/[0.08] p-4 animate-[panel-reveal_280ms_cubic-bezier(0.22,1,0.36,1)_both]"
      >
        {activeTab === 'workspace' && <WorkspaceVisual tick={tick} />}
        {activeTab === 'sandbox' && <SandboxVisual tick={tick} />}
        {activeTab === 'checkpoints' && <CheckpointsVisual tick={tick} />}
        {activeTab === 'rbac' && <RbacVisual tick={tick} />}
      </div>
    </div>
  );
}
