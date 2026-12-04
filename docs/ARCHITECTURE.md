# Obsidian Code Architecture

## Directory Layout

```text
main/
├── src/
│   ├── api/                 # Modular REST API layer (httpClient + domain modules + facade)
│   ├── config/              # Client environment configuration (env.ts)
│   ├── hooks/               # Custom React hooks separating business logic from UI
│   ├── state/               # Pure state reducers (workspaceReducer.ts)
│   ├── utils/               # Pure utilities (errors, storage, formatters)
│   ├── components/
│   │   ├── auth/            # Authentication UI & modular OAuth buttons
│   │   ├── dashboard/       # Project dashboard & modular ProjectCard
│   │   ├── hero/            # Hero page, live Yjs convergence & capability showcase
│   │   ├── ui/              # Shared accessible primitives (Dialog, BrandMark, ErrorBoundary)
│   │   └── workspace/       # IDE shell (Header, Sidebar, EditorWorkspace, BottomPanel, StatusBar)
│   └── lib/                 # CRDT DocManager, Monaco setup/completions, diagnostics, ZIP export
└── server/
    ├── config.ts            # Zod-validated server environment configuration
    ├── middleware/          # Auth, RBAC, and centralized Express error handler
    ├── utils/               # Typed HttpError hierarchy
    ├── routes/              # REST endpoints (auth, projects, files, versions, invitations, execute)
    ├── execution/           # Runtime probing & ephemeral sandbox process runner
    └── websocket/           # Authenticated Yjs WebSocket relay & project event bus
```

## Key Architectural Conventions

1. **Environment Separation**: Client env reads are isolated in `src/config/env.ts` (`clientEnv`), and server env reads are validated with Zod in `server/config.ts` (`config`).
2. **Scalable API Layer**: `src/api/httpClient.ts` normalizes network and HTTP errors into `ApiError`, while domain modules (`authApi`, `projectsApi`, `filesApi`, `versionsApi`, `invitationsApi`, `executionApi`) expose typed endpoints and are combined in `src/api/index.ts`.
3. **Business Logic & State Management**: `src/hooks/useDashboardProjects.ts` and `src/state/workspaceReducer.ts` separate project/workspace state transitions and side effects from presentational components.
4. **Error Handling**: Server errors flow through typed `HttpError` classes and `globalErrorHandler` (`server/middleware/errorHandler.ts`); client errors use `ApiError`, `getErrorMessage()`, and `extractClerkErrorMessage()` (`src/utils/errors.ts`).
