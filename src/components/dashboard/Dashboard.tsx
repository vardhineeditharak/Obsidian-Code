import React from 'react';
import {
  AlertCircle,
  ArrowDownAZ,
  Binary,
  Check,
  ClipboardPaste,
  Clock,
  FileCode2,
  FolderKanban,
  Globe,
  LayoutGrid,
  Link as LinkIcon,
  List as ListIcon,
  Search,
  Terminal,
  X,
} from 'lucide-react';
import { LogOut, Plus } from '../ui/AnimatedIcon';
import { ConfirmDialog, Modal } from '../ui/Dialog';
import { SkeletonGrid } from '../ui/Skeleton';
import { BrandMark, BrandWordmark } from '../ui/BrandMark';
import { ProjectCard } from './ProjectCard';
import { useDashboardProjects, type ProjectTemplate } from '../../hooks/useDashboardProjects';
import type { User } from '../../lib/types';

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
      <FileCode2 className={`w-4 h-4 mb-1.5 transition-colors ${isSelected ? 'text-amber' : 'text-ash'}`} />
    ),
  },
];

export interface DashboardProps {
  user: User;
  onOpenProject: (projectId: string) => void;
  onLogout: () => void;
  initialInviteToken?: string | null;
  onClearInviteToken?: () => void;
}

/**
 * Projects Dashboard shell; delegates project loading, filtering, sorting, and invites to `useDashboardProjects`.
 */
export function Dashboard({
  user,
  onOpenProject,
  onLogout,
  initialInviteToken,
  onClearInviteToken,
}: DashboardProps) {
  const {
    projects,
    filteredProjects,
    loading,
    searchQuery,
    setSearchQuery,
    searchInputRef,
    sortBy,
    updateSortBy,
    viewMode,
    updateViewMode,
    showCreateModal,
    setShowCreateModal,
    newProjectName,
    setNewProjectName,
    newProjectDesc,
    setNewProjectDesc,
    selectedTemplate,
    setSelectedTemplate,
    creating,
    createProject,
    showJoinModal,
    setShowJoinModal,
    closeJoinModal,
    inviteToken,
    setInviteToken,
    joining,
    joinError,
    setJoinError,
    joinProject,
    pasteInviteFromClipboard,
    projectToDelete,
    setProjectToDelete,
    confirmDeleteProject,
  } = useDashboardProjects({
    onOpenProject,
    initialInviteToken,
    onClearInviteToken,
  });

  return (
    <div className="h-full min-h-0 overflow-y-auto bg-parchment bg-grid-surface text-ink flex flex-col select-none transition-colors duration-150">
      <nav className="h-14 apple-glass-header sticky top-0 z-20 border-b border-(--border-subtle) px-4 sm:px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <BrandMark className="w-10 h-10 text-ink shrink-0" />
          <BrandWordmark className="text-[24px] leading-none text-ink truncate" />
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2 pr-3 border-r border-white/10" title={user.email}>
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
            <p className="text-sm text-driftwood mt-1">Open a workspace or create a new project</p>
          </div>

          <div className="flex items-center gap-2.5">
            <button type="button" onClick={() => setShowJoinModal(true)} className="btn-secondary text-xs">
              <LinkIcon className="w-3.5 h-3.5" />
              <span>Join with invite →</span>
            </button>

            <button type="button" onClick={() => setShowCreateModal(true)} className="btn-primary text-xs">
              <Plus size={14} />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {loading ? (
          <SkeletonGrid count={6} />
        ) : projects.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center p-12 glass-panel text-center relative overflow-hidden">
            <div className="w-12 h-12 rounded-xl bg-white/[0.04] border border-white/[0.08] flex items-center justify-center text-ash mb-4">
              <FolderKanban className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <h2 className="headline-sm text-ink mb-1.5">No Projects Found</h2>
            <p className="text-[13px] text-driftwood max-w-sm leading-relaxed mb-6">
              Create a project or join one with an invite link
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button type="button" onClick={() => setShowJoinModal(true)} className="btn-secondary text-[13px]">
                <LinkIcon className="w-3.5 h-3.5" />
                <span>Join with invite</span>
              </button>
              <button type="button" onClick={() => setShowCreateModal(true)} className="btn-primary text-[13px]">
                <Plus size={14} />
                <span>Create Your First Project</span>
              </button>
            </div>
          </div>
        ) : (
          <>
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

            {filteredProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-10 bg-bone border border-(--border-subtle) rounded-2xl text-center">
                <p className="text-[13.5px] text-driftwood mb-3.5">
                  No projects match &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
                <button type="button" onClick={() => setSearchQuery('')} className="btn-secondary text-[13px]">
                  Clear Filter
                </button>
              </div>
            ) : (
              <div
                className={
                  viewMode === 'list'
                    ? 'flex flex-col gap-2'
                    : 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4'
                }
              >
                {filteredProjects.map((project) => (
                  <ProjectCard
                    key={project._id}
                    project={project}
                    isOwned={project.ownerId === user._id}
                    variant={viewMode}
                    onOpen={onOpenProject}
                    onRequestDelete={setProjectToDelete}
                  />
                ))}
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

          <form onSubmit={createProject} className="space-y-4">
            <div>
              <label htmlFor="project-name-input" className="text-[12px] font-medium text-driftwood block mb-1.5">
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
              <label htmlFor="project-desc-input" className="text-[12px] font-medium text-driftwood block mb-1.5">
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
              <span className="text-[12px] font-medium text-driftwood block mb-2">Starter Template</span>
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

      <Modal isOpen={showJoinModal} onClose={closeJoinModal} maxWidth="max-w-md" title="Join Workspace">
        <div className="p-6">
          <p className="text-[13px] text-driftwood mb-5 leading-relaxed">
            Paste an invite token or link to join a project.
          </p>

          {joinError ? (
            <div
              role="alert"
              className="mb-4 text-[12.5px] text-crimson bg-crimson/10 border border-crimson/20 rounded-lg px-3 py-2 flex items-center gap-2"
            >
              <AlertCircle className="w-4 h-4 shrink-0 text-crimson" />
              <span>{joinError}</span>
            </div>
          ) : null}

          <form onSubmit={joinProject} className="space-y-4">
            <div>
              <label htmlFor="join-token-input" className="text-[12px] font-medium text-driftwood block mb-1.5">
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
                    setInviteToken(e.target.value);
                    if (joinError) setJoinError(null);
                  }}
                  className="input-atelier flex-1 min-w-0 font-mono text-[12.5px]"
                />
                <button
                  type="button"
                  onClick={pasteInviteFromClipboard}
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
              <button type="button" onClick={closeJoinModal} className="btn-ghost px-3 py-1.5 text-[13px]">
                Cancel
              </button>
              <button type="submit" disabled={joining || !inviteToken.trim()} className="btn-primary text-[13px] disabled:opacity-50">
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
        onConfirm={confirmDeleteProject}
        onCancel={() => setProjectToDelete(null)}
      />
    </div>
  );
}
