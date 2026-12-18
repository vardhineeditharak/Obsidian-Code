import React, { useState, useEffect, useCallback } from 'react';
import { History, RotateCcw, Clock, User as UserIcon, Plus, Columns2 } from 'lucide-react';
import { DiffEditor, DiffBeforeMount, DiffOnMount } from '@monaco-editor/react';
import { VersionCheckpoint, ProjectFile, ProjectRole } from '../../lib/types';
import { api } from '../../lib/api';
import { notify } from '../../lib/notifications';
import { sound } from '../../lib/audio/soundEngine';
import { detectLanguage } from '../../lib/language';
import '../../lib/monacoSetup';
import { Modal, ConfirmDialog } from '../ui/Dialog';
import { editorOptions } from './editorOptions';

export interface VersionHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  files: ProjectFile[];
  activeFileId: string | null;
  currentContent: string;
  userRole?: ProjectRole;
  onRestoreContent: (fileId: string, restoredContent: string) => void;
  onRestoreVersion?: (version: VersionCheckpoint) => Promise<void>;
  getFileContent?: (fileId: string) => string;
  onCreateCheckpoint?: () => void;
}

function formatRelativeTime(dateInput: string | number | Date): string {
  const time = new Date(dateInput).getTime();
  const diffSec = Math.max(0, Math.floor((Date.now() - time) / 1000));
  if (diffSec < 10) return 'just now';
  if (diffSec < 60) return `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin === 1) return '1 min ago';
  if (diffMin < 60) return `${diffMin} mins ago`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour === 1) return '1 hr ago';
  if (diffHour < 24) return `${diffHour} hrs ago`;
  const diffDays = Math.floor(diffHour / 24);
  if (diffDays === 1) return 'yesterday';
  return `${diffDays}d ago`;
}

export const VersionHistoryModal: React.FC<VersionHistoryModalProps> = ({
  isOpen,
  onClose,
  projectId,
  files,
  activeFileId,
  currentContent,
  userRole = 'editor',
  onRestoreContent,
  onRestoreVersion,
  getFileContent,
  onCreateCheckpoint,
}) => {
  const [versions, setVersions] = useState<VersionCheckpoint[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<VersionCheckpoint | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string>(activeFileId || '');
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [showConfirmRestore, setShowConfirmRestore] = useState(false);
  const [renderSideBySide, setRenderSideBySide] = useState(true);

  const loadVersions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getVersions(projectId);
      setVersions(data);
      setSelectedVersion(data.length > 0 ? data[0] : null);
    } catch (err: unknown) {
      notify.error(
        'Failed to load version history',
        err instanceof Error ? err.message : 'Unable to fetch checkpoints'
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  // Checkpoints are loaded only when the modal opens (or the project changes). Autosaves
  // replace `files` every few seconds and must not reset the selected checkpoint.
  useEffect(() => {
    if (!isOpen) return;
    loadVersions();
  }, [isOpen, projectId, loadVersions]);

  useEffect(() => {
    if (!isOpen) return;
    if (activeFileId) {
      setSelectedFileId(activeFileId);
    } else {
      const firstNonFolder = files.find((f) => !f.isFolder);
      setSelectedFileId(firstNonFolder?._id || '');
    }
  }, [isOpen, activeFileId, files]);

  if (!isOpen) return null;

  const currentFile = files.find((f) => f._id === selectedFileId);
  const historicalFile = selectedVersion?.files.find((f) => f.fileId === selectedFileId);
  const historicalContent = historicalFile ? historicalFile.content : '';
  const modifiedContent =
    selectedFileId === activeFileId
      ? currentContent
      : getFileContent
      ? getFileContent(selectedFileId)
      : currentFile?.content || '';

  const diffLanguage = currentFile
    ? detectLanguage(currentFile.name) || currentFile.language || 'plaintext'
    : 'plaintext';

  const handleBeforeMount: DiffBeforeMount = (monaco) => {
    monaco.editor.defineTheme('obsidian-crystalline', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: '', foreground: 'eeeeee', background: '171717' },
        { token: 'comment', foreground: '6b6b6b', fontStyle: 'italic' },
        { token: 'keyword', foreground: 'a78bfa', fontStyle: 'bold' },
        { token: 'string', foreground: '4ade80' },
        { token: 'number', foreground: 'facc15' },
        { token: 'function', foreground: 'eeeeee' },
        { token: 'type', foreground: 'bcbcbc' },
        { token: 'variable', foreground: 'eeeeee' },
        { token: 'delimiter', foreground: 'a3a3a3' },
      ],
      colors: {
        'editor.background': '#171717',
        'editor.foreground': '#eeeeee',
        'editorLineNumber.foreground': '#6b6b6b',
        'editorLineNumber.activeForeground': '#eeeeee',
        'editorCursor.foreground': '#a78bfa',
        'editor.selectionBackground': '#7c3aed59',
        'editor.inactiveSelectionBackground': '#7c3aed26',
        'editor.lineHighlightBackground': '#1e1e1e',
        'editorIndentGuide.background': '#2a2a2a',
        'editorIndentGuide.activeBackground': '#3f3f3f',
        'editorGutter.background': '#171717',
      },
    });
  };

  const handleDiffMount: DiffOnMount = (_editor, monaco) => {
    try {
      monaco.editor.remeasureFonts();
    } catch {}
  };

  const handleConfirmRestore = async () => {
    if (!selectedVersion) return;
    setRestoring(true);
    try {
      if (onRestoreVersion) {
        await onRestoreVersion(selectedVersion);
      } else {
        await api.restoreVersion(selectedVersion._id);
        if (historicalFile) {
          onRestoreContent(selectedFileId, historicalContent);
        }
        notify.checkpointRestored(selectedVersion.name);
        sound.checkpointSaved();
      }
      setShowConfirmRestore(false);
      onClose();
    } catch (err: unknown) {
      notify.error('Restore failed', err instanceof Error ? err.message : 'Unable to restore version');
    } finally {
      setRestoring(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="max-w-6xl"
      className="h-[85vh] p-0"
      title={
        <div className="flex items-center gap-2.5">
          <History className="w-4 h-4 text-ash" />
          <h2 className="text-[15px] font-medium tracking-[-0.015em] text-ink">Version History</h2>
        </div>
      }
    >
      {/* Modal Workspace Grid */}
      <div className="flex-1 flex flex-col sm:flex-row overflow-hidden min-h-0">
        {/* Left Checkpoint List Drawer */}
        <div className="w-full sm:w-72 md:w-80 max-h-48 sm:max-h-none border-b sm:border-b-0 sm:border-r border-(--border-subtle) bg-parchment/70 flex flex-col shrink-0">
          <div className="h-11 px-3.5 border-b border-(--border-subtle) flex items-center justify-between">
            <span className="text-eyebrow tabular-nums">
              Checkpoints ({versions.length})
            </span>
            {onCreateCheckpoint && userRole !== 'viewer' && (
              <button
                type="button"
                onClick={onCreateCheckpoint}
                aria-label="Save new checkpoint"
                title="Save New Checkpoint"
                className="btn-secondary min-h-0 h-6.5 px-2 text-[11px] flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                <span>Save</span>
              </button>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-2.5 space-y-1.5">
            {loading && <p className="text-[12px] font-sans text-mist p-4">Loading checkpoints…</p>}
            {!loading && versions.length === 0 && (
              <div className="text-center p-6 text-mist text-[12.5px] font-sans leading-relaxed">
                No checkpoints yet. Press Ctrl+S or create one.
              </div>
            )}
            {versions.map((v) => {
              const isSelected = selectedVersion?._id === v._id;
              return (
                <button
                  key={v._id}
                  type="button"
                  onClick={() => setSelectedVersion(v)}
                  className={`w-full text-left p-3 rounded-xl border transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber ${
                    isSelected
                      ? 'bg-bone border-amber/60 text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                      : 'bg-transparent border-transparent text-driftwood hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="font-medium text-[13.5px] text-ink truncate">{v.name}</span>
                      <span
                        className={`tag-badge shrink-0 ${
                          v.type === 'auto'
                            ? 'bg-white/[0.06] text-ash border border-white/[0.09]'
                            : 'bg-amber/15 text-amber border border-amber/30'
                        }`}
                      >
                        {v.type === 'auto' ? 'Auto' : 'Manual'}
                      </span>
                    </div>
                    <span
                      className="text-[11px] font-sans tabular-nums text-mist flex items-center gap-1 shrink-0 ml-2"
                      title={new Date(v.createdAt).toLocaleString()}
                    >
                      <Clock className="w-3 h-3" />
                      {formatRelativeTime(v.createdAt)}
                    </span>
                  </div>
                  {v.note && <p className="text-[12px] text-driftwood line-clamp-1 mb-1">{v.note}</p>}
                  <div className="flex items-center gap-1.5 text-[11px] font-sans text-ash">
                    <UserIcon className="w-3 h-3" />
                    <span>{v.createdBy?.name || 'Unknown'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Diff Comparison Area */}
        <div className="flex-1 flex flex-col bg-parchment min-w-0">
          {/* Diff Controls Header */}
          <div className="h-11 flex items-center justify-between px-4 border-b border-(--border-subtle) bg-bone/60 text-[12px] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <label htmlFor="compare-file-select" className="text-driftwood font-sans font-medium text-[12px] shrink-0">
                Comparing:
              </label>
              <select
                id="compare-file-select"
                aria-label="Select file to compare"
                value={selectedFileId}
                onChange={(e) => setSelectedFileId(e.target.value)}
                className="h-7 bg-white/[0.04] text-ink border border-white/[0.1] rounded-md px-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber font-sans text-[12px] cursor-pointer max-w-[240px] truncate"
              >
                {files
                  .filter((f) => !f.isFolder)
                  .map((f) => (
                    <option key={f._id} value={f._id} className="bg-bone text-ink">
                      {f.path || f.name}
                    </option>
                  ))}
              </select>
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-mist font-sans text-[11.5px] hidden lg:inline">
                Original (Checkpoint) ⟷ Modified (Current)
              </span>
              <button
                type="button"
                onClick={() => setRenderSideBySide((prev) => !prev)}
                aria-pressed={renderSideBySide}
                aria-label={renderSideBySide ? 'Switch to inline diff' : 'Switch to side-by-side diff'}
                title={renderSideBySide ? 'Inline Diff' : 'Side-by-Side Diff'}
                className="btn-secondary min-h-0 h-7 px-2.5 text-[11.5px] flex items-center gap-1.5"
              >
                <Columns2 className="w-3 h-3" />
                <span className="hidden sm:inline">{renderSideBySide ? 'Side by Side' : 'Inline'}</span>
              </button>
              {selectedVersion && (
                <button
                  type="button"
                  onClick={() => setShowConfirmRestore(true)}
                  disabled={restoring || userRole === 'viewer'}
                  title={
                    userRole === 'viewer'
                      ? 'Viewers cannot restore checkpoints'
                      : 'Restore this checkpoint to workspace'
                  }
                  className="btn-primary min-h-0 h-7 px-3 text-[12px] flex items-center gap-1.5 disabled:opacity-40 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{restoring ? 'Restoring…' : 'Restore This Version'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Monaco Diff Editor */}
          <div className="flex-1 selectable-text min-h-0">
            <DiffEditor
              original={historicalContent}
              modified={modifiedContent}
              language={diffLanguage}
              theme="obsidian-crystalline"
              beforeMount={handleBeforeMount}
              onMount={handleDiffMount}
              keepCurrentOriginalModel={true}
              keepCurrentModifiedModel={true}
              options={{
                readOnly: true,
                renderSideBySide,
                minimap: { enabled: false },
                fontSize: editorOptions.fontSize,
                fontFamily: editorOptions.fontFamily,
                fontLigatures: editorOptions.fontLigatures,
                lineHeight: editorOptions.lineHeight,
                lineNumbers: 'on',
                scrollBeyondLastLine: false,
              }}
            />
          </div>
        </div>
      </div>

      {/* Restore Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showConfirmRestore && !!selectedVersion}
        title="Restore Checkpoint"
        message={`Are you sure you want to restore checkpoint "${selectedVersion?.name}"? All workspace files will be reverted to this saved version.`}
        confirmText={restoring ? 'Restoring…' : 'Confirm Restore'}
        cancelText="Cancel"
        isDestructive
        onConfirm={handleConfirmRestore}
        onCancel={() => setShowConfirmRestore(false)}
      />
    </Modal>
  );
};
