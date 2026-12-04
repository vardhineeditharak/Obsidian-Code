import type {
  BottomTab,
  CollaboratorPresence,
  DiagnosticsItem,
  ExecutionResult,
  Project,
  ProjectFile,
  ProjectRole,
  SaveState,
  TransportMode,
  VersionCheckpoint,
} from '../lib/types';

export interface WorkspaceState {
  project: Project | null;
  userRole: ProjectRole;
  files: ProjectFile[];
  openFileIds: string[];
  activeFileId: string | null;
  secondaryFileId: string | null;
  isSplit: boolean;
  splitDirection: 'vertical' | 'horizontal';
  bottomTab: BottomTab;
  isBottomOpen: boolean;
  isSidebarVisible: boolean;
  isOnline: boolean;
  saveState: SaveState;
  lastSavedAt: number | null;
  transportMode: TransportMode;
  isRunningCode: boolean;
  executionResult: ExecutionResult | null;
  diagnostics: DiagnosticsItem[];
  collaborators: CollaboratorPresence[];
  followingUserId: string | null;
  versions: VersionCheckpoint[];
}

export type WorkspaceAction =
  | { type: 'SET_PROJECT'; project: Project; userRole: ProjectRole }
  | { type: 'SET_FILES'; files: ProjectFile[] }
  | { type: 'SET_ACTIVE_FILE'; fileId: string | null }
  | { type: 'SET_SECONDARY_FILE'; fileId: string | null }
  | { type: 'SET_OPEN_TABS'; openFileIds: string[] }
  | { type: 'TOGGLE_SPLIT'; direction?: 'vertical' | 'horizontal' }
  | { type: 'SET_BOTTOM_PANEL'; isOpen: boolean; tab?: BottomTab }
  | { type: 'TOGGLE_SIDEBAR'; visible?: boolean }
  | { type: 'SET_ONLINE'; isOnline: boolean }
  | { type: 'SET_SAVE_STATE'; saveState: SaveState; lastSavedAt?: number | null }
  | { type: 'SET_TRANSPORT'; mode: TransportMode }
  | { type: 'SET_RUNNING_CODE'; isRunning: boolean }
  | { type: 'SET_EXECUTION_RESULT'; result: ExecutionResult | null }
  | { type: 'SET_DIAGNOSTICS'; diagnostics: DiagnosticsItem[] }
  | { type: 'SET_COLLABORATORS'; collaborators: CollaboratorPresence[] }
  | { type: 'SET_FOLLOWING_USER'; userId: string | null }
  | { type: 'SET_VERSIONS'; versions: VersionCheckpoint[] };

export const initialWorkspaceState: WorkspaceState = {
  project: null,
  userRole: 'viewer',
  files: [],
  openFileIds: [],
  activeFileId: null,
  secondaryFileId: null,
  isSplit: false,
  splitDirection: 'vertical',
  bottomTab: 'OUTPUT',
  isBottomOpen: false,
  isSidebarVisible: true,
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  saveState: 'idle',
  lastSavedAt: null,
  transportMode: 'Hybrid',
  isRunningCode: false,
  executionResult: null,
  diagnostics: [],
  collaborators: [],
  followingUserId: null,
  versions: [],
};

/**
 * Pure reducer managing workspace editor, sync, execution, and collaboration state transitions.
 */
export function workspaceReducer(state: WorkspaceState, action: WorkspaceAction): WorkspaceState {
  switch (action.type) {
    case 'SET_PROJECT':
      return { ...state, project: action.project, userRole: action.userRole };
    case 'SET_FILES':
      return { ...state, files: action.files };
    case 'SET_ACTIVE_FILE':
      return { ...state, activeFileId: action.fileId };
    case 'SET_SECONDARY_FILE':
      return { ...state, secondaryFileId: action.fileId };
    case 'SET_OPEN_TABS':
      return { ...state, openFileIds: action.openFileIds };
    case 'TOGGLE_SPLIT':
      return {
        ...state,
        isSplit: action.direction ? true : !state.isSplit,
        splitDirection: action.direction ?? state.splitDirection,
      };
    case 'SET_BOTTOM_PANEL':
      return {
        ...state,
        isBottomOpen: action.isOpen,
        bottomTab: action.tab ?? state.bottomTab,
      };
    case 'TOGGLE_SIDEBAR':
      return {
        ...state,
        isSidebarVisible: action.visible ?? !state.isSidebarVisible,
      };
    case 'SET_ONLINE':
      return { ...state, isOnline: action.isOnline };
    case 'SET_SAVE_STATE':
      return {
        ...state,
        saveState: action.saveState,
        lastSavedAt: action.lastSavedAt !== undefined ? action.lastSavedAt : state.lastSavedAt,
      };
    case 'SET_TRANSPORT':
      return { ...state, transportMode: action.mode };
    case 'SET_RUNNING_CODE':
      return { ...state, isRunningCode: action.isRunning };
    case 'SET_EXECUTION_RESULT':
      return { ...state, executionResult: action.result };
    case 'SET_DIAGNOSTICS':
      return { ...state, diagnostics: action.diagnostics };
    case 'SET_COLLABORATORS':
      return { ...state, collaborators: action.collaborators };
    case 'SET_FOLLOWING_USER':
      return { ...state, followingUserId: action.userId };
    case 'SET_VERSIONS':
      return { ...state, versions: action.versions };
    default:
      return state;
  }
}
