<div align="center">

<img src="public/logo.svg" alt="Obsidian Code" width="72" height="72" />

# Obsidian Code

**Browser-based real-time collaborative code editor built with Yjs CRDTs, Monaco Editor, React 19, and Express 5.**

</div>

---

## Features

- **Real-Time CRDT Collaboration (`yjs`)**: Conflict-free multi-user editing synced across **Hybrid** (WebSocket + IndexedDB), **WebSocket Only**, and **WebRTC Only** (`y-webrtc`) transports, paired with offline local caching (`y-indexeddb`), live remote cursors, and collaborator follow mode.
- **Monaco Editor Workspace**: Tabbed multi-file editing with extension color dots, split-pane layout with resizable dividers, persistent **Word Wrap** and **Minimap** toggles, file breadcrumb copy-path, project-wide **Search & Replace** (`Ctrl+Shift+F`), and **Quick Open** (`Ctrl+P`).
- **Version Checkpoints & Diffs**: Create named workspace checkpoints (`Ctrl+S`), inspect changes in a **Side-by-Side / Inline** Monaco Diff view, restore any prior checkpoint, or download the workspace as a `.zip` archive (`jszip`).
- **Multi-Language Sandbox & Live Preview**:
  - Execute code in isolated ephemeral directories across **JavaScript**, **TypeScript**, **Python**, **C**, **C++**, **Java**, **Go**, **Ruby**, **PHP**, and **Bash** (availability auto-probed from installed host toolchains).
  - Inspect live output, run built-in **Terminal** commands (`help`, `runtimes`, `run`), filter client **Problems** diagnostics (`all`, `error`, `warning`), and test HTML/CSS inside a sandboxed **Preview** frame with **Desktop / Mobile (`390px`)** viewports.
- **Workspaces, Templates & RBAC**: Starter templates (`blank`, `web`, `node`, `algorithms`), project sorting/filtering (`/` shortcut) and Grid/List views on the Dashboard, single-use expiring invite links, and enforced **`owner` / `editor` / `viewer`** permissions across REST APIs and Yjs WebSocket rooms.
- **Flexible Authentication**: Clerk authentication (`@clerk/react` + server-side `/api/auth/clerk-sync`), local email/password registration & HS256 JWT sessions, and optional GitHub OAuth (`/api/auth/github`).

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Client** | React 19, TypeScript, Vite 8, Tailwind CSS v4, Monaco Editor (`@monaco-editor/react`), Lucide React, Sonner, JSZip |
| **Collaboration** | Yjs (`yjs`), `y-monaco`, `y-websocket`, `y-webrtc`, `y-indexeddb` |
| **Backend** | Node.js (>= 18), Express 5, `ws`, Mongoose (MongoDB + dev/test in-memory fallback), Zod 4 |
| **Auth & Security** | Clerk, `jsonwebtoken`, `bcryptjs`, `cookie-parser`, CORS origin allowlist |
| **Testing** | Vitest 5, `@testing-library/react`, `jsdom` |

---

## Quickstart

### Prerequisites

- **Node.js `>= 18.0.0`** and **npm `>= 9.0.0`**
- **MongoDB** (optional for local development — when unavailable outside `production`, the server falls back to an in-memory store; MongoDB is required when `NODE_ENV=production`)
- Optional host compilers/interpreters for extra execution runtimes beyond built-in **JavaScript** (Node) and **TypeScript** (`tsx`): `python`/`python3`, `gcc`/`clang`, `g++`/`clang++`, `javac`/`java`, `go`, `ruby`, `php`, `bash`

### Setup & Run

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables
cp .env.example .env
# Edit .env and set VITE_CLERK_PUBLISHABLE_KEY / CLERK_SECRET_KEY if using Clerk

# 3. Start Vite client (:3000) and Express + Yjs WebSocket server (:5000)
npm run dev
```

On Windows PowerShell, copy the template with `Copy-Item .env.example .env`.

| Service | Default URL |
|---|---|
| Vite Client | `http://localhost:3000` (proxies `/api` and `/ws` to `:5000`) |
| Express REST API | `http://localhost:5000/api` |
| WebSocket Yjs Relay | `ws://localhost:5000/ws` |
| Health Check | `http://localhost:5000/healthz` |

---

## Environment Variables

Configured via `.env` (see [`.env.example`](.env.example) and [`server/config.ts`](server/config.ts)):

| Variable | Default / Notes |
|---|---|
| `NODE_ENV` | `development` (`development` \| `production` \| `test`) |
| `PORT` | `5000` |
| `CLIENT_ORIGIN` | `http://localhost:3000` (comma-separated CORS origins supported) |
| `APP_URL` | `http://localhost:5000` (used for invite URLs & OAuth callbacks) |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/obsidian-code` |
| `JWT_SECRET` | Min. 32 characters (must be replaced with a non-default secret in `production`) |
| `SESSION_COOKIE_SECURE` | Optional (`true` \| `false`; defaults to `true` in `production`) |
| `VITE_CLERK_PUBLISHABLE_KEY` | Clerk frontend publishable key |
| `CLERK_SECRET_KEY` | Clerk backend secret key for `/api/auth/clerk-sync` verification |
| `EXECUTION_ENABLED_IN_PRODUCTION` | Disabled in `production` unless explicitly set to `'true'` |
| `WEBRTC_STUN_URLS` | `stun:stun.l.google.com:19302` |
| `WEBRTC_TURN_URL` / `_USERNAME` / `_CREDENTIAL` | Optional TURN relay configuration for peer-to-peer WebRTC |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Optional GitHub OAuth credentials |

---

## Scripts

| Command | Description |
|---|---|
| `npm run dev` | Run Vite client and Express/WebSocket server concurrently |
| `npm run dev:client` | Run Vite dev server only (`http://localhost:3000`) |
| `npm run dev:server` | Run Express + Yjs server only via `tsx server/index.ts` |
| `npm run build` | Type-check (`tsc --noEmit`) and build client bundle to `dist/client` |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run lint` | Alias for `tsc --noEmit` |
| `npm run preview` | Preview compiled `dist/client` Vite build |
| `npm start` | Start production server (`tsx server/index.ts`, serving `dist/client`) |
| `npm test` | Run full Vitest suite once (`vitest run`) |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run db:clear` | Run [`server/scripts/clearDb.ts`](server/scripts/clearDb.ts) |

---

## Keyboard Shortcuts

| Context | Shortcut | Action |
|---|---|---|
| **Dashboard** | `/` | Focus project filter input |
| **Workspace** | `Ctrl+P` / `Cmd+P` | Open Quick Open (`ArrowUp`/`ArrowDown` + `Enter` to open file) |
| **Workspace** | `Ctrl+S` / `Cmd+S` | Open Create Named Checkpoint modal |
| **Workspace** | `Ctrl+Shift+F` / `Cmd+Shift+F` | Open project-wide Search & Replace modal |
| **Workspace** | `Ctrl+B` / `Cmd+B` | Toggle Explorer sidebar |
| **Workspace** | ``Ctrl+` `` / ``Cmd+` `` | Open Bottom Panel on the Terminal tab |

---

## Project Architecture

```text
main/
├── public/                 # App logos, favicons, and self-hosted fonts
├── src/
│   ├── components/
│   │   ├── auth/           # Sign in, sign up, password strength, verification & OAuth UI
│   │   ├── dashboard/      # Project grid/list, sorting, templates, invite acceptance modal
│   │   ├── workspace/      # Header, Sidebar, EditorWorkspace, BottomPanel, StatusBar, Modals
│   │   └── ui/             # Reusable dialogs, ErrorBoundary, BrandMark, skeletons, buttons
│   └── lib/
│       ├── audio/          # Web Audio API feedback cues with mute state
│       ├── crdt/           # Yjs DocManager, awareness, project events, CRDT benchmarks
│       ├── diagnostics/    # Client-side diagnostics analyzer
│       └── ...             # API client, language mapping, Monaco setup/completions, ZIP export
├── server/
│   ├── execution/          # Runtime toolchain probing, ephemeral runner & HTML/JS preview runner
│   ├── middleware/         # JWT authentication & project RBAC middleware
│   ├── models/             # Mongoose schemas (User, Project, ProjectMember, ProjectFile, Invitation, Version, DocSnapshot)
│   ├── routes/             # REST endpoints for auth, projects, files, versions, invitations & execute
│   ├── websocket/          # Yjs WebSocket relay, snapshot hydration & project event broadcasting
│   └── scripts/            # Database utilities
└── tests/                  # 14 Vitest test files (unit, API, WebSocket RBAC & React DOM tests)
```

### API & WebSocket Endpoints

- **Health & DB Monitor**: `GET /healthz`, `GET /healthz/db`
- **Auth (`/api/auth`)**: `/register`, `/login`, `/logout`, `/me`, `/clerk-sync`, `/oauth/providers`, `/github`, `/github/callback`
- **Projects (`/api/projects`)**: `GET/POST /`, `GET/PATCH/DELETE /:projectId`, `PATCH/DELETE /:projectId/members/:userId`
- **Files**: `GET/POST /api/projects/:projectId/files`, `PATCH/DELETE /api/files/:fileId`
- **Versions**: `GET/POST /api/projects/:projectId/versions`, `POST /api/versions/:versionId/restore`
- **Invitations**: `POST /api/projects/:projectId/invitations`, `POST /api/invitations/:token/accept`
- **Execution (`/api/execute`)**: `GET /runtimes`, `POST /` (JWT-authenticated with sliding-window rate limiting)
- **WebSocket**: Upgrade handled at `/ws` and `/obsidian-project-*` with JWT verification and room-level RBAC

### Monitoring MongoDB Atlas with Better Stack

To prevent MongoDB Atlas Free Tier (`M0`) clusters from pausing due to inactivity, point a **Better Stack Uptime HTTP / Keyword monitor** at your deployed server's strict database endpoint:

1. **Monitor URL**: `https://<your-deployed-host>/healthz/db`
2. **Expected status / keyword**: HTTP `200` and response body contains `"status":"ok"` (returns `503` whenever Atlas is disconnected, including non-production fallback mode)
3. **Request behavior**: Every check sets `Cache-Control: no-store`, reconnects if needed, and runs a lightweight MongoDB `admin().ping()` + `listCollections()` probe so Atlas stays active.

---

## Testing

Run the entire suite from `main/`:

```bash
npm test
```

All **14 Vitest test files (122 tests)** cover CRDT convergence, recovery, and benchmarks; WebSocket upgrade auth and viewer write-blocking; multi-language sandbox isolation and rate limiting; auth, projects, files, versions, invitations, and UI/DOM button interactions.

---

## Security & Isolation Highlights

- **Yjs Protocol-Level RBAC**: Viewer connections receive initial document sync and remote awareness updates while server-side handlers drop unauthorized Yjs sync/update writes ([`server/websocket/yjsServer.ts`](server/websocket/yjsServer.ts)).
- **Live Preview Sandboxing**: Untrusted HTML/CSS previews run inside `<iframe sandbox="allow-scripts allow-modals">` without `allow-same-origin` ([`src/components/workspace/BottomPanel.tsx`](src/components/workspace/BottomPanel.tsx)).
- **Production Guards**: Non-default `JWT_SECRET` and live MongoDB connectivity are enforced in `production`; native code execution in `production` is disabled unless `EXECUTION_ENABLED_IN_PRODUCTION=true` is explicitly configured inside an isolated runtime environment.
- **HTTP Baseline Protections**: `X-Content-Type-Options: nosniff`, `X-Frame-Options: SAMEORIGIN`, strict `Referrer-Policy`, explicit CORS origin allowlisting, and Zod payload validation on routes.

---

## License

[MIT](LICENSE)
