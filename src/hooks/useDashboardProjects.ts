import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { sound } from '../lib/audio/soundEngine';
import { notify } from '../lib/notifications';
import type { Project } from '../lib/types';
import { getErrorMessage } from '../utils/errors';
import { extractInviteToken } from '../utils/formatters';
import { readAllowedPreference, removeSessionStorage, writeStorage } from '../utils/storage';

export type DashboardSort = 'recent' | 'name';
export type DashboardView = 'grid' | 'list';
export type ProjectTemplate = 'blank' | 'web' | 'node' | 'algorithms';

export interface UseDashboardProjectsOptions {
  onOpenProject: (projectId: string) => void;
  initialInviteToken?: string | null;
  onClearInviteToken?: () => void;
}

/**
 * Encapsulates dashboard project loading, filtering, sorting, view preferences,
 * CRUD mutations, and invitation link acceptance outside UI components.
 */
export function useDashboardProjects({
  onOpenProject,
  initialInviteToken,
  onClearInviteToken,
}: UseDashboardProjectsOptions) {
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
  const [projectToDelete, setProjectToDelete] = useState<{ id: string; name: string } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<DashboardSort>(() =>
    readAllowedPreference('obsidian.layout.dashboardSort', ['recent', 'name'], 'recent')
  );
  const [viewMode, setViewMode] = useState<DashboardView>(() =>
    readAllowedPreference('obsidian.layout.dashboardView', ['grid', 'list'], 'grid')
  );

  const searchInputRef = useRef<HTMLInputElement>(null);
  const lastAutoJoinedTokenRef = useRef<string | null>(null);
  const pasteReadIdRef = useRef(0);

  const updateSortBy = useCallback((next: DashboardSort) => {
    setSortBy(next);
    writeStorage('obsidian.layout.dashboardSort', next);
  }, []);

  const updateViewMode = useCallback((next: DashboardView) => {
    setViewMode(next);
    writeStorage('obsidian.layout.dashboardView', next);
  }, []);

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
    void loadProjects();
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
        removeSessionStorage('pending_invite');
        onClearInviteToken?.();
        void loadProjects();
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
    void executeJoin(initialInviteToken);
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

  const createProject = async (e: React.FormEvent) => {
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
      void loadProjects();
      onOpenProject(created._id);
    } catch (err: unknown) {
      notify.error('Failed to create project', getErrorMessage(err, 'Unable to create project'));
    } finally {
      setCreating(false);
    }
  };

  const joinProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteToken.trim()) return;
    await executeJoin(inviteToken);
  };

  const confirmDeleteProject = async () => {
    if (!projectToDelete) return;
    try {
      await api.deleteProject(projectToDelete.id);
      notify.info(`Project "${projectToDelete.name}" deleted`);
      void loadProjects();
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

  const pasteInviteFromClipboard = async () => {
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

  return {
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
  };
}
