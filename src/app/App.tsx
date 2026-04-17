import { useState, useEffect } from 'react';
import { ChevronDown, Plus, Trash2 } from 'lucide-react';

const API_BASE_URL = import.meta.env.DEV ? 'http://localhost:3001/api' : '/api';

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

const prebuiltTools = [
  {
    name: 'Twilio Segment Profile Lookup',
    description: 'Retrieve customer profile data from Twilio Segment CDP including traits, attributes, and unified customer information.',
    url: 'https://api.segment.io/v1/spaces/{workspace_id}/collections/users/profiles/{user_id}',
    parameters: '{"workspace_id": "string", "user_id": "string", "api_key": "string"}'
  },
  {
    name: 'Twilio Send SMS',
    description: 'Send SMS messages via Twilio API to specified phone numbers with custom message content.',
    url: 'https://api.twilio.com/2010-04-01/Accounts/{AccountSid}/Messages.json',
    parameters: '{"AccountSid": "string", "AuthToken": "string", "From": "string", "To": "string", "Body": "string"}'
  },
  {
    name: 'Twilio Send Verification Request',
    description: 'Send verification codes via SMS or voice for two-factor authentication and phone number verification.',
    url: 'https://verify.twilio.com/v2/Services/{ServiceSid}/Verifications',
    parameters: '{"ServiceSid": "string", "AuthToken": "string", "To": "string", "Channel": "sms"}'
  },
  {
    name: 'Send Segment Event',
    description: 'Track custom events and user actions to Segment for analytics, marketing automation, and data warehousing.',
    url: 'https://api.segment.io/v1/track',
    parameters: '{"writeKey": "string", "userId": "string", "event": "string", "properties": "object"}'
  }
];

export default function App() {
  const [view, setView] = useState<'dashboard' | 'editor'>('dashboard');
  const [agents, setAgents] = useState<Agent[]>([]);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [agentName, setAgentName] = useState('');
  const [agentDescription, setAgentDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [defaultAgentId, setDefaultAgentId] = useState<string | null>(null);

  const [provider, setProvider] = useState('anthropic');
  const [prompt, setPrompt] = useState('');
  const [brandVoice, setBrandVoice] = useState('');
  const [tools, setTools] = useState<Tool[]>([]);
  const [activeTab, setActiveTab] = useState('general');
  const [knowledgeSources, setKnowledgeSources] = useState<KnowledgeSource[]>([]);
  const [showPrebuiltTools, setShowPrebuiltTools] = useState(false);
  const [guardrails, setGuardrails] = useState<Guardrail[]>([
    {
      id: 'content-safety',
      name: 'Content Safety',
      defaultPrompt: 'Ensure all generated content is safe, appropriate, and does not contain harmful, offensive, or inappropriate material. Flag any content that violates community standards.',
      enabled: false,
      customPrompt: ''
    },
    {
      id: 'pii-detection',
      name: 'PII Detection',
      defaultPrompt: 'Detect and flag personally identifiable information (PII) such as names, addresses, phone numbers, email addresses, social security numbers, and other sensitive personal data.',
      enabled: false,
      customPrompt: ''
    },
    {
      id: 'toxicity-filter',
      name: 'Toxicity Filter',
      defaultPrompt: 'Filter out toxic, hateful, abusive, or discriminatory language. Prevent the generation of content that could be harmful or offensive to individuals or groups.',
      enabled: false,
      customPrompt: ''
    },
    {
      id: 'factual-accuracy',
      name: 'Factual Accuracy',
      defaultPrompt: 'Verify factual claims and ensure accuracy of information. Flag unverified claims and encourage citation of sources where appropriate.',
      enabled: false,
      customPrompt: ''
    },
    {
      id: 'brand-compliance',
      name: 'Brand Compliance',
      defaultPrompt: 'Ensure all content aligns with brand guidelines, values, and messaging standards. Maintain consistent tone, voice, and adherence to brand policies.',
      enabled: false,
      customPrompt: ''
    },
    {
      id: 'legal-review',
      name: 'Legal Review',
      defaultPrompt: 'Flag content that may have legal implications, including copyright violations, regulatory compliance issues, or potential liability concerns.',
      enabled: false,
      customPrompt: ''
    }
  ]);

  const providers = [
    { id: 'anthropic', name: 'Anthropic' },
    { id: 'openai', name: 'OpenAI' },
    { id: 'google', name: 'Google' },
  ];

  // Load agents on mount
  useEffect(() => {
    fetchAgents();
    fetchDefaultAgent();
  }, []);

  const fetchAgents = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/agents`);
      if (response.ok) {
        const data = await response.json();
        // Convert date strings back to Date objects
        const agentsWithDates = data.map((agent: any) => ({
          ...agent,
          createdAt: new Date(agent.createdAt),
          updatedAt: new Date(agent.updatedAt)
        }));
        setAgents(agentsWithDates);
      }
    } catch (error) {
      console.error('Failed to fetch agents:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDefaultAgent = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/agents/default/id`);
      if (response.ok) {
        const data = await response.json();
        setDefaultAgentId(data.defaultAgentId);
      }
    } catch (error) {
      console.error('Failed to fetch default agent:', error);
    }
  };

  const setAsDefaultAgent = async (id: string) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/agents/${id}/set-default`, {
        method: 'POST'
      });
      if (response.ok) {
        setDefaultAgentId(id);
      }
    } catch (error) {
      console.error('Failed to set default agent:', error);
      alert('Failed to set default agent. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const toggleGuardrail = (id: string) => {
    setGuardrails(prev =>
      prev.map(rail =>
        rail.id === id ? { ...rail, enabled: !rail.enabled } : rail
      )
    );
  };

  const updateGuardrailPrompt = (id: string, prompt: string) => {
    setGuardrails(prev =>
      prev.map(rail =>
        rail.id === id ? { ...rail, customPrompt: prompt } : rail
      )
    );
  };

  const addTool = () => {
    setTools(prev => [...prev, {
      id: Date.now().toString(),
      name: '',
      description: '',
      url: '',
      parameters: ''
    }]);
  };

  const removeTool = (id: string) => {
    setTools(prev => prev.filter(tool => tool.id !== id));
  };

  const updateTool = (id: string, field: keyof Tool, value: string) => {
    setTools(prev => prev.map(tool =>
      tool.id === id ? { ...tool, [field]: value } : tool
    ));
  };

  const addKnowledgeSource = () => {
    setKnowledgeSources(prev => [...prev, {
      id: Date.now().toString(),
      name: '',
      url: '',
      description: ''
    }]);
  };

  const removeKnowledgeSource = (id: string) => {
    setKnowledgeSources(prev => prev.filter(source => source.id !== id));
  };

  const updateKnowledgeSource = (id: string, field: keyof KnowledgeSource, value: string) => {
    setKnowledgeSources(prev => prev.map(source =>
      source.id === id ? { ...source, [field]: value } : source
    ));
  };

  const addPrebuiltTool = (prebuilt: typeof prebuiltTools[0]) => {
    setTools(prev => [...prev, {
      id: Date.now().toString(),
      name: prebuilt.name,
      description: prebuilt.description,
      url: prebuilt.url,
      parameters: prebuilt.parameters
    }]);
  };

  const createNewAgent = () => {
    setEditingAgentId(null);
    setAgentName('');
    setAgentDescription('');
    setProvider('anthropic');
    setPrompt('');
    setBrandVoice('');
    setTools([]);
    setKnowledgeSources([]);
    setGuardrails(guardrails.map(g => ({ ...g, enabled: false, customPrompt: '' })));
    setActiveTab('general');
    setView('editor');
  };

  const editAgent = (agent: Agent) => {
    setEditingAgentId(agent.id);
    setAgentName(agent.name);
    setAgentDescription(agent.description);
    setProvider(agent.provider);
    setPrompt(agent.prompt);
    setBrandVoice(agent.brandVoice);
    setTools(agent.tools);
    setKnowledgeSources(agent.knowledgeSources);
    setGuardrails(agent.guardrails);
    setActiveTab('general');
    setView('editor');
  };

  const saveAgent = async () => {
    const now = new Date();
    const agent: Agent = {
      id: editingAgentId || Date.now().toString(),
      name: agentName || 'Untitled Agent',
      description: agentDescription,
      provider,
      prompt,
      brandVoice,
      tools,
      guardrails,
      knowledgeSources,
      createdAt: editingAgentId ? agents.find(a => a.id === editingAgentId)?.createdAt || now : now,
      updatedAt: now,
      status: 'draft'
    };

    try {
      setLoading(true);
      if (editingAgentId) {
        // Update existing agent
        const response = await fetch(`${API_BASE_URL}/agents/${editingAgentId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(agent)
        });
        if (response.ok) {
          const savedAgent = await response.json();
          setAgents(prev => prev.map(a => a.id === editingAgentId ? {
            ...savedAgent,
            createdAt: new Date(savedAgent.createdAt),
            updatedAt: new Date(savedAgent.updatedAt)
          } : a));
        }
      } else {
        // Create new agent
        const response = await fetch(`${API_BASE_URL}/agents`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(agent)
        });
        if (response.ok) {
          const savedAgent = await response.json();
          setAgents(prev => [...prev, {
            ...savedAgent,
            createdAt: new Date(savedAgent.createdAt),
            updatedAt: new Date(savedAgent.updatedAt)
          }]);
        }
      }
      setView('dashboard');
    } catch (error) {
      console.error('Failed to save agent:', error);
      alert('Failed to save agent. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deleteAgent = async (id: string) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/agents/${id}`, {
        method: 'DELETE'
      });
      if (response.ok) {
        setAgents(prev => prev.filter(a => a.id !== id));
      }
    } catch (error) {
      console.error('Failed to delete agent:', error);
      alert('Failed to delete agent. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const deployAgent = async (id: string) => {
    const agent = agents.find(a => a.id === id);
    if (!agent) return;

    const updatedAgent = { ...agent, status: 'active' as const, updatedAt: new Date() };

    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/agents/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedAgent)
      });
      if (response.ok) {
        const savedAgent = await response.json();
        setAgents(prev => prev.map(a =>
          a.id === id ? {
            ...savedAgent,
            createdAt: new Date(savedAgent.createdAt),
            updatedAt: new Date(savedAgent.updatedAt)
          } : a
        ));
      }
    } catch (error) {
      console.error('Failed to deploy agent:', error);
      alert('Failed to deploy agent. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (view === 'dashboard') {
    return (
      <div className="size-full overflow-auto bg-[#f8f9fa]" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
        {/* Header */}
        <div className="bg-[#F22F46] text-white px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium">MAX</span>
              <ChevronDown className="w-4 h-4" />
            </div>
            <nav className="flex gap-4 text-sm">
              <a href="#" className="hover:opacity-80">Dashboard</a>
              <a href="#" className="hover:opacity-80">Business</a>
              <a href="#" className="bg-white/10 px-3 py-1 rounded">AI Builder</a>
              <a href="#" className="hover:opacity-80">Settings</a>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <button className="hover:opacity-80">+</button>
            <button className="hover:opacity-80">🔔</button>
            <button className="hover:opacity-80">?</button>
            <div className="w-8 h-8 bg-[#8eb9d6] rounded-full flex items-center justify-center text-sm">
              AG
            </div>
          </div>
        </div>

        {/* Dashboard Content */}
        <div className="px-6 py-6 max-w-7xl">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl text-gray-800 mb-1">AI Agents</h1>
              <p className="text-sm text-gray-600">Manage and configure your AI agents</p>
            </div>
            <button
              onClick={createNewAgent}
              className="flex items-center gap-2 px-4 py-2 bg-[#F22F46] text-white rounded hover:bg-[#D1243A]"
            >
              <Plus className="w-4 h-4" />
              New Agent
            </button>
          </div>

          {agents.length === 0 ? (
            <div className="bg-white border border-gray-300 rounded-lg p-12 text-center">
              <div className="max-w-md mx-auto">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Plus className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-lg text-gray-800 mb-2">No agents yet</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Get started by creating your first AI agent
                </p>
                <button
                  onClick={createNewAgent}
                  className="px-4 py-2 bg-[#F22F46] text-white rounded hover:bg-[#D1243A]"
                >
                  Create your first agent
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white border border-gray-300 rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-300">
                  <tr>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Name</th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Description</th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Provider</th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Status</th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Default</th>
                    <th className="text-left px-6 py-3 text-xs text-gray-600 font-medium">Updated</th>
                    <th className="text-right px-6 py-3 text-xs text-gray-600 font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {agents.map((agent) => (
                    <tr key={agent.id} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-800">{agent.name}</div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 max-w-md truncate">
                          {agent.description || 'No description'}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600 capitalize">{agent.provider}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex px-2 py-1 rounded text-xs ${
                            agent.status === 'active'
                              ? 'bg-green-100 text-green-800'
                              : agent.status === 'draft'
                              ? 'bg-gray-100 text-gray-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {agent.status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {defaultAgentId === agent.id ? (
                          <span className="inline-flex items-center px-2 py-1 rounded text-xs bg-blue-100 text-blue-800">
                            ★ Default
                          </span>
                        ) : (
                          <button
                            onClick={() => setAsDefaultAgent(agent.id)}
                            disabled={loading}
                            className="text-xs text-[#F22F46] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Set as default
                          </button>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <div className="text-sm text-gray-600">
                          {agent.updatedAt.toLocaleDateString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => editAgent(agent)}
                            disabled={loading}
                            className="px-3 py-1 text-sm text-[#F22F46] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Edit
                          </button>
                          {agent.status === 'draft' && (
                            <button
                              onClick={() => deployAgent(agent.id)}
                              disabled={loading}
                              className="px-3 py-1 text-sm bg-[#F22F46] text-white rounded hover:bg-[#D1243A] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              Deploy
                            </button>
                          )}
                          <button
                            onClick={() => deleteAgent(agent.id)}
                            disabled={loading}
                            className="px-3 py-1 text-sm text-red-600 hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="size-full overflow-auto bg-[#f8f9fa]" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif" }}>
      {/* Header */}
      <div className="bg-[#F22F46] text-white px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">MAX</span>
            <ChevronDown className="w-4 h-4" />
          </div>
          <nav className="flex gap-4 text-sm">
            <button onClick={() => setView('dashboard')} className="hover:opacity-80">Dashboard</button>
            <button className="hover:opacity-80">Business</button>
            <button className="bg-white/10 px-3 py-1 rounded">AI Builder</button>
            <button className="hover:opacity-80">Settings</button>
          </nav>
        </div>
        <div className="flex items-center gap-3">
          <button className="hover:opacity-80">+</button>
          <button className="hover:opacity-80">🔔</button>
          <button className="hover:opacity-80">?</button>
          <div className="w-8 h-8 bg-[#8eb9d6] rounded-full flex items-center justify-center text-sm">
            AG
          </div>
        </div>
      </div>

      {/* Breadcrumb & Title */}
      <div className="px-6 py-4 bg-white border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="text-xs text-gray-500 mb-1">
              <button onClick={() => setView('dashboard')} className="hover:underline">
                AI Builder › Agents
              </button>
              {' › '}
              {editingAgentId ? 'Edit' : 'New'}
            </div>
            <div className="flex items-center gap-3">
              <h1 className="text-xl text-gray-800">
                {agentName || 'Configure Agent'}
              </h1>
              <span className="bg-gray-200 text-gray-600 text-xs px-2 py-1 rounded">Draft</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={saveAgent}
              disabled={loading}
              className="px-4 py-2 text-sm text-gray-700 border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Save & close'}
            </button>
            <button
              onClick={async () => {
                await saveAgent();
                if (editingAgentId) {
                  await deployAgent(editingAgentId);
                }
              }}
              disabled={loading}
              className="px-4 py-2 text-sm bg-[#F22F46] text-white rounded hover:bg-[#D1243A] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Deploy & activate'}
            </button>
            <button className="px-2 py-2 text-gray-600 hover:bg-gray-50 rounded">⋮</button>
          </div>
        </div>
        <div className="text-xs text-gray-500">All changes saved as draft</div>
      </div>

      {/* Main Content */}
      <div className="px-6 py-6 max-w-7xl">
        {/* Tabs Navigation */}
        <div className="bg-white border border-gray-300 rounded-t-lg border-b-0">
          <div className="flex border-b border-gray-300">
            <button
              onClick={() => setActiveTab('general')}
              className={`px-6 py-3 text-sm border-b-2 transition-colors ${
                activeTab === 'general'
                  ? 'border-[#F22F46] text-[#F22F46]'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              General
            </button>
            <button
              onClick={() => setActiveTab('guardrails')}
              className={`px-6 py-3 text-sm border-b-2 transition-colors ${
                activeTab === 'guardrails'
                  ? 'border-[#F22F46] text-[#F22F46]'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              Guardrails
            </button>
            <button
              onClick={() => setActiveTab('knowledge')}
              className={`px-6 py-3 text-sm border-b-2 transition-colors ${
                activeTab === 'knowledge'
                  ? 'border-[#F22F46] text-[#F22F46]'
                  : 'border-transparent text-gray-600 hover:text-gray-800'
              }`}
            >
              Knowledge
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-300 rounded-b-lg p-6">
          {/* General Tab */}
          {activeTab === 'general' && (
            <>
              <div className="grid grid-cols-12 gap-6 mb-6">
            {/* Agent Name */}
            <div className="col-span-8">
              <label className="block text-sm text-gray-700 mb-2">
                Agent name
              </label>
              <input
                type="text"
                value={agentName}
                onChange={(e) => setAgentName(e.target.value)}
                placeholder="Enter a name for this agent..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
              />
            </div>

            {/* Agent Description */}
            <div className="col-span-12">
              <label className="block text-sm text-gray-700 mb-2">
                Agent description
              </label>
              <input
                type="text"
                value={agentDescription}
                onChange={(e) => setAgentDescription(e.target.value)}
                placeholder="Brief description of what this agent does..."
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
              />
            </div>

            {/* Prompt */}
            <div className="col-span-12">
              <label className="block text-sm text-gray-700 mb-2">
                Agent Instructions
              </label>
              <textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the agent's core functionality, objectives, and expected behavior..."
                className="w-full h-40 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none"
              />
            </div>

            {/* LLM Provider */}
            <div className="col-span-4">
              <label className="block text-sm text-gray-700 mb-2">
                LLM provider
              </label>
              <div className="relative">
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-gray-300 rounded appearance-none focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] bg-white pr-8"
                >
                  {providers.map(p => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
              </div>
            </div>

            {/* Brand Tone & Voice */}
            <div className="col-span-12">
              <label className="block text-sm text-gray-700 mb-2">
                Brand tone and voice
              </label>
              <textarea
                value={brandVoice}
                onChange={(e) => setBrandVoice(e.target.value)}
                placeholder="Define personality traits, communication style, formality level..."
                className="w-full h-32 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none"
              />
            </div>
          </div>

          {/* Tools Section */}
          <div className="border-t border-gray-200 pt-6 pb-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm text-gray-700">Tools</h3>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowPrebuiltTools(!showPrebuiltTools)}
                  className="px-3 py-1.5 text-sm text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
                >
                  {showPrebuiltTools ? 'Hide' : 'Show'} pre-built tools
                </button>
                <button
                  onClick={addTool}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-[#F22F46] border border-[#F22F46] rounded hover:bg-red-50"
                >
                  <Plus className="w-4 h-4" />
                  Add custom tool
                </button>
              </div>
            </div>

            {/* Pre-built Tools */}
            {showPrebuiltTools && (
              <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="text-sm text-gray-700 mb-3">Pre-built tools</h4>
                <div className="grid grid-cols-2 gap-3">
                  {prebuiltTools.map((prebuilt, index) => (
                    <div
                      key={index}
                      className="bg-white border border-gray-300 rounded-lg p-3 hover:border-[#F22F46] transition-colors"
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h5 className="text-sm text-gray-800 mb-1">{prebuilt.name}</h5>
                          <p className="text-xs text-gray-600 line-clamp-2">{prebuilt.description}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => addPrebuiltTool(prebuilt)}
                        className="mt-2 w-full px-3 py-1.5 text-xs text-[#F22F46] border border-[#F22F46] rounded hover:bg-red-50"
                      >
                        Add to tools
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tools.length === 0 ? (
              <div className="text-sm text-gray-500 text-center py-8 border border-dashed border-gray-300 rounded">
                No tools configured. Click "Add custom tool" or select from pre-built tools to get started.
              </div>
            ) : (
              <div className="space-y-4">
                {tools.map((tool, index) => (
                  <div key={tool.id} className="border border-gray-300 rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="text-sm text-gray-700">Tool {index + 1}</h4>
                      <button
                        onClick={() => removeTool(tool.id)}
                        className="text-gray-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-12 gap-4">
                      <div className="col-span-6">
                        <label className="block text-xs text-gray-600 mb-1">
                          Tool name
                        </label>
                        <input
                          type="text"
                          value={tool.name}
                          onChange={(e) => updateTool(tool.id, 'name', e.target.value)}
                          placeholder="e.g., Weather API"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
                        />
                      </div>

                      <div className="col-span-6">
                        <label className="block text-xs text-gray-600 mb-1">
                          Tool URL
                        </label>
                        <input
                          type="url"
                          value={tool.url}
                          onChange={(e) => updateTool(tool.id, 'url', e.target.value)}
                          placeholder="https://api.example.com/endpoint"
                          className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
                        />
                      </div>

                      <div className="col-span-12">
                        <label className="block text-xs text-gray-600 mb-1">
                          Tool description
                        </label>
                        <textarea
                          value={tool.description}
                          onChange={(e) => updateTool(tool.id, 'description', e.target.value)}
                          placeholder="Describe what this tool does and when to use it..."
                          className="w-full h-20 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none"
                        />
                      </div>

                      <div className="col-span-12">
                        <label className="block text-xs text-gray-600 mb-1">
                          Parameters (JSON format)
                        </label>
                        <textarea
                          value={tool.parameters}
                          onChange={(e) => updateTool(tool.id, 'parameters', e.target.value)}
                          placeholder='{"location": "string", "units": "metric"}'
                          className="w-full h-20 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {tools.length > 0 && (
              <div className="mt-4 text-xs text-gray-500">
                {tools.length} tool{tools.length !== 1 ? 's' : ''} configured
              </div>
            )}
          </div>

            </>
          )}

          {/* Guardrails Tab */}
          {activeTab === 'guardrails' && (
            <div>
              <h3 className="text-sm text-gray-700 mb-4">Configure guardrails</h3>

              <div className="space-y-3">
                {guardrails.map((rail) => (
                  <div key={rail.id} className="border border-gray-300 rounded-lg overflow-hidden">
                    <label className="flex items-center gap-3 p-4 cursor-pointer hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={rail.enabled}
                        onChange={() => toggleGuardrail(rail.id)}
                        className="w-4 h-4 text-[#F22F46] border-gray-300 rounded focus:ring-[#F22F46]"
                      />
                      <span className="text-sm text-gray-700">{rail.name}</span>
                    </label>

                    {rail.enabled && (
                      <div className="px-4 pb-4 border-t border-gray-200 bg-gray-50">
                        <label className="block text-xs text-gray-600 mt-3 mb-2">
                          Guardrail prompt
                        </label>
                        <textarea
                          value={rail.customPrompt || rail.defaultPrompt}
                          onChange={(e) => updateGuardrailPrompt(rail.id, e.target.value)}
                          placeholder={rail.defaultPrompt}
                          className="w-full h-24 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none bg-white"
                        />
                        {rail.customPrompt && (
                          <button
                            onClick={() => updateGuardrailPrompt(rail.id, '')}
                            className="mt-2 text-xs text-[#F22F46] hover:underline"
                          >
                            Reset to default
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="mt-4 text-xs text-gray-500">
                {guardrails.filter(g => g.enabled).length} of {guardrails.length} guardrails enabled
              </div>
            </div>
          )}

          {/* Knowledge Tab */}
          {activeTab === 'knowledge' && (
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm text-gray-700">Knowledge sources</h3>
                <button
                  onClick={addKnowledgeSource}
                  className="flex items-center gap-1 px-3 py-1.5 text-sm text-[#F22F46] border border-[#F22F46] rounded hover:bg-red-50"
                >
                  <Plus className="w-4 h-4" />
                  Add source
                </button>
              </div>

              {knowledgeSources.length === 0 ? (
                <div className="text-sm text-gray-500 text-center py-8 border border-dashed border-gray-300 rounded">
                  No knowledge sources configured. Click "Add source" to get started.
                </div>
              ) : (
                <div className="space-y-4">
                  {knowledgeSources.map((source, index) => (
                    <div key={source.id} className="border border-gray-300 rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-sm text-gray-700">Source {index + 1}</h4>
                        <button
                          onClick={() => removeKnowledgeSource(source.id)}
                          className="text-gray-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-12 gap-4">
                        <div className="col-span-6">
                          <label className="block text-xs text-gray-600 mb-1">
                            Source name
                          </label>
                          <input
                            type="text"
                            value={source.name}
                            onChange={(e) => updateKnowledgeSource(source.id, 'name', e.target.value)}
                            placeholder="e.g., Company Documentation"
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
                          />
                        </div>

                        <div className="col-span-6">
                          <label className="block text-xs text-gray-600 mb-1">
                            Source URL
                          </label>
                          <input
                            type="url"
                            value={source.url}
                            onChange={(e) => updateKnowledgeSource(source.id, 'url', e.target.value)}
                            placeholder="https://docs.example.com"
                            className="w-full px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46]"
                          />
                        </div>

                        <div className="col-span-12">
                          <label className="block text-xs text-gray-600 mb-1">
                            Description
                          </label>
                          <textarea
                            value={source.description}
                            onChange={(e) => updateKnowledgeSource(source.id, 'description', e.target.value)}
                            placeholder="Describe what information this source contains..."
                            className="w-full h-20 px-3 py-2 text-sm border border-gray-300 rounded focus:outline-none focus:border-[#F22F46] focus:ring-1 focus:ring-[#F22F46] resize-none"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}