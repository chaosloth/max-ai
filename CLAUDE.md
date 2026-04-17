# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Xero MAX AI agent builder application - a React-based UI for configuring AI agents with tools, guardrails, and knowledge sources. The application is built for Figma Make and uses Vite as the build system.

## Commands

### Development

**Option 1: Development Mode** (recommended for development)
```bash
# Terminal 1 - Start Vite dev server (with HMR)
pnpm dev

# Terminal 2 - Start API server
pnpm server:watch
```
In dev mode, the UI runs on Vite's dev server (typically port 5173) with hot module replacement, while the API runs on port 3001.

**Option 2: Production Mode** (single server)
```bash
pnpm start
```
Builds the app and serves both UI and API from a single Express server on port 3001. The UI is served at `http://localhost:3001` and the API at `http://localhost:3001/api`.

### Build
```bash
pnpm build
```
Build the application for production using Vite.

### Package Manager
This project uses **pnpm**. Always use `pnpm` commands, not npm or yarn.

## Architecture

### Project Structure
- `server.ts` - Express API server for agent persistence (runs on port 3001)
- `runtime/agents/` - File storage for agent JSON files (each agent stored as `{agent-id}.json`)
- `runtime/default-agent.json` - Stores the default agent ID
- `src/app/App.tsx` - Main application component containing the entire AI agent builder UI
- `src/app/components/ui/` - shadcn/ui components (Radix UI primitives with Tailwind styling)
- `src/app/components/figma/` - Custom Figma-specific components
- `src/styles/` - CSS stylesheets (theme, fonts, Tailwind imports)
- `src/imports/` - Static assets (images)
- `API.md` - API documentation for external integrations

### Key Patterns

**Path Alias**: The `@` alias resolves to `./src` directory (configured in vite.config.ts).
```typescript
import xeroLogo from '@/imports/xero.png';
```

**Component Organization**: This is a single-page application with view state management in App.tsx. The UI switches between a dashboard view (agent list) and an editor view (agent configuration) using local state.

**UI Components**: Uses shadcn/ui components built on Radix UI primitives. The `cn()` utility in `src/app/components/ui/utils.ts` merges Tailwind classes using clsx and tailwind-merge.

**Styling**: Tailwind CSS v4 via `@tailwindcss/vite` plugin. No tailwind.config file needed - configuration is handled by the Vite plugin. The PostCSS config is empty by design.

**State Management**: Agents are persisted via Express API server with file-based storage. The React frontend syncs with the backend through REST API calls. Each agent is stored as a JSON file in `runtime/agents/{agent-id}.json`. The default agent ID is stored in `runtime/default-agent.json`. API base URL is configured at `http://localhost:3001/api`.

### Important Configuration Notes

**Vite Configuration**: The React and Tailwind plugins in `vite.config.ts` are both required for Figma Make, even if Tailwind is not being actively used - do not remove them.

**Asset Imports**: Raw imports are supported for `.svg` and `.csv` files via `assetsInclude` in vite.config.ts. Never add `.css`, `.tsx`, or `.ts` files to this list.

**PostCSS**: The postcss.config.mjs file is intentionally empty. Tailwind CSS v4 automatically sets up all required PostCSS plugins through `@tailwindcss/vite`.

## API

The backend API provides REST endpoints for CRUD operations on agents. See `API.md` for full documentation.

**Endpoints:**
- `GET /api/agents` - List all agents
- `GET /api/agents/:id` - Get agent by ID
- `POST /api/agents` - Create new agent
- `PUT /api/agents/:id` - Update agent
- `DELETE /api/agents/:id` - Delete agent
- `GET /api/agents/default/agent` - Get the default agent (JSON)
- `GET /api/agents/default/id` - Get the default agent ID
- `GET /api/agents/default/markdown` - Get the default agent as Markdown
- `POST /api/agents/:id/set-default` - Set an agent as default

**Data Storage:** Agents are stored as JSON files in the `runtime/agents/` directory. Each agent is saved as a separate file named `{agent-id}.json`. The default agent ID is stored in `runtime/default-agent.json`. Data persists across server restarts.

## Testing

No test framework is currently configured in this project.

## Dependencies

**Major Dependencies**:
- React 18.3.1 (peer dependency)
- Vite 6.3.5
- Tailwind CSS 4.1.12 via @tailwindcss/vite
- Radix UI components (shadcn/ui)
- Material-UI (icons and components)
- Lucide React (icons)
- Motion (animations)
- Express 5.2.1 (backend API server)
- tsx 4.21.0 (TypeScript execution)

**Monorepo Setup**: Uses pnpm workspaces (configured in pnpm-workspace.yaml), though currently only contains the root package.
