import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  AlertCircle,
  ArrowDownAZ,
  ArrowRight,
  Binary,
  Check,
  ClipboardPaste,
  Clock,
  Globe,
  LayoutGrid,
  Link as LinkIcon,
  List as ListIcon,
  Search,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  FolderOpen,
  LogOut,
  Plus,
  Trash,
  Users,
} from '../ui/AnimatedIcon';
import { ConfirmDialog, Modal } from '../ui/Dialog';
import { SkeletonGrid } from '../ui/Skeleton';
import { BrandMark } from '../ui/BrandMark';
import type { Project, User } from '../../lib/types';
import { api } from '../../lib/api';
import { notify } from '../../lib/notifications';
import { sound } from '../../lib/audio/soundEngine';

type ProjectTemplate = 'blank' | 'web' | 'node' | 'algorithms';

const TEMPLATE_OPTIONS: Array<{
  id: ProjectTemplate;
  label: string;
  sub: string;
  renderIcon: (isSelected: boolean) => React.ReactNode;
}> = [
  {
    id: 'web',
    label: 'Web App',
    sub: 'HTML, CSS, JS',
    renderIcon: (isSelected) => (
      <Globe className={`w-4 h-4 mb-1.5 transition-colors ${isSelected ? 'text-amber' : 'text-ash'}`} />
    ),
  },
  {
    id: 'node',
    label: 'Node.js',
    sub: 'Package & script',
    renderIcon: (isSelected) => (
      <Terminal className={`w-4 h-4 mb-1.5 transition-colors ${isSelected ? 'text-amber' : 'text-ash'}`} />
    ),
  },
  {
    id: 'algorithms',
    label: 'Algorithms',
    sub: 'Data structures',
    renderIcon: (isSelected) => (
      <Binary className={`w-4 h-4 mb-1.5 transition-colors ${isSelected ? 'text-amber' : 'text-ash'}`} />
    ),
  },
  {
    id: 'blank',
    label: 'Blank',
    sub: 'Clean slate',
    renderIcon: (isSelected) => (
      <Sparkles className={`w-4 h-4 mb-1.5 transition-colors ${isSelected ? 'text-amber' : 'text-ash'}`} />
    ),
  },
];

function getErrorMessage(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function extractInviteToken(rawToken: string): string {
  if (rawToken.includes('/join/')) {
    return rawToken.split('/join/').pop()?.trim() ?? '';
  }
  return rawToken.trim();
}

function formatUpdatedRelative(dateStr: string): string {
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return 'Recently';
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return `${diffHrs}h ago`;
  const diffDays = Math.floor(diffHrs / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

type DashboardSort = 'recent' | 'name';
type DashboardView = 'grid' | 'list';

function readLayoutPreference<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const val = localStorage.getItem(key);
    if (val && (allowed as readonly string[]).includes(val)) return val as T;
  } catch {}
  return fallback;
}

export interface DashboardProps {
  user: User;
  onOpenProject: (projectId: string) => void;
  onLogout: () => void;
  initialInviteToken?: string | null;
  onClearInviteToken?: () => void;
}

export function Dashboard({
  user,
  onOpenProject,
  onLogout,
  initialInviteToken,
  onClearInviteToken,
}: DashboardProps) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');
  const [newProjectDesc, setNewProjectDesc] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<ProjectTemplate>('web');
  const [inviteToken, setInviteToken] = useState('');
  const [creating, setCreating] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(
    null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<DashboardSort>(() =>
    readLayoutPreference('obsidian.layout.dashboardSort', ['recent', 'name'], 'recent')
  );
  const [viewMode, setViewMode] = useState<DashboardView>(() =>
    readLayoutPreference('obsidian.layout.dashboardView', ['grid', 'list'], 'grid')
  );

  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastAutoJoinedTokenRef = useRef<string | null>(null);
  const pasteReadIdRef = useRef(0);

  const updateSortBy = (next: DashboardSort) => {
    setSortBy(next);
    try {
      localStorage.setItem('obsidian.layout.dashboardSort', next);
    } catch {}
  };

  const updateViewMode = (next: DashboardView) => {
    setViewMode(next);
    try {
      localStorage.setItem('obsidian.layout.dashboardView', next);
    } catch {}
  };

  const loadProjects = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getProjects();
      setProjects(data);
    } catch (err: unknown) {
      notify.error('Failed to load projects', getErrorMessage(err, 'Unable to load projects'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  useEffect(() => {
    if (!showJoinModal) {
      pasteReadIdRef.current += 1;
    }
  }, [showJoinModal]);

  useEffect(() => {
    return () => {
      pasteReadIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || showCreateModal || showJoinModal || projectToDelete) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (searchInputRef.current) {
        e.preventDefault();
        searchInputRef.current.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCreateModal, showJoinModal, projectToDelete]);

  const executeJoin = useCallback(
    async (rawToken: string) => {
      const token = extractInviteToken(rawToken);
      if (!token) return;

      setJoining(true);
      setJoinError(null);
      try {
        const res = await api.acceptInvitation(token);
        notify.success('Joined Workspace', res.message);
        sound.checkpointSaved();
        setShowJoinModal(false);
        setInviteToken('');
        window.history.replaceState({}, '', '/dashboard');
        if (typeof window !== 'undefined') {
          try {
            sessionStorage.removeItem('pending_invite');
          } catch {
            // Ignore sessionStorage errors
          }
        }
        onClearInviteToken?.();
        loadProjects();
        onOpenProject(res.projectId);
      } catch (err: unknown) {
        const message = getErrorMessage(err, 'Failed to join workspace');
        setJoinError(message);
        notify.error('Failed to join workspace', message);
      } finally {
        setJoining(false);
      }
    },
    [loadProjects, onClearInviteToken, onOpenProject]
  );

  useEffect(() => {
    if (!initialInviteToken) {
      lastAutoJoinedTokenRef.current = null;
      return;
    }
    if (lastAutoJoinedTokenRef.current === initialInviteToken) {
      return;
    }
    lastAutoJoinedTokenRef.current = initialInviteToken;
    pasteReadIdRef.current += 1;
    setInviteToken(initialInviteToken);
    setShowJoinModal(true);
    executeJoin(initialInviteToken);
  }, [initialInviteToken, executeJoin]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = !q
      ? [...projects]
      : projects.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.description || '').toLowerCase().includes(q)
        );
    list.sort((a, b) => {
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [projects, searchQuery, sortBy]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;

    setCreating(true);
    try {
      const created = await api.createProject(
        newProjectName.trim(),
        newProjectDesc.trim(),
        selectedTemplate
      );
      notify.success('Project created', `"${created.name}" is ready for collaboration`);
      sound.checkpointSaved();
      setShowCreateModal(false);
      setNewProjectName('');
      setNewProjectDesc('');
      loadProjects();
      onOpenProject(created._id);
    } catch (err: unknown) {
      notify.error('Failed to create project', getErrorMessage(err, 'Unable to create project'));
    } finally {
      setCreating(false);
    }
  };

  const handleJoinProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken.trim()) return;
    await executeJoin(inviteToken);
  };

  const handleConfirmDeleteProject = async () => {
    if (!projectToDelete) return;
    try {
      await api.deleteProject(projectToDelete.id);
      notify.info(`Project "${projectToDelete.name}" deleted`);
      loadProjects();
    } catch (err: unknown) {
      notify.error('Failed to delete project', getErrorMessage(err, 'Unable to delete project'));
    } finally {
      setProjectToDelete(null);
    }
  };

  const closeJoinModal = () => {
    pasteReadIdRef.current += 1;
    setShowJoinModal(false);
    setJoinError(null);
  };

  const handlePasteInvite = async () => {
    const readId = ++pasteReadIdRef.current;
    try {
      if (!navigator.clipboard?.readText) {
        if (pasteReadIdRef.current !== readId) return;
        notify.info('Clipboard unavailable', 'Paste the invitation token manually.');
        return;
      }
      const clip = await navigator.clipboard.readText();
      if (pasteReadIdRef.current !== readId) return;
      if (clip && clip.trim()) {
        setInviteToken(clip.trim());
        setJoinError(null);
      } else {
        notify.info('Clipboard is empty');
      }
    } catch {
      if (pasteReadIdRef.current !== readId) return;
      notify.info('Clipboard access blocked', 'Press Ctrl+V to paste the invite link.');
    }
  };

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-parchment bg-grid-surface text-ink flex flex-col select-none transition-colors duration-150">
      <nav className="h-14 apple-glass-header sticky top-0 z-20 border-b border-(--border-subtle) px-4 sm:px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
            <BrandMark className="w-5 h-5 text-ink" />
          </div>
          <span className="font-brand text-[18px] font-semibold tracking-tight text-ink truncate">
            Obsidian Code
          </span>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div
            className="flex items-center gap-2 pr-3 border-r border-white/10"
            title={user.email}
          >
            <img
              src={
                user.avatar ||
                `https://api.dicebear.com/7.x/identicon/svg?seed=${encodeURIComponent(user.name)}`
              }
              alt={user.name}
              className="w-6.5 h-6.5 rounded-full border border-white/15 bg-linen object-cover"
            />
            <span className="font-sans text-[12.5px] font-medium text-driftwood hidden sm:inline">
              {user.name}
            </span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
            className="btn-ghost text-xs px-2 py-1.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber cursor-pointer text-ash hover:text-ink"
          >
            <LogOut size={15} />
            <span className="hidden sm:inline text-[12px]">Sign out</span>
          </button>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-5 sm:px-8 py-8 flex flex-col">
        <div className="flex items-start justify-between mb-6 pb-5 border-b border-(--border-subtle) gap-4 flex-wrap">
          <div>
            <div className="text-eyebrow mb-1.5 flex items-center gap-2">
              <span>Workspaces</span>
              {!loading && projects.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-white/[0.05] border border-white/[0.08] text-[10px] font-mono tabular-nums text-driftwood">
                  {projects.length}
                </span>
              )}
            </div>
            <h1 className="headline-md text-ink">Your Projects</h1>
            <p className="text-sm text-driftwood mt-1">
              Open a workspace or create a new project.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowJoinModal(true)}
              className="btn-secondary text-xs"
            >
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Join with invite →</span>
            </button>

            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="btn-primary text-xs"
            >
              <Plus size={14} />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {loading ? (
          <SkeletonGrid count={6} />
        ) : projects.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 glass-panel text-center relative overflow-hidden">
            <div
              className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber/40 to-transparent"
              aria-hidden="true"
            />
            <div className="w-12 h-12 rounded-2xl bg-amber/10 border border-amber/25 inset-glow flex items-center justify-center text-amber mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="headline-sm text-ink mb-1.5">No Projects Found</h2>
            <p className="text-[13.5px] text-driftwood max-w-sm leading-relaxed mb-6">
              Create a project or join one with an invite link.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowJoinModal(true)}
                className="btn-secondary text-[13px]"
              >
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Join with invite</span>
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="btn-primary text-[13px]"
              >
                <Plus size={14} />
                <span>Create Your First Project</span>
              </button>
            </div>
          </div>
        ) : (
          <>
            {projects.length > 0 && (
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                {projects.length > 1 && (
                  <div className="flex items-center gap-2.5 flex-1 min-w-[220px]">
                    <div className="relative w-full max-w-xs">
                      <Search className="w-3.5 h-3.5 text-ash absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter projects..."
                        aria-label="Filter projects"
                        className="input-atelier w-full h-9 pl-9 pr-10 text-[13px] font-sans"
                      />
                      {searchQuery ? (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="Clear project filter"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ash hover:text-ink cursor-pointer p-0.5 rounded"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <kbd
                          aria-hidden="true"
                          className="kbd-cap absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none hidden sm:inline-flex"
                        >
                          /
                        </kbd>
                      )}
                    </div>
                    <span className="text-[12px] font-medium font-sans tabular-nums text-ash shrink-0">
                      {filteredProjects.length} of {projects.length}
                    </span>
                  </div>
                )}

                <div className="flex items-center gap-2 shrink-0 ml-auto">
                  {projects.length > 1 && (
                    <div
                      role="group"
                      aria-label="Sort projects"
                      className="flex items-center apple-segmented p-0.5 rounded-[8px] h-8"
                    >
                      <button
                        type="button"
                        onClick={() => updateSortBy('recent')}
                        aria-pressed={sortBy === 'recent'}
                        title="Sort by recently updated"
                        className={`px-2.5 h-full rounded-[6px] text-[11.5px] font-medium flex items-center gap-1 transition cursor-pointer ${
                          sortBy === 'recent' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                        }`}
                      >
                        <Clock className="w-3 h-3" />
                        <span>Recent</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSortBy('name')}
                        aria-pressed={sortBy === 'name'}
                        title="Sort alphabetically"
                        className={`px-2.5 h-full rounded-[6px] text-[11.5px] font-medium flex items-center gap-1 transition cursor-pointer ${
                          sortBy === 'name' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                        }`}
                      >
                        <ArrowDownAZ className="w-3 h-3" />
                        <span>Name</span>
                      </button>
                    </div>
                  )}

                  <div
                    role="group"
                    aria-label="Project layout view"
                    className="flex items-center apple-segmented p-0.5 rounded-[8px] h-8"
                  >
                    <button
                      type="button"
                      onClick={() => updateViewMode('grid')}
                      aria-label="Grid view"
                      aria-pressed={viewMode === 'grid'}
                      title="Grid view"
                      className={`w-7 h-full rounded-[6px] flex items-center justify-center transition cursor-pointer ${
                        viewMode === 'grid' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => updateViewMode('list')}
                      aria-label="List view"
                      aria-pressed={viewMode === 'list'}
                      title="List view"
                      className={`w-7 h-full rounded-[6px] flex items-center justify-center transition cursor-pointer ${
                        viewMode === 'list' ? 'apple-segment-active text-ink' : 'text-ash hover:text-ink'
                      }`}
                    >
                      <ListIcon className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {filteredProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 bg-bone border border-(--border-subtle) rounded-2xl text-center">
                <p className="text-[13.5px] text-driftwood mb-3.5">
                  No projects match &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="btn-secondary text-[13px]"
                >
                  Clear Filter
                </button>
              </div>
            ) : viewMode === 'list' ? (
              <div className="flex flex-col gap-2">
                {filteredProjects.map((project) => {
                  const isOwned = project.ownerId === user._id;
                  return (
                    <div
                      key={project._id}
                      className="relative bg-bone rounded-xl border border-(--border-subtle) inset-glow hover:border-amber/40 hover:bg-linen/50 transition-all duration-150 group flex items-center"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenProject(project._id)}
                        aria-label={`Open project ${project.name}`}
                        className="flex-1 min-w-0 px-4 py-3 text-left flex items-center justify-between gap-4 cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-white/[0.045] border border-white/[0.08] flex items-center justify-center text-ash group-hover:text-amber transition shrink-0">
                            <FolderOpen size={15} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 min-w-0">
                              <h3 className="text-[14px] font-semibold tracking-[-0.015em] text-ink truncate">
                                {project.name}
                              </h3>
                              <span
                                className={`text-[10px] font-sans font-medium uppercase tracking-[0.04em] px-2 py-0.5 rounded-full shrink-0 ${
                                  isOwned ? 'badge-role-owner' : 'tag-badge'
                                }`}
                              >
                                {isOwned ? 'Owner' : 'Shared'}
                              </span>
                            </div>
                            <p className="text-[12px] text-ash truncate mt-0.5">
                              {project.description || 'No description'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0 pr-8">
                          <span className="font-sans text-[11.5px] tabular-nums text-ash hidden sm:flex items-center gap-1">
                            <Clock className="w-3 h-3 text-ash/80" />
                            {formatUpdatedRelative(project.updatedAt)}
                          </span>
                          <span className="text-ink group-hover:text-amber transition flex items-center gap-1 font-medium text-[12px]">
                            Open <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>

                      {isOwned && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProjectToDelete({ id: project._id, name: project.name });
                          }}
                          title={`Delete ${project.name}`}
                          aria-label={`Delete project ${project.name}`}
                          className="absolute right-3 p-1.5 rounded-lg text-ash hover:text-crimson hover:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson transition cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProjects.map((project) => {
                  const isOwned = project.ownerId === user._id;
                  return (
                    <div
                      key={project._id}
                      className="relative bg-bone rounded-xl border border-(--border-subtle) inset-glow hover:border-amber/40 hover:bg-linen/50 hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,0.55)] transition-all duration-150 group overflow-hidden"
                    >
                      <div
                        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-hidden="true"
                      />
                      <button
                        type="button"
                        onClick={() => onOpenProject(project._id)}
                        aria-label={`Open project ${project.name}`}
                        className="w-full h-full p-5 text-left flex flex-col justify-between cursor-pointer rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-amber"
                      >
                        <div>
                          <div className="flex items-start justify-between mb-3.5 pr-8">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-[9px] bg-white/[0.045] border border-white/[0.08] inset-glow flex items-center justify-center text-ash group-hover:text-amber transition shrink-0">
                                <FolderOpen size={15} />
                              </div>
                              <div className="min-w-0">
                                <h3 className="text-[14.5px] font-semibold tracking-[-0.015em] text-ink truncate transition">
                                  {project.name}
                                </h3>
                                <span
                                  className="font-sans text-[11.5px] tabular-nums text-ash flex items-center gap-1 mt-0.5"
                                  title={new Date(project.updatedAt).toLocaleString()}
                                >
                                  <Clock className="w-3 h-3 text-ash/80" />
                                  {formatUpdatedRelative(project.updatedAt)}
                                </span>
                              </div>
                            </div>
                          </div>

                          <p
                            className={`text-[13px] leading-relaxed line-clamp-2 mb-4 min-h-[2.4rem] ${
                              project.description ? 'text-driftwood' : 'text-mist'
                            }`}
                          >
                            {project.description || 'No project description.'}
                          </p>
                        </div>

                        <div className="flex items-center justify-between pt-3.5 border-t border-(--border-subtle) text-[11.5px] font-sans text-ash w-full">
                          <span
                            className={`inline-flex items-center gap-1 text-[10.5px] font-medium uppercase tracking-[0.04em] px-2 py-0.5 rounded-full ${
                              isOwned ? 'badge-role-owner' : 'tag-badge'
                            }`}
                          >
                            <Users size={11} />
                            {isOwned ? 'Owner' : 'Shared'}
                          </span>
                          <span className="text-ink group-hover:text-amber transition flex items-center gap-1 font-medium text-[12px]">
                            Open <ArrowRight className="w-3 h-3" />
                          </span>
                        </div>
                      </button>

                      {isOwned && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setProjectToDelete({ id: project._id, name: project.name });
                          }}
                          title={`Delete ${project.name}`}
                          aria-label={`Delete project ${project.name}`}
                          className="absolute top-4 right-4 opacity-70 sm:opacity-0 sm:group-hover:opacity-100 group-focus-within:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 p-1.5 rounded-lg text-ash hover:text-crimson hover:bg-white/[0.06] focus:outline-none focus-visible:ring-2 focus-visible:ring-crimson transition cursor-pointer"
                        >
                          <Trash size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </main>

      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        maxWidth="max-w-lg"
        title="Create Collaborative Project"
      >
        <div className="p-6">
          <p className="text-[13px] text-driftwood mb-5 leading-relaxed">
            Pick a starter template for your project.
          </p>

          <form onSubmit={handleCreateProject} className="space-y-4">
            <div>
              <label
                htmlFor="project-name-input"
                className="text-[12px] font-medium text-driftwood block mb-1.5"
              >
                Project Name
              </label>
              <input
                id="project-name-input"
                type="text"
                required
                placeholder="e.g. api-starter"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                className="input-atelier w-full"
              />
            </div>

            <div>
              <label
                htmlFor="project-desc-input"
                className="text-[12px] font-medium text-driftwood block mb-1.5"
              >
                Description (Optional)
              </label>
              <input
                id="project-desc-input"
                type="text"
                placeholder="Optional description..."
                value={newProjectDesc}
                onChange={(e) => setNewProjectDesc(e.target.value)}
                className="input-atelier w-full"
              />
            </div>

            <div>
              <span className="text-[12px] font-medium text-driftwood block mb-2">
                Starter Template
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {TEMPLATE_OPTIONS.map((tpl) => {
                  const isSelected = selectedTemplate === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedTemplate(tpl.id)}
                      className={`relative p-3 rounded-[10px] border cursor-pointer transition text-left inset-glow focus:outline-none focus-visible:ring-2 focus-visible:ring-amber ${
                        isSelected
                          ? 'border-amber/80 bg-linen text-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                          : 'border-white/[0.08] bg-white/[0.025] text-driftwood hover:bg-white/[0.05]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-2 right-2 w-4 h-4 rounded-full bg-amber/20 text-amber flex items-center justify-center">
                          <Check className="w-2.5 h-2.5" />
                        </span>
                      )}
                      {tpl.renderIcon(isSelected)}
                      <p className="text-[12.5px] font-medium text-ink">{tpl.label}</p>
                      <p className="font-sans text-[11px] text-ash mt-0.5">{tpl.sub}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-(--border-subtle)">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="btn-ghost px-3 py-1.5 text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={creating || !newProjectName.trim()}
                className="btn-primary text-[13px]"
              >
                {creating ? 'Creating...' : 'Create Project'}
              </button>
            </div>
          </form>
        </div>
      </Modal>

      <Modal
        isOpen={showJoinModal}
        onClose={closeJoinModal}
        maxWidth="max-w-md"
        title="Join Workspace"
      >
        <div className="p-6">
          <p className="text-[13px] text-driftwood mb-5 leading-relaxed">
            Paste an invite token or link to join a project.
          </p>

          {joinError ? (
            <div role="alert" className="mb-4 text-[12.5px] text-crimson bg-crimson/10 border border-crimson/20 rounded-lg px-3 py-2 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-crimson" />
              <span>{joinError}</span>
            </div>
          ) : null}

          <form onSubmit={handleJoinProject} className="space-y-4">
            <div>
              <label
                htmlFor="join-token-input"
                className="text-[12px] font-medium text-driftwood block mb-1.5"
              >
                Invitation Link or Token
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="join-token-input"
                  type="text"
                  required
                  placeholder="Paste token or link (e.g. 5a9b...)"
                  value={inviteToken}
                  onChange={(e) => {
                    pasteReadIdRef.current += 1;
                    setInviteToken(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  className="input-atelier flex-1 min-w-0 font-mono text-[12.5px]"
                />
                <button
                  type="button"
                  onClick={handlePasteInvite}
                  title="Paste from clipboard"
                  aria-label="Paste invite from clipboard"
                  className="btn-secondary min-h-0 h-9 px-2.5 text-[12px] shrink-0"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Paste</span>
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3.5 border-t border-(--border-subtle)">
              <button
                type="button"
                onClick={closeJoinModal}
                className="btn-ghost px-3 py-1.5 text-[13px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={joining || !inviteToken.trim()}
                className="btn-primary text-[13px] disabled:opacity-50"
              >
                {joining ? 'Joining...' : 'Join Workspace'}
              </button>
            </div>
          </form>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={!!projectToDelete}
        title={`Delete "${projectToDelete?.name}"?`}
        message="Are you sure you want to delete this workspace? This action cannot be undone."
        confirmText="Delete Workspace"
        isDestructive
        onConfirm={handleConfirmDeleteProject}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
}
