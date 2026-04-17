# Max AI - Agent Builder

A React-based UI for configuring AI agents with tools, guardrails, and knowledge sources.

## Quick Start

```bash
# Install dependencies
pnpm install

# Development mode (recommended)
pnpm dev          # Terminal 1 - Vite dev server
pnpm server:watch # Terminal 2 - API server

# Production mode (single server)
pnpm start
```

## Architecture

```mermaid
graph LR
    A[React UI] -->|HTTP| B[Express API]
    B -->|Read/Write| C[File System]
    C -->|JSON Files| D[runtime/agents/]
    C -->|Default ID| E[runtime/default-agent.json]
```

## UI Flow

```mermaid
stateDiagram-v2
    [*] --> Dashboard
    Dashboard --> Editor: Create/Edit Agent
    Editor --> Dashboard: Save & Close
    Editor --> Dashboard: Deploy & Activate
    
    state Dashboard {
        [*] --> AgentList
        AgentList --> ViewAgent
        ViewAgent --> SetDefault
        ViewAgent --> DeleteAgent
    }
    
    state Editor {
        [*] --> General
        General --> Guardrails
        Guardrails --> Knowledge
        Knowledge --> General
    }
```

## API Endpoints

### Agents CRUD

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/agents` | List all agents |
| `GET` | `/api/agents/:id` | Get agent by ID |
| `POST` | `/api/agents` | Create new agent |
| `PUT` | `/api/agents/:id` | Update agent |
| `DELETE` | `/api/agents/:id` | Delete agent |

### Default Agent

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/agents/default/agent` | Get default agent (JSON) |
| `GET` | `/api/agents/default/id` | Get default agent ID |
| `POST` | `/api/agents/:id/set-default` | Set agent as default |

### Markdown Export

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/agents/:id/markdown` | Get agent as Markdown (by ID) |
| `GET` | `/api/agents/by-name/:slug/markdown` | Get agent as Markdown (by name) |
| `GET` | `/api/agents/default/markdown` | Get default agent as Markdown |

**Example:** Agent "Customer Support Bot" → `/api/agents/by-name/customer-support-bot/markdown`

## Data Flow

```mermaid
sequenceDiagram
    participant User
    participant UI
    participant API
    participant FS as File System

    User->>UI: Create Agent
    UI->>API: POST /api/agents
    API->>FS: Save agent.json
    FS-->>API: Success
    API-->>UI: Return agent
    UI-->>User: Show in dashboard

    User->>UI: Set as Default
    UI->>API: POST /api/agents/:id/set-default
    API->>FS: Update default-agent.json
    FS-->>API: Success
    API-->>UI: Confirm
    UI-->>User: Update UI
```

## Agent Configuration

Each agent includes:

- **General**: Name, description, instructions, provider, brand voice
- **Tools**: Custom and pre-built API integrations (Twilio, Segment)
- **Guardrails**: Content safety, PII detection, toxicity filter, etc.
- **Knowledge**: External data sources and documentation

## Tech Stack

- **Frontend**: React 18, Vite, Tailwind CSS 4
- **Backend**: Express 5, TypeScript
- **Storage**: File-based (JSON)
- **UI Components**: shadcn/ui (Radix UI + Tailwind)

## File Structure

```
├── src/
│   ├── app/
│   │   ├── App.tsx           # Main application
│   │   └── components/       # UI components
│   └── styles/               # CSS & theme
├── runtime/
│   ├── agents/               # Agent JSON files
│   └── default-agent.json    # Default agent ID
├── server.ts                 # Express API server
└── API.md                    # Detailed API docs
```

## Development Notes

- UI runs on `http://localhost:5173` (Vite dev server)
- API runs on `http://localhost:3001`
- All changes auto-reload in dev mode
- See `CLAUDE.md` for detailed project guidelines
- See `API.md` for complete API documentation
