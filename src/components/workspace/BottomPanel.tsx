import React, { useState, useRef, useEffect } from 'react';
import { RefreshCw, AlertCircle, AlertTriangle, Copy, Check, Monitor, Smartphone, Play } from 'lucide-react';
import { Trash, ChevronUp, ChevronDown } from '../ui/AnimatedIcon';
import { BottomTab, DiagnosticsItem, ExecutionResult } from '../../lib/types';
import { useResizable } from '../../lib/useResizable';
import { api } from '../../lib/api';

interface TerminalLine {
  id: string;
  kind: 'input' | 'stdout' | 'stderr' | 'system';
  text: string;
}

export interface BottomPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  activeTab: BottomTab;
  onTabChange: (tab: BottomTab) => void;
  executionResult: ExecutionResult | null;
  onClearOutput: () => void;
  diagnostics: DiagnosticsItem[];
  onSelectProblem: (fileId: string, line: number, column: number) => void;
  previewHtml: string;
  previewNonce?: number;
  onRefreshPreview: () => void;
  onRunTerminalCommand: (command: string) => Promise<ExecutionResult | null> | void;
  activeLanguage?: string;
  activeFileName?: string;
  onRunCode?: () => void;
  canRunCode?: boolean;
  isRunningCode?: boolean;
}

const KNOWN_TERMINAL_LANGS = new Set([
  'python',
  'py',
  'node',
  'javascript',
  'js',
  'typescript',
  'ts',
  'c',
  'cpp',
  'java',
  'go',
  'ruby',
  'php',
  'bash',
  'sh',
]);

const BOTTOM_TABS: BottomTab[] = ['OUTPUT', 'TERMINAL', 'PROBLEMS', 'PREVIEW'];

export const BottomPanel: React.FC<BottomPanelProps> = ({
  isOpen,
  onToggle,
  activeTab,
  onTabChange,
  executionResult,
  onClearOutput,
  diagnostics,
  onSelectProblem,
  previewHtml,
  previewNonce,
  onRefreshPreview,
  onRunTerminalCommand,
  activeLanguage = 'javascript',
  onRunCode,
  canRunCode = true,
  isRunningCode = false,
}) => {
  const [termInput, setTermInput] = useState('');
  const [terminalLog, setTerminalLog] = useState<TerminalLine[]>([
    { id: 'init-1', kind: 'system', text: 'Console ready. Type "help" for commands.' },
  ]);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const [copiedOutput, setCopiedOutput] = useState(false);
  const [copiedTerminal, setCopiedTerminal] = useState(false);
  const [problemFilter, setProblemFilter] = useState<'all' | 'error' | 'warning'>('all');
  const [previewViewport, setPreviewViewport] = useState<'desktop' | 'mobile'>('desktop');

  const terminalEndRef = useRef<HTMLDivElement>(null);
  const termInputRef = useRef<HTMLInputElement>(null);
  const nextLineIdRef = useRef(1);

  const nextId = () => `term-${nextLineIdRef.current++}`;

  const initialMaxHeight = typeof window !== 'undefined' ? Math.floor(window.innerHeight * 0.7) : 500;
  const { size, dragHandleProps } = useResizable({
    key: 'bottomPanel',
    initial: 256,
    min: 120,
    max: initialMaxHeight,
    axis: 'y',
    reverse: true,
  });

  const errorCount = diagnostics.filter((d) => d.severity === 'error').length;
  const warnCount = diagnostics.filter((d) => d.severity === 'warning').length;

  useEffect(() => {
    if (isOpen && activeTab === 'TERMINAL') {
      terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [terminalLog, activeTab, isOpen]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      setTerminalLog([]);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = historyIndex === -1 ? history.length - 1 : Math.max(0, historyIndex - 1);
      setHistoryIndex(nextIdx);
      setTermInput(history[nextIdx] || '');
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIndex === -1) return;
      const nextIdx = historyIndex + 1;
      if (nextIdx >= history.length) {
        setHistoryIndex(-1);
        setTermInput('');
      } else {
        setHistoryIndex(nextIdx);
        setTermInput(history[nextIdx] || '');
      }
    }
  };

  const promptLanguage = activeLanguage === 'javascript' ? 'node' : activeLanguage || 'shell';

  const executeTerminalCommand = async (rawCommand: string) => {
    const raw = rawCommand.trim();
    if (!raw) return;

    setHistory((prev) => [...prev, raw]);
    setHistoryIndex(-1);
    setTermInput('');

    const promptText = `${promptLanguage} ❯ ${raw}`;
    const newLines: TerminalLine[] = [{ id: nextId(), kind: 'input', text: promptText }];

    const parts = raw.split(/\s+/);
    const cmd = parts[0].toLowerCase();

    if (cmd === 'clear') {
      setTerminalLog([]);
      return;
    }

    if (cmd === 'help') {
      newLines.push({
        id: nextId(),
        kind: 'system',
        text: [
          'Available commands:',
          '  run [file]         Run active file or specified file in its detected language',
          '  <language> <file>  Execute file with specified language runtime (e.g. python main.py, java Main.java)',
          '  runtimes           List detected execution runtimes and toolchains on this server',
          '  clear              Clear the console output (or press Ctrl+L)',
          '  help               Show this command reference',
        ].join('\n'),
      });
      setTerminalLog((prev) => [...prev, ...newLines]);
      return;
    }

    if (cmd === 'runtimes') {
      try {
        const res = await api.getRuntimes();
        const lines = res.runtimes.map(
          (r) =>
            `  ${r.language.padEnd(12)} : ${
              r.available ? `AVAILABLE ${r.version ? `(${r.version})` : ''}` : 'NOT AVAILABLE'
            }${r.hint ? ` - ${r.hint}` : ''}`
        );
        newLines.push({
          id: nextId(),
          kind: 'system',
          text: `Server Runtimes:\n${lines.join('\n')}`,
        });
      } catch (err: unknown) {
        newLines.push({
          id: nextId(),
          kind: 'stderr',
          text: `Failed to probe runtimes: ${err instanceof Error ? err.message : 'Unknown error'}`,
        });
      }
      setTerminalLog((prev) => [...prev, ...newLines]);
      return;
    }

    const isRunCmd = cmd === 'run';
    const isLangCmd = KNOWN_TERMINAL_LANGS.has(cmd) && parts.length > 1;

    if (isRunCmd || isLangCmd) {
      try {
        const res = (await onRunTerminalCommand(raw)) as ExecutionResult | null;
        if (res) {
          if (res.stdout?.length) {
            res.stdout.forEach((line) => {
              newLines.push({ id: nextId(), kind: 'stdout', text: line });
            });
          }
          if (res.stderr?.length) {
            res.stderr.forEach((line) => {
              newLines.push({ id: nextId(), kind: 'stderr', text: line });
            });
          }
          if (res.error) {
            newLines.push({ id: nextId(), kind: 'stderr', text: `Error: ${res.error}` });
          }
          if (res.exitCode !== null && res.exitCode !== undefined) {
            newLines.push({
              id: nextId(),
              kind: 'system',
              text: `[Process exited with code ${res.exitCode}]`,
            });
          }
        }
      } catch (err: unknown) {
        newLines.push({
          id: nextId(),
          kind: 'stderr',
          text: `Execution failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
        });
      }
      setTerminalLog((prev) => [...prev, ...newLines]);
      return;
    }

    newLines.push({
      id: nextId(),
      kind: 'stderr',
      text: `command not found: ${raw} (try: help)`,
    });
    setTerminalLog((prev) => [...prev, ...newLines]);
  };

  const handleTermSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await executeTerminalCommand(termInput);
  };

  const handleCopyOutput = async () => {
    if (!executionResult) return;
    const lines = [...executionResult.stdout, ...executionResult.stderr];
    if (executionResult.error) {
      lines.push(`Error: ${executionResult.error}`);
    }
    const text = lines.join('\n');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedOutput(true);
        setTimeout(() => setCopiedOutput(false), 1800);
      }
    } catch {}
  };

  const handleCopyTerminal = async () => {
    const text = terminalLog.map((line) => line.text).join('\n');
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        setCopiedTerminal(true);
        setTimeout(() => setCopiedTerminal(false), 1800);
      }
    } catch {}
  };

  const visibleDiagnostics =
    problemFilter === 'all'
      ? diagnostics
      : diagnostics.filter((d) => d.severity === problemFilter);

  return (
    <div
      style={isOpen ? { height: `${size}px` } : { height: '32px' }}
      className="relative border-t border-stone bg-bone flex flex-col select-none shrink-0 transition-colors duration-200"
    >
      {/* Resizable Top Border Drag Handle */}
      {isOpen && (
        <div
          {...dragHandleProps}
          title="Drag to resize bottom panel (double-click to reset)"
          className="absolute -top-1 left-0 right-0 h-2 cursor-row-resize hover:bg-ink/30 transition z-30 group"
        />
      )}

      {/* Panel Header Bar */}
      <div
        className={`h-8 px-3 flex items-center justify-between bg-parchment/90 shrink-0 ${
          isOpen ? 'border-b border-(--border-subtle)' : ''
        }`}
      >
        <div role="tablist" aria-label="Bottom panel tabs" className="flex items-center gap-1">
          {BOTTOM_TABS.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  onTabChange(tab);
                  if (!isOpen) onToggle();
                }}
                className={`px-2.5 h-6 text-[11px] font-sans font-semibold tracking-[0.05em] rounded-[6px] transition flex items-center gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-amber ${
                  isActive
                    ? 'bg-white/[0.09] text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'text-ash hover:text-ink hover:bg-white/[0.04]'
                }`}
              >
                <span>{tab}</span>
                {tab === 'PROBLEMS' && diagnostics.length > 0 && (
                  <span className="text-[10.5px] font-sans tabular-nums text-mist">({diagnostics.length})</span>
                )}
              </button>
            );
          })}
        </div>

        {/* Panel Actions & Collapse/Expand */}
        <div className="flex items-center gap-1">
          {activeTab === 'OUTPUT' && (
            <>
              {executionResult && (
                <button
                  type="button"
                  onClick={handleCopyOutput}
                  title="Copy Output"
                  aria-label="Copy Output"
                  className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
                >
                  {copiedOutput ? <Check className="w-3.5 h-3.5 text-verdant" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={onClearOutput}
                title="Clear Output"
                aria-label="Clear Output"
                className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
              >
                <Trash size={13} />
              </button>
            </>
          )}

          {activeTab === 'TERMINAL' && (
            <>
              {terminalLog.length > 0 && (
                <button
                  type="button"
                  onClick={handleCopyTerminal}
                  title="Copy Terminal Log"
                  aria-label="Copy Terminal Log"
                  className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
                >
                  {copiedTerminal ? <Check className="w-3.5 h-3.5 text-verdant" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              )}
              <button
                type="button"
                onClick={() => setTerminalLog([])}
                title="Clear Terminal Console"
                aria-label="Clear Terminal Console"
                className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
              >
                <Trash size={13} />
              </button>
            </>
          )}

          {activeTab === 'PREVIEW' && (
            <>
              <div
                className="flex items-center apple-segmented rounded-md p-0.5 mr-0.5"
                role="group"
                aria-label="Preview viewport"
              >
                <button
                  type="button"
                  onClick={() => setPreviewViewport('desktop')}
                  title="Desktop Viewport"
                  aria-label="Desktop Preview"
                  aria-pressed={previewViewport === 'desktop'}
                  className={`w-5 h-5 flex items-center justify-center rounded-[4px] transition cursor-pointer ${
                    previewViewport === 'desktop' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                  }`}
                >
                  <Monitor className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewViewport('mobile')}
                  title="Mobile Viewport (390px)"
                  aria-label="Mobile Preview"
                  aria-pressed={previewViewport === 'mobile'}
                  className={`w-5 h-5 flex items-center justify-center rounded-[4px] transition cursor-pointer ${
                    previewViewport === 'mobile' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                  }`}
                >
                  <Smartphone className="w-3 h-3" />
                </button>
              </div>
              <button
                type="button"
                onClick={onRefreshPreview}
                title="Refresh Preview"
                aria-label="Refresh Preview"
                className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onToggle}
            title={isOpen ? 'Collapse Panel' : 'Expand Panel'}
            aria-label={isOpen ? 'Collapse Bottom Panel' : 'Expand Bottom Panel'}
            className="w-6 h-6 flex items-center justify-center rounded-md text-ash hover:text-ink hover:bg-white/[0.08] focus:outline-none focus-visible:ring-2 focus-visible:ring-amber transition cursor-pointer"
          >
            {isOpen ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
          </button>
        </div>
      </div>

      {/* Panel Body */}
      {isOpen && (
        <div className="flex-1 overflow-hidden p-3 font-mono text-[12px] leading-[1.55] select-text selectable-text">
          {/* 1. OUTPUT TAB */}
          {activeTab === 'OUTPUT' && (
            <div className="h-full overflow-y-auto space-y-1">
              {executionResult ? (
                <>
                  <div className="text-[11.5px] font-sans text-driftwood mb-2 border-b border-(--border-subtle) pb-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      {executionResult.exitCode !== null && executionResult.exitCode !== undefined && (
                        <span
                          className={`font-mono font-medium tabular-nums px-2 py-0.5 rounded-full text-[11px] border ${
                            executionResult.exitCode === 0
                              ? 'bg-verdant/10 text-verdant border-verdant/25'
                              : 'bg-crimson/10 text-crimson border-crimson/25'
                          }`}
                        >
                          exit {executionResult.exitCode}
                        </span>
                      )}
                      <span className="tabular-nums">Time: {executionResult.executionTimeMs}ms</span>
                      {executionResult.language && (
                        <span className="text-mist">({executionResult.language})</span>
                      )}
                    </div>
                    <span className="text-mist tabular-nums">
                      {new Date(executionResult.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  {executionResult.stdout.map((line, idx) => (
                    <div key={idx} className="text-ink whitespace-pre-wrap">
                      {line}
                    </div>
                  ))}
                  {executionResult.stderr.map((line, idx) => (
                    <div key={idx} className="text-warning-yellow whitespace-pre-wrap">
                      {line}
                    </div>
                  ))}
                  {executionResult.error && (
                    <div className="text-crimson font-normal whitespace-pre-wrap">
                      Error: {executionResult.error}
                    </div>
                  )}
                </>
              ) : (
                <div className="flex flex-wrap items-center gap-3 py-1">
                  <p className="text-mist italic">
                    No execution output yet. Click 'Run' to test your code.
                  </p>
                  {onRunCode && canRunCode && (
                    <button
                      type="button"
                      onClick={onRunCode}
                      disabled={isRunningCode}
                      className="btn-secondary min-h-0 h-7 px-2.5 text-[11.5px] font-sans disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      <Play className="w-3 h-3 text-amber" />
                      <span>Run Active File</span>
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 2. TERMINAL TAB */}
          {activeTab === 'TERMINAL' && (
            <div
              className="h-full flex flex-col justify-between overflow-hidden"
              onClick={() => {
                if (!window.getSelection()?.toString()) {
                  termInputRef.current?.focus();
                }
              }}
            >
              <div className="flex-1 overflow-y-auto space-y-1.5 text-ink pr-1">
                {terminalLog.map((line) => (
                  <div
                    key={line.id}
                    className={`whitespace-pre-wrap font-mono text-xs ${
                      line.kind === 'input'
                        ? 'text-ink font-medium'
                        : line.kind === 'stdout'
                        ? 'text-verdant'
                        : line.kind === 'stderr'
                        ? 'text-warning-yellow'
                        : 'text-driftwood italic'
                    }`}
                  >
                    {line.text}
                  </div>
                ))}
                <div ref={terminalEndRef} />
              </div>
              <div className="mt-1.5 space-y-1.5">
                <div className="flex items-center gap-1.5 flex-wrap">
                  {(['help', 'runtimes', 'run'] as const).map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        void executeTerminalCommand(cmd);
                      }}
                      className="px-2 py-0.5 rounded-md bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-[10.5px] font-mono text-ash hover:text-ink transition cursor-pointer"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
                <form
                  onSubmit={handleTermSubmit}
                  className="flex items-center gap-2 border border-white/[0.09] bg-parchment/80 px-3 h-8 rounded-lg focus-within:ring-2 focus-within:ring-amber/30 focus-within:border-amber transition"
                >
                  <span className="text-ash font-mono whitespace-nowrap select-none font-medium text-[12px]">
                    {promptLanguage} ❯
                  </span>
                  <input
                    ref={termInputRef}
                    type="text"
                    aria-label="Terminal command"
                    placeholder="Type 'run', 'python main.py', 'runtimes', or 'help'..."
                    value={termInput}
                    onChange={(e) => setTermInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 bg-transparent border-none text-ink focus:outline-none text-[12px] font-mono placeholder:text-mist"
                  />
                </form>
              </div>
            </div>
          )}

          {/* 3. PROBLEMS TAB */}
          {activeTab === 'PROBLEMS' && (
            <div className="h-full overflow-y-auto space-y-1">
              <div className="flex items-center justify-between gap-4 text-[11.5px] font-sans tabular-nums text-driftwood mb-2 border-b border-(--border-subtle) pb-1.5">
                <div className="flex items-center gap-4">
                  <span className="flex items-center gap-1.5 text-crimson font-medium">
                    <AlertCircle className="w-3.5 h-3.5" /> {errorCount} Errors
                  </span>
                  <span className="flex items-center gap-1.5 text-warning-yellow font-medium">
                    <AlertTriangle className="w-3.5 h-3.5" /> {warnCount} Warnings
                  </span>
                </div>
                {diagnostics.length > 0 && (
                  <div className="flex items-center gap-1" role="group" aria-label="Filter problems">
                    {(['all', 'error', 'warning'] as const).map((kind) => (
                      <button
                        key={kind}
                        type="button"
                        onClick={() => setProblemFilter(kind)}
                        aria-pressed={problemFilter === kind}
                        className={`px-2 py-0.5 rounded text-[11px] font-medium capitalize transition cursor-pointer ${
                          problemFilter === kind
                            ? 'bg-white/[0.09] text-ink'
                            : 'text-ash hover:text-ink hover:bg-white/[0.04]'
                        }`}
                      >
                        {kind}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {visibleDiagnostics.length === 0 ? (
                <p className="text-mist font-sans text-[12.5px] py-2">
                  No issues found.
                </p>
              ) : (
                visibleDiagnostics.map((diag) => (
                  <button
                    key={diag.id}
                    type="button"
                    onClick={() => onSelectProblem(diag.fileId, diag.line, diag.column)}
                    className="w-full text-left flex items-start gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.05] cursor-pointer transition border border-transparent hover:border-white/[0.06] focus:outline-none focus-visible:ring-1 focus-visible:ring-amber"
                  >
                    {diag.severity === 'error' && (
                      <AlertCircle className="w-3.5 h-3.5 text-crimson mt-0.5 shrink-0" />
                    )}
                    {diag.severity === 'warning' && (
                      <AlertTriangle className="w-3.5 h-3.5 text-warning-yellow mt-0.5 shrink-0" />
                    )}
                    {diag.severity === 'info' && (
                      <AlertCircle className="w-3.5 h-3.5 text-ash mt-0.5 shrink-0" />
                    )}

                    <div className="flex-1 overflow-hidden">
                      <div className="text-ink font-sans text-[12.5px] font-medium truncate">{diag.message}</div>
                      <div className="text-[11px] text-mist font-mono tabular-nums mt-0.5">
                        {diag.fileName || 'file'} [{diag.line}:{diag.column}] &bull; {diag.source}
                      </div>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}

          {/* 4. PREVIEW TAB */}
          {activeTab === 'PREVIEW' && (
            <div className="h-full w-full flex justify-center bg-parchment/70 rounded-md overflow-hidden">
              <div
                className={`h-full bg-white rounded-md border border-stone overflow-hidden transition-[width] duration-200 ${
                  previewViewport === 'mobile' ? 'w-[390px] max-w-full shadow-2xl' : 'w-full'
                }`}
              >
                <iframe
                  key={previewNonce}
                  title="HTML Preview Sandbox"
                  srcDoc={previewHtml}
                  sandbox="allow-scripts allow-modals"
                  className="w-full h-full border-none"
                />
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
