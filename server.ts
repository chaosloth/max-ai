import express, { Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { promises as fs } from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Serve static files from dist directory
const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

// File storage paths
const AGENTS_DIR = path.join(__dirname, 'runtime', 'agents');
const DEFAULT_AGENT_FILE = path.join(__dirname, 'runtime', 'default-agent.json');

// Ensure runtime directory exists
async function ensureDirectories() {
  try {
    await fs.mkdir(AGENTS_DIR, { recursive: true });
  } catch (error) {
    console.error('Failed to create runtime directories:', error);
  }
}

ensureDirectories();

// Type definitions
interface Tool {
  id: string;
  name: string;
  description: string;
  url: string;
  parameters: string;
}

interface KnowledgeSource {
  id: string;
  name: string;
  url: string;
  description: string;
}

interface Guardrail {
  id: string;
  name: string;
  defaultPrompt: string;
  enabled: boolean;
  customPrompt: string;
}

interface Agent {
  id: string;
  name: string;
  description: string;
  provider: string;
  prompt: string;
  brandVoice: string;
  tools: Tool[];
  guardrails: Guardrail[];
  knowledgeSources: KnowledgeSource[];
  createdAt: Date;
  updatedAt: Date;
  status: 'draft' | 'active' | 'inactive';
}

// File storage helper functions
async function getAgentFilePath(id: string): Promise<string> {
  return path.join(AGENTS_DIR, `${id}.json`);
}

async function saveAgent(agent: Agent): Promise<void> {
  const filePath = await getAgentFilePath(agent.id);
  await fs.writeFile(filePath, JSON.stringify(agent, null, 2), 'utf-8');
}

async function loadAgent(id: string): Promise<Agent | null> {
  try {
    const filePath = await getAgentFilePath(id);
    const data = await fs.readFile(filePath, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
}

async function loadAllAgents(): Promise<Agent[]> {
  try {
    const files = await fs.readdir(AGENTS_DIR);
    const agents: Agent[] = [];

    for (const file of files) {
      if (file.endsWith('.json')) {
        const filePath = path.join(AGENTS_DIR, file);
        const data = await fs.readFile(filePath, 'utf-8');
        agents.push(JSON.parse(data));
      }
    }

    return agents;
  } catch (error) {
    return [];
  }
}

async function deleteAgent(id: string): Promise<boolean> {
  try {
    const filePath = await getAgentFilePath(id);
    await fs.unlink(filePath);
    return true;
  } catch (error) {
    return false;
  }
}

async function getDefaultAgentId(): Promise<string | null> {
  try {
    const data = await fs.readFile(DEFAULT_AGENT_FILE, 'utf-8');
    const parsed = JSON.parse(data);
    return parsed.defaultAgentId || null;
  } catch (error) {
    return null;
  }
}

async function setDefaultAgentId(id: string): Promise<void> {
  await fs.writeFile(DEFAULT_AGENT_FILE, JSON.stringify({ defaultAgentId: id }, null, 2), 'utf-8');
}

// GET /api/agents - Get all agents
app.get('/api/agents', async (req: Request, res: Response) => {
  try {
    const agents = await loadAllAgents();
    res.json(agents);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load agents' });
  }
});

// GET /api/agents/:id - Get specific agent
app.get('/api/agents/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = await loadAgent(id);

    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: 'Failed to load agent' });
  }
});

// POST /api/agents - Create new agent
app.post('/api/agents', async (req: Request, res: Response) => {
  try {
    const agentData = req.body;

    if (!agentData.id) {
      return res.status(400).json({ error: 'Agent ID is required' });
    }

    const agent: Agent = {
      ...agentData,
      createdAt: new Date(agentData.createdAt),
      updatedAt: new Date(agentData.updatedAt),
    };

    await saveAgent(agent);
    res.status(201).json(agent);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create agent' });
  }
});

// PUT /api/agents/:id - Update agent
app.put('/api/agents/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agentData = req.body;

    const existingAgent = await loadAgent(id);
    if (!existingAgent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    const agent: Agent = {
      ...agentData,
      id,
      createdAt: new Date(agentData.createdAt),
      updatedAt: new Date(agentData.updatedAt),
    };

    await saveAgent(agent);
    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: 'Failed to update agent' });
  }
});

// DELETE /api/agents/:id - Delete agent
app.delete('/api/agents/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const existingAgent = await loadAgent(id);
    if (!existingAgent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    await deleteAgent(id);

    // Clear default if this was the default agent
    const defaultId = await getDefaultAgentId();
    if (defaultId === id) {
      await fs.unlink(DEFAULT_AGENT_FILE).catch(() => {});
    }

    res.status(204).send();
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete agent' });
  }
});

// GET /api/agents/default/agent - Get default agent
app.get('/api/agents/default/agent', async (req: Request, res: Response) => {
  try {
    const defaultId = await getDefaultAgentId();

    if (!defaultId) {
      return res.status(404).json({ error: 'No default agent set' });
    }

    const agent = await loadAgent(defaultId);
    if (!agent) {
      return res.status(404).json({ error: 'Default agent not found' });
    }

    res.json(agent);
  } catch (error) {
    res.status(500).json({ error: 'Failed to get default agent' });
  }
});

// POST /api/agents/:id/set-default - Set agent as default
app.post('/api/agents/:id/set-default', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const agent = await loadAgent(id);
    if (!agent) {
      return res.status(404).json({ error: 'Agent not found' });
    }

    await setDefaultAgentId(id);
    res.json({ message: 'Default agent set successfully', defaultAgentId: id });
  } catch (error) {
    res.status(500).json({ error: 'Failed to set default agent' });
  }
});

// GET /api/agents/default/id - Get default agent ID
app.get('/api/agents/default/id', async (req: Request, res: Response) => {
  try {
    const defaultId = await getDefaultAgentId();
    res.json({ defaultAgentId: defaultId });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get default agent ID' });
  }
});

// Helper function to convert agent name to slug
function nameToSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '') // Remove special characters
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-'); // Replace multiple hyphens with single hyphen
}

// Helper function to convert agent to Markdown
function agentToMarkdown(agent: Agent): string {
  const lines: string[] = [];

  lines.push(`# ${agent.name}`);
  lines.push('');

  if (agent.description) {
    lines.push(`**Description:** ${agent.description}`);
    lines.push('');
  }

  lines.push(`**Provider:** ${agent.provider}`);
  lines.push(`**Status:** ${agent.status}`);
  lines.push(`**Created:** ${new Date(agent.createdAt).toLocaleString()}`);
  lines.push(`**Last Updated:** ${new Date(agent.updatedAt).toLocaleString()}`);
  lines.push('');

  lines.push('## Agent Instructions');
  lines.push('');
  lines.push(agent.prompt || 'No instructions provided.');
  lines.push('');

  if (agent.brandVoice) {
    lines.push('## Brand Tone and Voice');
    lines.push('');
    lines.push(agent.brandVoice);
    lines.push('');
  }

  // Tools as JSON
  if (agent.tools && agent.tools.length > 0) {
    lines.push('## Tools');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(agent.tools, null, 2));
    lines.push('```');
    lines.push('');
  }

  // Guardrails as text
  if (agent.guardrails && agent.guardrails.length > 0) {
    const enabledGuardrails = agent.guardrails.filter(g => g.enabled);
    if (enabledGuardrails.length > 0) {
      lines.push('## Guardrails');
      lines.push('');
      enabledGuardrails.forEach(guardrail => {
        lines.push(`### ${guardrail.name}`);
        lines.push('');
        lines.push(guardrail.customPrompt || guardrail.defaultPrompt);
        lines.push('');
      });
    }
  }

  // Knowledge Sources as JSON
  if (agent.knowledgeSources && agent.knowledgeSources.length > 0) {
    lines.push('## Knowledge Sources');
    lines.push('');
    lines.push('```json');
    lines.push(JSON.stringify(agent.knowledgeSources, null, 2));
    lines.push('```');
    lines.push('');
  }

  return lines.join('\n');
}

// GET /api/agents/by-name/:slug/markdown - Get agent by name slug as Markdown
app.get('/api/agents/by-name/:slug/markdown', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    const agents = await loadAllAgents();

    // Find agent by matching slug
    const agent = agents.find(a => nameToSlug(a.name) === slug);

    if (!agent) {
      return res.status(404).send('# Agent Not Found\n\nNo agent found with that name.');
    }

    const markdown = agentToMarkdown(agent);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="${slug}.md"`);
    res.send(markdown);
  } catch (error) {
    res.status(500).send('# Error\n\nFailed to generate markdown for agent.');
  }
});

// GET /api/agents/:id/markdown - Get specific agent as Markdown
app.get('/api/agents/:id/markdown', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const agent = await loadAgent(id);

    if (!agent) {
      return res.status(404).send('# Agent Not Found\n\nThe requested agent could not be found.');
    }

    const markdown = agentToMarkdown(agent);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="${agent.id}.md"`);
    res.send(markdown);
  } catch (error) {
    res.status(500).send('# Error\n\nFailed to generate markdown for agent.');
  }
});

// GET /api/agents/default/markdown - Get default agent as Markdown
app.get('/api/agents/default/markdown', async (req: Request, res: Response) => {
  try {
    const defaultId = await getDefaultAgentId();

    if (!defaultId) {
      return res.status(404).send('# No Default Agent\n\nNo default agent has been set.');
    }

    const agent = await loadAgent(defaultId);
    if (!agent) {
      return res.status(404).send('# Default Agent Not Found\n\nThe default agent could not be found.');
    }

    const markdown = agentToMarkdown(agent);
    res.setHeader('Content-Type', 'text/markdown; charset=utf-8');
    res.setHeader('Content-Disposition', `inline; filename="${agent.id}.md"`);
    res.send(markdown);
  } catch (error) {
    res.status(500).send('# Error\n\nFailed to generate markdown for default agent.');
  }
});

// Serve index.html for all non-API routes (SPA fallback)
app.use((req: Request, res: Response, next) => {
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(distPath, 'index.html'));
  } else {
    next();
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API available at http://localhost:${PORT}/api`);
  console.log(`UI available at http://localhost:${PORT}`);
});
