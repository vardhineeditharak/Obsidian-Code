import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as Y from 'yjs';
import {
  ArrowLeftRight,
  CheckCircle2,
  Database,
  GitMerge,
  Pause,
  Play,
  Wifi,
  WifiOff,
} from 'lucide-react';

type ConvergencePhase = 'synced' | 'diverging' | 'exchanging' | 'converged';

interface ReplicaSnapshot {
  textA: string;
  textB: string;
  svABytes: number;
  svBBytes: number;
  deltaAtoBBytes: number;
  deltaBtoABytes: number;
  converged: boolean;
}

const BASE_CODE = [
  'export function syncDocument(doc: Y.Doc) {',
  '  const ytext = doc.getText("content");',
  '  return ytext.toString();',
  '}',
].join('\n');

const ALICE_EDIT = '  const vector = Y.encodeStateVector(doc);\n';
const BOB_EDIT = '\n// Persisted via IndexedDB & WebSocket';

/**
 * Computes a real Yjs CRDT state snapshot for the current animation phase
 * using two live Y.Doc replicas, state vectors, and delta updates.
 */
function buildRealYjsPhaseState(phase: ConvergencePhase, round: number): ReplicaSnapshot {
  const docA = new Y.Doc();
  const docB = new Y.Doc();
  const textA = docA.getText('content');
  const textB = docB.getText('content');

  textA.insert(0, BASE_CODE);
  Y.applyUpdate(docB, Y.encodeStateAsUpdate(docA));

  if (phase === 'synced') {
    const svA = Y.encodeStateVector(docA);
    const svB = Y.encodeStateVector(docB);
    return {
      textA: textA.toString(),
      textB: textB.toString(),
      svABytes: svA.byteLength,
      svBBytes: svB.byteLength,
      deltaAtoBBytes: 0,
      deltaBtoABytes: 0,
      converged: textA.toString() === textB.toString(),
    };
  }

  const insertAnchor = textA.toString().indexOf('  return ytext.toString();');
  const aliceLine =
    round % 2 === 0
      ? ALICE_EDIT
      : '  const delta = Y.encodeStateAsUpdate(doc);\n';
  textA.insert(insertAnchor >= 0 ? insertAnchor : textA.length, aliceLine);

  const bobNote =
    round % 2 === 0
      ? BOB_EDIT
      : '\n// Merged without lock contention';
  textB.insert(textB.length, bobNote);

  const svA = Y.encodeStateVector(docA);
  const svB = Y.encodeStateVector(docB);
  const deltaAtoB = Y.encodeStateAsUpdate(docA, svB);
  const deltaBtoA = Y.encodeStateAsUpdate(docB, svA);

  if (phase === 'converged') {
    Y.applyUpdate(docB, deltaAtoB);
    Y.applyUpdate(docA, deltaBtoA);
  }

  const finalA = textA.toString();
  const finalB = textB.toString();

  return {
    textA: finalA,
    textB: finalB,
    svABytes: svA.byteLength,
    svBBytes: svB.byteLength,
    deltaAtoBBytes: deltaAtoB.byteLength,
    deltaBtoABytes: deltaBtoA.byteLength,
    converged: finalA === finalB,
  };
}

const PHASE_ORDER: ConvergencePhase[] = ['synced', 'diverging', 'exchanging', 'converged'];

const PHASE_META: Record<
  ConvergencePhase,
  {
    step: string;
    title: string;
    description: string;
  }
> = {
  synced: {
    step: '1 / 4',
    title: 'Shared Y.Doc State',
    description: 'Both peers hold identical CRDT state synchronized over WebSocket',
  },
  diverging: {
    step: '2 / 4',
    title: 'Concurrent Local Edits',
    description: 'Replica B goes offline while both peers edit with IndexedDB buffering',
  },
  exchanging: {
    step: '3 / 4',
    title: 'State Vector Exchange',
    description: 'Reconnecting peers exchange state vectors and missing binary deltas',
  },
  converged: {
    step: '4 / 4',
    title: 'Deterministic Merge',
    description: 'Commutative Yjs updates converge both replicas byte-for-byte',
  },
};

interface CodePaneProps {
  label: string;
  authorColor: string;
  badgeText: string;
  online: boolean;
  code: string;
  highlightAlice: boolean;
  highlightBob: boolean;
  isConverged: boolean;
}

function CodePane({
  label,
  authorColor,
  badgeText,
  online,
  code,
  highlightAlice,
  highlightBob,
  isConverged,
}: CodePaneProps) {
  const lines = code.split('\n');

  return (
    <div className="rounded-xl bg-parchment border border-white/[0.08] overflow-hidden flex flex-col min-w-0">
      <div className="h-9 px-3 border-b border-white/[0.08] bg-bone flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-2 h-2 rounded-full shrink-0"
            style={{ backgroundColor: authorColor }}
            aria-hidden="true"
          />
          <span className="text-[12px] font-medium text-ink truncate">{label}</span>
          <span className="text-[11px] font-mono text-ash shrink-0">{badgeText}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {online ? (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-verdant">
              <Wifi className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>WS</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-warning-yellow">
              <WifiOff className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>IndexedDB</span>
            </span>
          )}
        </div>
      </div>

      <div className="p-3 font-mono text-[12px] leading-[1.6] overflow-x-auto selectable-text">
        {lines.map((line, index) => {
          const isAliceLine =
            highlightAlice &&
            (line.includes('encodeStateVector') || line.includes('encodeStateAsUpdate'));
          const isBobLine =
            highlightBob &&
            (line.includes('Persisted via IndexedDB') || line.includes('Merged without lock'));

          const gutterColor = isAliceLine
            ? '#a78bfa'
            : isBobLine
            ? '#4ade80'
            : 'rgba(255, 255, 255, 0.12)';

          return (
            <div
              key={`${index}-${line}`}
              className={`flex items-start gap-2.5 px-1.5 rounded transition-colors duration-200 ${
                isAliceLine ? 'bg-ember/15' : isBobLine ? 'bg-verdant/10' : ''
              }`}
            >
              <span
                className="w-[3px] self-stretch rounded-full shrink-0 my-1 transition-colors duration-200"
                style={{ backgroundColor: gutterColor }}
                aria-hidden="true"
              />
              <span className="w-4 text-right text-[11px] text-mist tabular-nums select-none shrink-0">
                {index + 1}
              </span>
              <span className="text-ink whitespace-pre">
                {line || ' '}
                {isAliceLine && !isConverged && (
                  <span
                    className="inline-block w-[2px] h-[14px] align-middle ml-1 bg-amber"
                    aria-hidden="true"
                  />
                )}
                {isBobLine && !isConverged && (
                  <span
                    className="inline-block w-[2px] h-[14px] align-middle ml-1 bg-verdant"
                    aria-hidden="true"
                  />
                )}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Interactive, real-Yjs CRDT convergence simulator demonstrating concurrent edits,
 * offline IndexedDB buffering, state-vector delta exchange, and deterministic convergence.
 */
export function ConvergenceShowcase() {
  const [phaseIndex, setPhaseIndex] = useState<number>(0);
  const [round, setRound] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reducedMotionRef.current) {
        setIsPlaying(false);
        setPhaseIndex(3);
      }
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) return;
    const delays = [1800, 2300, 1900, 2800];
    const timer = window.setTimeout(() => {
      setPhaseIndex((prev) => {
        const next = (prev + 1) % PHASE_ORDER.length;
        if (next === 0) {
          setRound((r) => r + 1);
        }
        return next;
      });
    }, delays[phaseIndex]);
    return () => window.clearTimeout(timer);
  }, [isPlaying, phaseIndex]);

  const phase = PHASE_ORDER[phaseIndex];
  const meta = PHASE_META[phase];

  const snapshot = useMemo(() => buildRealYjsPhaseState(phase, round), [phase, round]);

  return (
    <div
      data-swarm="Yjs CRDT Convergence"
      data-swarm-skip=""
      className="glass-panel p-5 sm:p-6 relative overflow-hidden text-left"
    >
      {/* Window / Simulation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] text-ash shrink-0">
            <GitMerge className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-ink">
                Live Yjs CRDT Convergence
              </span>
              <span className="font-mono text-[11px] text-ash tabular-nums">
                {meta.step}
              </span>
            </div>
            <p className="text-[12px] text-ash truncate">{meta.description}</p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause convergence animation' : 'Play convergence animation'}
            className="btn-secondary h-8 min-h-0 px-3 text-[12px]"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden="true" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Phase Stepper */}
      <div
        role="tablist"
        aria-label="CRDT convergence phases"
        className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 my-4 apple-segmented p-1 rounded-[10px]"
      >
        {PHASE_ORDER.map((item, idx) => {
          const active = idx === phaseIndex;
          return (
            <button
              key={item}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setIsPlaying(false);
                setPhaseIndex(idx);
              }}
              className={`px-2.5 py-1.5 rounded-[7px] text-[12px] font-medium transition-[background-color,color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] text-center cursor-pointer ${
                active ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
              }`}
            >
              {PHASE_META[item].title}
            </button>
          );
        })}
      </div>

      {/* Dual Replica Panes + Sync Bridge */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_auto_1fr] gap-3 items-stretch">
        <CodePane
          label="Replica A · Alice"
          authorColor="#a78bfa"
          badgeText="Editor"
          online={true}
          code={snapshot.textA}
          highlightAlice={phase !== 'synced'}
          highlightBob={phase === 'converged'}
          isConverged={phase === 'converged'}
        />

        {/* State-Vector Relay Bridge */}
        <div className="flex lg:flex-col items-center justify-center gap-2 px-3 py-2 rounded-xl bg-parchment border border-white/[0.08] min-w-[136px]">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-driftwood">
            <Database className="w-3.5 h-3.5 text-ash" strokeWidth={1.5} aria-hidden="true" />
            <span>Yjs Relay</span>
          </div>

          <div className="relative w-20 lg:w-full h-6 flex items-center justify-center overflow-hidden">
            <div className="w-full h-px bg-white/[0.12]" aria-hidden="true" />
            {phase === 'exchanging' && (
              <>
                <span
                  className="absolute left-1 w-2 h-2 rounded-full bg-amber animate-[packet-right_1.2s_cubic-bezier(0.22,1,0.36,1)_infinite]"
                  aria-hidden="true"
                />
                <span
                  className="absolute right-1 w-2 h-2 rounded-full bg-verdant animate-[packet-left_1.2s_cubic-bezier(0.22,1,0.36,1)_infinite]"
                  aria-hidden="true"
                />
              </>
            )}
            {phase === 'converged' && (
              <CheckCircle2
                className="relative w-4 h-4 text-verdant bg-parchment rounded-full"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
            {phase === 'diverging' && (
              <span className="relative px-1.5 py-0.5 rounded text-[11px] font-mono bg-bone text-warning-yellow border border-white/[0.1]">
                buffered
              </span>
            )}
            {phase === 'synced' && (
              <ArrowLeftRight
                className="relative w-4 h-4 text-ash bg-parchment px-0.5"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            )}
          </div>

          <div className="text-[11px] font-mono text-ash text-center leading-tight tabular-nums">
            <div>
              SV: {snapshot.svABytes}B / {snapshot.svBBytes}B
            </div>
            <div>
              Δ: {snapshot.deltaAtoBBytes}B ↔ {snapshot.deltaBtoABytes}B
            </div>
          </div>
        </div>

        <CodePane
          label="Replica B · Bob"
          authorColor="#4ade80"
          badgeText="Editor"
          online={phase !== 'diverging'}
          code={snapshot.textB}
          highlightAlice={phase === 'converged'}
          highlightBob={phase !== 'synced'}
          isConverged={phase === 'converged'}
        />
      </div>

      {/* Convergence Verification Footer */}
      <div className="mt-4 pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-[12px]">
        <div className="flex items-center gap-2 font-mono">
          <span
            className={`inline-block w-2 h-2 rounded-full ${
              snapshot.converged ? 'bg-verdant' : 'bg-warning-yellow'
            }`}
            aria-hidden="true"
          />
          <span className={snapshot.converged ? 'text-verdant font-medium' : 'text-warning-yellow font-medium'}>
            {snapshot.converged
              ? 'Replica A === Replica B (Converged)'
              : 'Divergent local states queued for delta reconciliation'}
          </span>
        </div>
        <span className="text-[12px] font-mono text-ash tabular-nums">
          Live <code className="text-driftwood">Y.Doc</code> state vectors
        </span>
      </div>
    </div>
  );
}
