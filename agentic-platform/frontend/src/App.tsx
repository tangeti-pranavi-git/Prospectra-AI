import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Play,
  Settings,
  Activity,
  Check,
  X,
  Edit2,
  Briefcase,
  AlertCircle,
  Terminal,
  Save,
  Cpu,
  DollarSign,
  Sparkles
} from 'lucide-react';

// Interfaces for State
interface Company {
  id: number;
  name: string;
  domain: string;
  industry: string;
  revenue: number;
  employees: number;
  location: string;
  score: number;
  is_qualified: boolean;
  approval_status: string; // "pending", "approved", "rejected"
  contacts: Array<{ name: string; role: string; email: string; phone: string; linkedin: string }>;
  recommendations: Array<{ action: string; priority: string; status: string; notes: string }>;
}

interface AgentStatus {
  agent: string;
  status: 'idle' | 'running' | 'completed' | 'waiting';
  message?: string;
}

interface RunLog {
  agent_name: string;
  status: string;
  message: string;
  timestamp: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'workflow' | 'hitl' | 'monitoring' | 'admin'>('dashboard');
  
  // Dashboard / Company State
  const [companies, setCompanies] = useState<Company[]>([]);
  const [agentStatuses, setAgentStatuses] = useState<AgentStatus[]>([
    { agent: 'Planner', status: 'idle', message: 'Ready to receive triggers' },
    { agent: 'Discovery Agent', status: 'idle', message: 'Idle' },
    { agent: 'ICP Matcher Agent', status: 'idle', message: 'Idle' },
    { agent: 'Enrichment Agent', status: 'idle', message: 'Idle' },
    { agent: 'Decision Maker Agent', status: 'idle', message: 'Idle' },
    { agent: 'Recommendation Agent', status: 'idle', message: 'Idle' }
  ]);
  const [runLogs, setRunLogs] = useState<RunLog[]>([
    { agent_name: 'Planner', status: 'idle', message: 'System standby. Select/create workflow to kickoff.', timestamp: new Date().toLocaleTimeString() }
  ]);
  const [isRunning, setIsRunning] = useState(false);

  // Advanced States
  const [llmProvider, setLlmProvider] = useState<'gemini' | 'openai'>('gemini');
  const [copilotPrompt, setCopilotPrompt] = useState('');
  const [isCopilotParsing, setIsCopilotParsing] = useState(false);
  const [activeRunTokens, setActiveRunTokens] = useState(0);
  const [activeRunCost, setActiveRunCost] = useState(0);
  const [totalTokens, setTotalTokens] = useState(0);
  const [totalCost, setTotalCost] = useState(0);

  // Workflow Form State
  const [workflowName, setWorkflowName] = useState('B2B Tech SaaS Campaign');
  const [businessDomain, setBusinessDomain] = useState('SaaS');
  const [minRevenue, setMinRevenue] = useState(10);
  const [minEmployees, setMinEmployees] = useState(50);
  const [location, setLocation] = useState('United States');
  const [targetTech, setTargetTech] = useState('AWS, React, Node');
  const [selectedPersonas, setSelectedPersonas] = useState<string[]>(['CEO', 'CTO', 'VP Engineering']);
  const [selectedTriggers, setSelectedTriggers] = useState<string[]>(['Recently funded', 'Hiring']);
  
  // Editing HITL State
  const [editingCompanyId, setEditingCompanyId] = useState<number | null>(null);
  const [editedAction, setEditedAction] = useState('');
  const [editedNotes, setEditedNotes] = useState('');

  // Admin Prompts State
  const [plannerPrompt, setPlannerPrompt] = useState('Analyze {topic} and determine execution roadmap using specialized sub-agents.');
  const [discoveryPrompt, setDiscoveryPrompt] = useState('Search Google, News, and websites for key metadata on target companies.');

  // Workflows list state
  interface Workflow {
    id: number;
    name: string;
    description: string;
    domain: string;
    icp_criteria: any;
    personas: string[];
    triggers: string[];
  }
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [selectedWorkflowId, setSelectedWorkflowId] = useState<number | null>(null);

  // Load backend data if available
  const fetchDashboardData = async () => {
    try {
      const url = selectedWorkflowId 
        ? `http://localhost:8000/api/companies?workflow_id=${selectedWorkflowId}`
        : 'http://localhost:8000/api/companies';
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
      }
      
      const statsRes = await fetch('http://localhost:8000/api/dashboard');
      if (statsRes.ok) {
        const stats = await statsRes.json();
        setTotalTokens(stats.total_token_usage || 0);
        setTotalCost(stats.total_estimated_cost || 0.0);
      }
    } catch (e) {
      console.log("Backend not running or offline, using mock data fallback.");
      generateMockData();
    }
  };

  const fetchWorkflows = async () => {
    try {
      const res = await fetch('http://localhost:8000/api/workflows');
      if (res.ok) {
        const data = await res.json();
        setWorkflows(data);
        if (data.length > 0 && !selectedWorkflowId) {
          setSelectedWorkflowId(data[0].id);
        }
      }
    } catch (e) {
      console.log("Could not load workflows from API.");
    }
  };

  useEffect(() => {
    fetchWorkflows();
  }, []);

  useEffect(() => {
    fetchDashboardData();
    // Poll dashboard every 5 seconds
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, [selectedWorkflowId]);

  const generateMockData = () => {
    const mockCompanies: Company[] = [
      {
        id: 1,
        name: "Acme Healthcare Corp",
        domain: "acmehealth.com",
        industry: "Healthcare",
        revenue: 120,
        employees: 800,
        location: "Boston, US",
        score: 95,
        is_qualified: true,
        approval_status: "pending",
        contacts: [
          { name: "John Doe", role: "CTO", email: "john@acmehealth.com", phone: "+1-617-555-0199", linkedin: "linkedin.com/in/johndoe-health" }
        ],
        recommendations: [
          { action: "Schedule Product Demo", priority: "High", status: "pending", notes: "Matches ICP perfectly due to recent Series C funding and current AWS transition." }
        ]
      },
      {
        id: 2,
        name: "Zenith Retail Solutions",
        domain: "zenithretail.io",
        industry: "Retail",
        revenue: 45,
        employees: 250,
        location: "San Francisco, US",
        score: 85,
        is_qualified: true,
        approval_status: "pending",
        contacts: [
          { name: "Sarah Connor", role: "VP of Engineering", email: "sconnor@zenithretail.io", phone: "+1-415-555-3210", linkedin: "linkedin.com/in/sarah-connor-retail" }
        ],
        recommendations: [
          { action: "Send Case Study", priority: "Medium", status: "pending", notes: "Good fit, recently announced plans for digital expansion but revenue slightly below optimal 50M threshold." }
        ]
      },
      {
        id: 3,
        name: "Nova Energy Tech",
        domain: "novaenergy.com",
        industry: "Energy",
        revenue: 15,
        employees: 40,
        location: "Austin, US",
        score: 55,
        is_qualified: false,
        approval_status: "rejected",
        contacts: [],
        recommendations: []
      }
    ];
    setCompanies(mockCompanies);
  };

  // Poll active flow execution run
  const pollRunStatus = (runId: number) => {
    const pollInterval = setInterval(async () => {
      try {
        const res = await fetch(`http://localhost:8000/api/runs/${runId}/status`);
        if (res.ok) {
          const runData = await res.json();
          
          // Map backend logs to state
          if (runData.logs && runData.logs.length > 0) {
            setRunLogs(runData.logs.map((l: any) => ({
              agent_name: l.agent_name,
              status: l.status,
              message: l.message,
              timestamp: new Date(l.timestamp).toLocaleTimeString()
            })));

            // Update agent statuses checklist
            setAgentStatuses(prev => prev.map(item => {
              const matchedLog = [...runData.logs].reverse().find((l: any) => 
                l.agent_name.toLowerCase().includes(item.agent.split(' ')[0].toLowerCase())
              );
              if (matchedLog) {
                return {
                  agent: item.agent,
                  status: matchedLog.status as any,
                  message: matchedLog.message
                };
              }
              return item;
            }));
          }

          if (runData.token_usage !== undefined) {
            setActiveRunTokens(runData.token_usage);
          }
          if (runData.estimated_cost !== undefined) {
            setActiveRunCost(runData.estimated_cost);
          }

          // Check terminal states
          if (runData.status === 'completed' || runData.status === 'failed' || runData.status === 'hitl') {
            clearInterval(pollInterval);
            setIsRunning(false);
            fetchDashboardData();
            if (runData.status === 'hitl') {
              setActiveTab('hitl');
            }
          }
        }
      } catch (e) {
        console.error("Error polling run status:", e);
      }
    }, 1500);
  };

  const handleStartWorkflow = async () => {
    let targetWfId = selectedWorkflowId;
    
    // Fallback/Safety Check: If no selected workflow but workflows exist
    if (!targetWfId && workflows.length > 0) {
      targetWfId = workflows[0].id;
    }

    if (!targetWfId) {
      // If still no workflow, trigger local mock run for standalone demo
      runLocalMockFlow();
      return;
    }

    setIsRunning(true);
    setRunLogs([{ agent_name: "Planner", status: "running", message: "Contacting API to trigger agents execution...", timestamp: new Date().toLocaleTimeString() }]);

    try {
      const res = await fetch('http://localhost:8000/api/planner/kickoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow_id: targetWfId })
      });
      if (res.ok) {
        const data = await res.json();
        pollRunStatus(data.run_id);
      } else {
        runLocalMockFlow();
      }
    } catch (e) {
      console.log("Backend offline, triggering mock run simulation.");
      runLocalMockFlow();
    }
  };

  const runLocalMockFlow = () => {
    setIsRunning(true);
    setAgentStatuses(prev => prev.map((a, idx) => {
      if (idx === 0) return { ...a, status: 'running', message: 'Decomposing business triggers and scheduling tasks...' };
      return a;
    }));
    
    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'Planner', status: 'completed', message: 'Orchestrated roadmap: Discovery -> ICP Matching -> Enrichment', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map((a, idx) => {
        if (idx === 0) return { ...a, status: 'completed', message: 'Roadmap generated.' };
        if (idx === 1) return { ...a, status: 'running', message: 'Searching web for leads matching criteria...' };
        return a;
      }));
    }, 2000);

    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'Discovery Agent', status: 'completed', message: 'Found 4 matching domains. Resolving details...', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map((a, idx) => {
        if (idx === 1) return { ...a, status: 'completed', message: 'Discovered Acme Healthcare & Zenith Retail.' };
        if (idx === 2) return { ...a, status: 'running', message: 'Scoring profiles against ICP target constraints...' };
        return a;
      }));
    }, 4000);

    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'ICP Matcher Agent', status: 'completed', message: 'Acme scored 95/100. Zenith scored 85/100.', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map((a, idx) => {
        if (idx === 2) return { ...a, status: 'completed', message: 'Profiles qualified.' };
        if (idx === 3) return { ...a, status: 'running', message: 'Enriching location, trigger context and technology dependencies...' };
        return a;
      }));
    }, 6000);

    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'Enrichment Agent', status: 'completed', message: 'Pulled recent news: Series C funding announced.', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map((a, idx) => {
        if (idx === 3) return { ...a, status: 'completed', message: 'Enrichment finished.' };
        if (idx === 4) return { ...a, status: 'running', message: 'Locating Decision Makers and target personas...' };
        return a;
      }));
    }, 8000);

    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'Decision Maker Agent', status: 'completed', message: 'Identified CTO John Doe and VP Engineering Sarah Connor.', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map((a, idx) => {
        if (idx === 4) return { ...a, status: 'completed', message: 'Personas matched.' };
        if (idx === 5) return { ...a, status: 'running', message: 'Generating outreach strategy actions...' };
        return a;
      }));
    }, 10000);

    setTimeout(() => {
      setRunLogs(prev => [...prev, { agent_name: 'Recommendation Agent', status: 'completed', message: 'Action plan written. Waiting for user review.', timestamp: new Date().toLocaleTimeString() }]);
      setAgentStatuses(prev => prev.map(a => {
        if (a.agent === 'Recommendation Agent') return { ...a, status: 'completed', message: 'Recommended actions generated.' };
        return a;
      }));
      setIsRunning(false);
      fetchDashboardData();
    }, 12000);
  };

  const handleParseCopilot = async () => {
    if (!copilotPrompt.trim()) return;
    setIsCopilotParsing(true);
    try {
      const res = await fetch('http://localhost:8000/api/workflows/generate-nl', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: copilotPrompt })
      });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed.name) setWorkflowName(parsed.name);
        if (parsed.domain) setBusinessDomain(parsed.domain);
        if (parsed.llm_provider) setLlmProvider(parsed.llm_provider);
        if (parsed.icp_criteria) {
          if (parsed.icp_criteria.revenue_min !== undefined) setMinRevenue(parsed.icp_criteria.revenue_min);
          if (parsed.icp_criteria.employees_min !== undefined) setMinEmployees(parsed.icp_criteria.employees_min);
          if (parsed.icp_criteria.location !== undefined) setLocation(parsed.icp_criteria.location);
          if (parsed.icp_criteria.technologies !== undefined) setTargetTech(parsed.icp_criteria.technologies.join(', '));
        }
        if (parsed.personas) setSelectedPersonas(parsed.personas);
        if (parsed.triggers) setSelectedTriggers(parsed.triggers);
        alert("AI parsed campaign prompt and pre-filled the form!");
      }
    } catch (e) {
      console.error(e);
      alert("Failed to parse campaign via AI Copilot.");
    } finally {
      setIsCopilotParsing(false);
    }
  };

  const handleCreateWorkflow = async () => {
    const payload = {
      name: workflowName,
      description: `Targeting ${businessDomain} domain matching specified filters.`,
      domain: businessDomain,
      llm_provider: llmProvider,
      icp_criteria: {
        revenue_min: minRevenue,
        employees_min: minEmployees,
        location: location,
        technologies: targetTech.split(',').map(s => s.trim())
      },
      personas: selectedPersonas,
      triggers: selectedTriggers
    };

    try {
      const res = await fetch('http://localhost:8000/api/workflows', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const newWf = await res.json();
        setWorkflows(prev => [...prev, newWf]);
        setSelectedWorkflowId(newWf.id);
        alert("Workflow saved successfully!");
        setActiveTab('dashboard');
      }
    } catch (e) {
      alert("Error contacting API. Saved locally in current tab session.");
    }
  };

  const handleApprove = async (id: number) => {
    try {
      const res = await fetch('http://localhost:8000/api/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company_id: id, action: 'approve' })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        setCompanies(prev => prev.map(c => c.id === id ? { ...c, approval_status: 'approved' } : c));
      }
    } catch (e) {
      setCompanies(prev => prev.map(c => c.id === id ? { ...c, approval_status: 'approved' } : c));
    }
  };

  const handleReject = async (id: number) => {
    try {
      const res = await fetch('http://localhost:8000/api/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ company_id: id, action: 'reject' })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        setCompanies(prev => prev.map(c => c.id === id ? { ...c, approval_status: 'rejected' } : c));
      }
    } catch (e) {
      setCompanies(prev => prev.map(c => c.id === id ? { ...c, approval_status: 'rejected' } : c));
    }
  };

  const startEdit = (company: Company) => {
    setEditingCompanyId(company.id);
    setEditedAction(company.recommendations[0]?.action || '');
    setEditedNotes(company.recommendations[0]?.notes || '');
  };

  const saveEdit = async (id: number) => {
    try {
      const res = await fetch('http://localhost:8000/api/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          company_id: id,
          action: 'approve',
          notes: editedNotes,
          recommended_action: editedAction
        })
      });
      if (res.ok) {
        fetchDashboardData();
      } else {
        updateLocalEdit(id);
      }
    } catch (e) {
      updateLocalEdit(id);
    }
    setEditingCompanyId(null);
  };

  const updateLocalEdit = (id: number) => {
    setCompanies(prev => prev.map(c => {
      if (c.id === id) {
        const updatedRec = [...c.recommendations];
        if (updatedRec[0]) {
          updatedRec[0].action = editedAction;
          updatedRec[0].notes = editedNotes;
        } else {
          updatedRec.push({ action: editedAction, priority: 'Medium', status: 'pending', notes: editedNotes });
        }
        return { ...c, recommendations: updatedRec };
      }
      return c;
    }));
  };

  // Dashboard Aggregates
  const totalCompaniesFound = companies.length;
  const qualifiedLeads = companies.filter(c => c.is_qualified).length;
  const pendingApproval = companies.filter(c => c.is_qualified && c.approval_status === 'pending').length;

  return (
    <div className="flex min-h-screen bg-dark-bg text-gray-200">
      {/* Sidebar */}
      <aside className="w-64 bg-dark-card border-r border-dark-border flex flex-col justify-between">
        <div>
          {/* Logo Section */}
          <div className="p-6 border-b border-dark-border flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-orange-600 flex items-center justify-center font-bold text-white shadow-lg shadow-orange-500/20">
              P
            </div>
            <div>
              <h1 className="text-lg font-bold text-white tracking-tight leading-tight">Prospectra AI</h1>
              <span className="text-xs text-orange-500 font-medium">B2B Platform</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="p-4 space-y-1">
            <button
              onClick={() => setActiveTab('dashboard')}
              className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === 'dashboard'
                  ? 'bg-orange-600 text-white shadow-lg shadoworange-600/10'
                  : 'text-gray-400 hover:bg-dark-border hover:text-white'
              }`}
            >
              <LayoutDashboard size={18} />
              <span>Dashboard</span>
            </button>

            <button
              onClick={() => setActiveTab('workflow')}
              className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === 'workflow'
                  ? 'bg-orange-600 text-white shadow-lg shadoworange-600/10'
                  : 'text-gray-400 hover:bg-dark-border hover:text-white'
              }`}
            >
              <Play size={18} />
              <span>Create Workflow</span>
            </button>

            <button
              onClick={() => setActiveTab('hitl')}
              className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === 'hitl'
                  ? 'bg-orange-600 text-white shadow-lg shadoworange-600/10'
                  : 'text-gray-400 hover:bg-dark-border hover:text-white'
              }`}
            >
              <Check size={18} />
              <span>Human Approval Queue</span>
              {pendingApproval > 0 && (
                <span className="ml-auto bg-amber-500 text-dark-bg text-xs font-bold px-2 py-0.5 rounded-full">
                  {pendingApproval}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('monitoring')}
              className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === 'monitoring'
                  ? 'bg-orange-600 text-white shadow-lg shadoworange-600/10'
                  : 'text-gray-400 hover:bg-dark-border hover:text-white'
              }`}
            >
              <Activity size={18} />
              <span>Agent Status Log</span>
            </button>

            <button
              onClick={() => setActiveTab('admin')}
              className={`flex items-center space-x-3 w-full px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                activeTab === 'admin'
                  ? 'bg-orange-600 text-white shadow-lg shadoworange-600/10'
                  : 'text-gray-400 hover:bg-dark-border hover:text-white'
              }`}
            >
              <Settings size={18} />
              <span>Admin Panel</span>
            </button>
          </nav>
        </div>

        {/* Footer info */}
        <div className="p-4 border-t border-dark-border text-center">
          <p className="text-xs text-gray-500">Demo Mode · v1.0.0</p>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto p-8">
        {/* Navigation / Header */}
        <header className="flex justify-between items-center mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white capitalize">{activeTab} View</h2>
            <p className="text-sm text-gray-400">Configure parameters, inspect agent traces, and validate matching results.</p>
          </div>

          <div className="flex items-center space-x-4">
            <span className="flex items-center space-x-2 text-xs bg-dark-card border border-dark-border px-3 py-1.5 rounded-full">
              <span className={`w-2.5 h-2.5 rounded-full ${isRunning ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></span>
              <span>{isRunning ? 'Agents Running...' : 'System Ready'}</span>
            </span>
          </div>
        </header>

        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Active Workflow Runner */}
            <div className="bg-dark-card border border-dark-border rounded-xl p-6 flex flex-col md:flex-row justify-between items-center gap-4">
              <div className="space-y-1">
                <h4 className="text-lg font-bold text-white">Active Discovery Campaign</h4>
                <p className="text-xs text-gray-400">Select a campaign template blueprint and trigger the Prospectra AI dynamic planner flow.</p>
              </div>
              <div className="flex items-center space-x-3 w-full md:w-auto">
                <select
                  value={selectedWorkflowId || ''}
                  onChange={e => setSelectedWorkflowId(Number(e.target.value))}
                  className="bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white min-w-[200px] flex-1 md:flex-initial"
                >
                  {workflows.map(w => (
                    <option key={w.id} value={w.id}>{w.name}</option>
                  ))}
                  {workflows.length === 0 && <option value="">No campaigns available</option>}
                </select>
                <button
                  onClick={handleStartWorkflow}
                  disabled={isRunning}
                  className="bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-bold py-2.5 px-6 rounded-lg text-sm flex items-center space-x-2 shadow-lg shadoworange-600/20"
                >
                  <Play size={16} />
                  <span>{isRunning ? 'Agents Executing...' : 'Kickoff Agents'}</span>
                </button>
              </div>
            </div>

            {/* KPI Cards Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-dark-card border border-dark-border p-5 rounded-xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-20 h-20 bg-orange-600/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Total Discovered</p>
                    <h3 className="text-2xl font-bold text-white mt-1">{totalCompaniesFound}</h3>
                  </div>
                  <div className="p-2 bgorange-600/10 rounded-lg text-orange-500">
                    <Briefcase size={18} />
                  </div>
                </div>
              </div>

              <div className="bg-dark-card border border-dark-border p-5 rounded-xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-20 h-20 bg-emerald-600/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Qualified Leads</p>
                    <h3 className="text-2xl font-bold text-white mt-1">{qualifiedLeads}</h3>
                  </div>
                  <div className="p-2 bg-emerald-600/10 rounded-lg text-emerald-500">
                    <Check size={18} />
                  </div>
                </div>
              </div>

              <div className="bg-dark-card border border-dark-border p-5 rounded-xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-20 h-20 bg-amber-600/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Pending HITL</p>
                    <h3 className="text-2xl font-bold text-white mt-1">{pendingApproval}</h3>
                  </div>
                  <div className="p-2 bg-amber-600/10 rounded-lg text-amber-500">
                    <AlertCircle size={18} />
                  </div>
                </div>
              </div>

              <div className="bg-dark-card border border-dark-border p-5 rounded-xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-20 h-20 bg-orange-600/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Token Usage</p>
                    <h3 className="text-2xl font-bold text-white mt-1">
                      {isRunning ? activeRunTokens.toLocaleString() : totalTokens.toLocaleString()}
                    </h3>
                    <p className="text-[9px] text-gray-500 mt-0.5">
                      {isRunning ? `Active Run` : `Platform Total`}
                    </p>
                  </div>
                  <div className="p-2 bg-orange-600/10 rounded-lg text-orange-500">
                    <Cpu size={18} />
                  </div>
                </div>
              </div>


              <div className="bg-dark-card border border-dark-border p-5 rounded-xl relative overflow-hidden transition-all duration-300 hover:-translate-y-1">
                <div className="absolute top-0 right-0 w-20 h-20 bg-amber-500/5 rounded-bl-full pointer-events-none"></div>
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">Est. Cost (USD)</p>
                    <h3 className="text-2xl font-bold text-white mt-1">
                      ${isRunning ? activeRunCost.toFixed(4) : totalCost.toFixed(4)}
                    </h3>
                    <p className="text-[9px] text-gray-500 mt-0.5">
                      {isRunning ? `Active Run` : `Platform Total`}
                    </p>
                  </div>
                  <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                    <DollarSign size={18} />
                  </div>
                </div>
              </div>
            </div>

            {/* Layout Grid: Companies & Live Log */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Companies Table list */}
              <div className="bg-dark-card border border-dark-border rounded-xl p-6 lg:col-span-2 space-y-4">
                <div className="flex justify-between items-center">
                  <h4 className="text-lg font-bold text-white">Discovered B2B Targets</h4>
                  <div className="flex items-center space-x-3">
                    <button 
                      onClick={fetchDashboardData} 
                      className="text-xs text-orange-500 hover:text-orange-400 font-semibold"
                    >
                      Refresh List
                    </button>
                    <a 
                      href={`http://localhost:8000/api/reports/csv${selectedWorkflowId ? `?workflow_id=${selectedWorkflowId}` : ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs bg-dark-border hover:bg-gray-700 text-white font-semibold px-2.5 py-1 rounded border border-dark-border transition-colors"
                    >
                      Export CSV
                    </a>
                    <a 
                      href={`http://localhost:8000/api/reports/json${selectedWorkflowId ? `?workflow_id=${selectedWorkflowId}` : ''}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs bg-dark-border hover:bg-gray-700 text-white font-semibold px-2.5 py-1 rounded border border-dark-border transition-colors"
                    >
                      Export JSON
                    </a>
                  </div>
                </div>
                
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-gray-400">
                    <thead className="bg-dark-bg/60 text-gray-300 border-b border-dark-border uppercase text-xs">
                      <tr>
                        <th className="py-3 px-4">Company</th>
                        <th className="py-3 px-4">Domain</th>
                        <th className="py-3 px-4">Location</th>
                        <th className="py-3 px-4">Score</th>
                        <th className="py-3 px-4 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-dark-border">
                      {companies.map(c => (
                        <tr key={c.id} className="hover:bg-dark-bg/40 transition-colors">
                          <td className="py-4 px-4 font-semibold text-white">{c.name}</td>
                          <td className="py-4 px-4">{c.domain}</td>
                          <td className="py-4 px-4 text-xs">{c.location}</td>
                          <td className="py-4 px-4">
                            <span className={`px-2 py-0.5 rounded text-xs font-bold ${
                              c.score >= 80 ? 'bg-emerald-500/10 text-emerald-400' : 'bg-red-500/10 text-red-400'
                            }`}>
                              {c.score}/100
                            </span>
                          </td>
                          <td className="py-4 px-4 text-center">
                            <span className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${
                              c.approval_status === 'approved' ? 'bg-emerald-500/20 text-emerald-400' :
                              c.approval_status === 'rejected' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'
                            }`}>
                              {c.approval_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Visual SVG Agent Execution Timeline */}
              <div className="bg-dark-card border border-dark-border rounded-xl p-6 space-y-6">
                <h4 className="text-lg font-bold text-white flex items-center space-x-2">
                  <Activity size={18} className="text-orange-500" />
                  <span>Agent Execution Timeline</span>
                </h4>
                
                <div className="relative pl-6 border-l border-dashed border-dark-border space-y-8 py-2 ml-3">
                  {agentStatuses.map((a, i) => {
                    const isRunning = a.status === 'running';
                    const isCompleted = a.status === 'completed';
                    const isWaiting = a.status === 'waiting';
                    
                    let glowClass = '';
                    let dotColor = 'bg-gray-700';
                    
                    if (isRunning) {
                      glowClass = 'animate-ping opacity-75';
                      dotColor = 'bg-green-500';
                    } else if (isCompleted) {
                      dotColor = 'bg-orange-500';
                    } else if (isWaiting) {
                      dotColor = 'bg-amber-500';
                    }
                    
                    return (
                      <div key={i} className="relative flex items-start space-x-4">
                        {/* Connecting node dot indicator */}
                        <div className="absolute -left-[30px] top-1.5 flex items-center justify-center">
                          {isRunning && <div className={`absolute w-3 h-3 rounded-full ${glowClass} ${dotColor}`}></div>}
                          <div className={`relative w-2 h-2 rounded-full ${dotColor} border border-dark-card`}></div>
                        </div>
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className={`text-sm font-semibold truncate ${isRunning ? 'text-green-400' : isCompleted ? 'text-orange-300' : 'text-gray-300'}`}>
                              {a.agent}
                            </span>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                              isRunning ? 'bg-green-500/10 text-green-400 animate-pulse' :
                              isCompleted ? 'bgorange-500/10 text-orange-400' :
                              isWaiting ? 'bg-amber-500/10 text-amber-400' : 'bg-gray-800 text-gray-500'
                            }`}>
                              {a.status}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 mt-1 leading-relaxed break-words">{a.message || 'Standby'}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* --- Tab 2: Create Workflow --- */}
        {activeTab === 'workflow' && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-8 max-w-3xl space-y-6">
            <h3 className="text-xl font-bold text-white">Configure New Discovery Campaign</h3>
            <p className="text-sm text-gray-400">Design the metadata-driven specifications that orchestrate target validation.</p>

            {/* AI Copilot Prompt Panel */}
            <div className="bg-dark-bg/60 border borderorange-500/20 p-5 rounded-xl space-y-3">
              <h4 className="text-sm font-bold text-orange-400 flex items-center space-x-2">
                <Sparkles size={16} />
                <span>AI Campaign Copilot</span>
              </h4>
              <p className="text-xs text-gray-400">Describe your campaign goals in plain English, and the platform will parse them into structured configuration filters.</p>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={copilotPrompt}
                  onChange={e => setCopilotPrompt(e.target.value)}
                  placeholder="e.g., Find Retail chains in California with over 50 employees using AWS who are currently hiring engineers"
                  className="flex-1 bg-dark-card border border-dark-border rounded-lg px-4 py-2.5 text-xs text-white focus:outline-none focus:border-orange-500"
                />
                <button
                  type="button"
                  onClick={handleParseCopilot}
                  disabled={isCopilotParsing}
                  className="bg-orange-600 hover:bg-orange-500 disabled:opacity-50 text-white font-bold py-2 px-4 rounded-lg text-xs transition-colors"
                >
                  {isCopilotParsing ? 'Parsing...' : 'Parse Campaign'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">Campaign Name</label>
                <input
                  type="text"
                  value={workflowName}
                  onChange={e => setWorkflowName(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">Business Domain</label>
                <select
                  value={businessDomain}
                  onChange={e => setBusinessDomain(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                >
                  <option value="SaaS">SaaS / Software</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Retail">Retail</option>
                  <option value="Energy">Energy</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">LLM Orchestrator Provider</label>
                <select
                  value={llmProvider}
                  onChange={e => setLlmProvider(e.target.value as any)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                >
                  <option value="gemini">Google Gemini 2.5 Flash (Recommended)</option>
                  <option value="openai">OpenAI GPT-4o-Mini</option>
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">ICP Minimum Revenue ($M)</label>
                <input
                  type="number"
                  value={minRevenue}
                  onChange={e => setMinRevenue(Number(e.target.value))}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">ICP Minimum Employees</label>
                <input
                  type="number"
                  value={minEmployees}
                  onChange={e => setMinEmployees(Number(e.target.value))}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">Target Region / Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={e => setLocation(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400">Target Tech Stack Keywords</label>
                <input
                  type="text"
                  value={targetTech}
                  onChange={e => setTargetTech(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:border-orange-500 text-white"
                  placeholder="e.g. AWS, React, Postgres"
                />
              </div>
            </div>

            {/* Checkboxes: Target Personas */}
            <div className="space-y-3">
              <label className="text-xs font-semibold uppercase text-gray-400 block">Target Personas</label>
              <div className="flex flex-wrap gap-3">
                {['CEO', 'CTO', 'VP Engineering', 'HR Director', 'Product Manager'].map(role => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => {
                      setSelectedPersonas(prev => 
                        prev.includes(role) ? prev.filter(r => r !== role) : [...prev, role]
                      )
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      selectedPersonas.includes(role)
                        ? 'bgorange-600/20 border-orange-500 text-orange-400'
                        : 'bg-dark-bg border-dark-border text-gray-400 hover:text-white'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
            </div>

            {/* Checkboxes: Triggers */}
            <div className="space-y-3">
              <label className="text-xs font-semibold uppercase text-gray-400 block">Business Triggers</label>
              <div className="flex flex-wrap gap-3">
                {['Recently funded', 'Hiring', 'Expansion', 'Acquisition', 'New product launch'].map(t => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      setSelectedTriggers(prev => 
                        prev.includes(t) ? prev.filter(tr => tr !== t) : [...prev, t]
                      )
                    }}
                    className={`px-4 py-2 rounded-lg text-xs font-semibold border transition-all ${
                      selectedTriggers.includes(t)
                        ? 'bgorange-600/20 border-orange-500 text-orange-400'
                        : 'bg-dark-bg border-dark-border text-gray-400 hover:text-white'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="pt-4 border-t border-dark-border flex space-x-4">
              <button
                type="button"
                onClick={handleCreateWorkflow}
                className="bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 px-6 rounded-lg text-sm flex items-center space-x-2 shadow-lg shadoworange-600/20"
              >
                <Save size={16} />
                <span>Save and Build Workflow Blueprint</span>
              </button>
            </div>
          </div>
        )}

        {/* --- Tab 3: Human Approval --- */}
        {activeTab === 'hitl' && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-6 space-y-6">
            <h3 className="text-xl font-bold text-white">Pending HITL Approval Queue</h3>
            <p className="text-sm text-gray-400">Review recommendations assembled by recommendation agent before exporting to CRM.</p>

            <div className="space-y-6">
              {companies.filter(c => c.is_qualified && c.approval_status === 'pending').map(c => (
                <div key={c.id} className="border border-dark-border rounded-xl bg-dark-bg/30 p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="text-lg font-bold text-white">{c.name}</h4>
                      <p className="text-xs text-gray-400">{c.industry} · {c.location} · {c.employees} employees · ${c.revenue}M Revenue</p>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-400 text-xs font-bold px-3 py-1 rounded">
                      ICP Match: {c.score}%
                    </span>
                  </div>

                  {/* Recommendation action and notes */}
                  <div className="bg-dark-card/50 border border-dark-border/80 rounded-lg p-4 space-y-2">
                    <p className="text-xs font-bold text-orange-500 uppercase tracking-wider">Recommended Next Action</p>
                    {editingCompanyId === c.id ? (
                      <div className="space-y-3">
                        <input
                          type="text"
                          value={editedAction}
                          onChange={e => setEditedAction(e.target.value)}
                          className="w-full bg-dark-bg border border-dark-border rounded px-3 py-1.5 text-sm text-white"
                        />
                        <textarea
                          value={editedNotes}
                          onChange={e => setEditedNotes(e.target.value)}
                          className="w-full bg-dark-bg border border-dark-border rounded px-3 py-1.5 text-sm text-white h-20"
                        />
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-white">{c.recommendations[0]?.action}</p>
                        <p className="text-xs text-gray-400 leading-relaxed">{c.recommendations[0]?.notes}</p>
                      </>
                    )}
                  </div>

                  {/* Decision Maker Contact Section */}
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">Decision Maker Found</p>
                    {c.contacts.map((con, index) => (
                      <div key={index} className="flex flex-wrap gap-4 text-xs text-gray-400 bg-dark-bg/60 px-4 py-3 rounded-lg border border-dark-border/40">
                        <div><strong className="text-gray-300">Name:</strong> {con.name}</div>
                        <div><strong className="text-gray-300">Role:</strong> {con.role}</div>
                        <div><strong className="text-gray-300">Email:</strong> {con.email}</div>
                        <div><strong className="text-gray-300">Phone:</strong> {con.phone}</div>
                        <div><strong className="text-gray-300">LinkedIn:</strong> <span className="text-orange-400 underline cursor-pointer">{con.linkedin}</span></div>
                      </div>
                    ))}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-3 pt-2">
                    {editingCompanyId === c.id ? (
                      <button
                        onClick={() => saveEdit(c.id)}
                        className="bg-orange-600 hover:bg-orange-500 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center space-x-1.5"
                      >
                        <Save size={14} />
                        <span>Save Edit</span>
                      </button>
                    ) : (
                      <button
                        onClick={() => startEdit(c)}
                        className="bg-dark-border hover:bg-gray-700 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center space-x-1.5"
                      >
                        <Edit2 size={14} />
                        <span>Edit Recommendation</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleApprove(c.id)}
                      className="bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center space-x-1.5"
                    >
                      <Check size={14} />
                      <span>Approve</span>
                    </button>
                    <button
                      onClick={() => handleReject(c.id)}
                      className="bg-red-600 hover:bg-red-500 text-white text-xs font-bold py-2 px-4 rounded-lg flex items-center space-x-1.5"
                    >
                      <X size={14} />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              ))}

              {companies.filter(c => c.is_qualified && c.approval_status === 'pending').length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <Check size={48} className="mx-auto mb-3 text-emerald-500" />
                  <p>All qualified leads approved! Queue is currently empty.</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* --- Tab 4: Monitoring --- */}
        {activeTab === 'monitoring' && (
          <div className="space-y-6">
            {/* Live trace terminal console */}
            <div className="bg-dark-card border border-dark-border rounded-xl p-6 space-y-4">
              <h3 className="text-lg font-bold text-white flex items-center space-x-2">
                <Terminal size={18} className="text-orange-500" />
                <span>Execution Timeline Logs</span>
              </h3>
              
              <div className="bg-black/40 border border-dark-border/80 rounded-lg p-4 font-mono text-xs text-green-400 space-y-2 h-96 overflow-y-auto">
                {runLogs.map((log, i) => (
                  <div key={i} className="flex space-x-2 leading-relaxed">
                    <span className="text-gray-500">[{log.timestamp}]</span>
                    <span className="text-orange-400 font-bold">{log.agent_name}:</span>
                    <span className="text-gray-300">{log.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* --- Tab 5: Admin Panel --- */}
        {activeTab === 'admin' && (
          <div className="bg-dark-card border border-dark-border rounded-xl p-8 max-w-3xl space-y-6">
            <h3 className="text-xl font-bold text-white">Agent Framework Settings</h3>
            <p className="text-sm text-gray-400">Modify LLM instruction blueprints and configure API keys for external services.</p>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400 block">Planner Agent Prompt Template</label>
                <textarea
                  value={plannerPrompt}
                  onChange={e => setPlannerPrompt(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm font-mono text-gray-300 focus:outline-none focus:border-orange-500 h-24"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-semibold uppercase text-gray-400 block">Discovery Agent Prompt Template</label>
                <textarea
                  value={discoveryPrompt}
                  onChange={e => setDiscoveryPrompt(e.target.value)}
                  className="w-full bg-dark-bg border border-dark-border rounded-lg px-4 py-2.5 text-sm font-mono text-gray-300 focus:outline-none focus:border-orange-500 h-24"
                />
              </div>

              {/* Mock tool switches */}
              <div className="space-y-3">
                <label className="text-xs font-semibold uppercase text-gray-400 block">Enabled Extensible Tools</label>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {['Google Search (SerpAPI)', 'NewsAPI Scraper', 'Hunter.io (Email Verifier)', 'LinkedIn Search API'].map(tool => (
                    <div key={tool} className="flex items-center space-x-3 bg-dark-bg border border-dark-border p-3 rounded-lg">
                      <input type="checkbox" defaultChecked className="rounded border-dark-border bg-dark-card text-orange-500 focus:ring-0" />
                      <span className="text-xs text-gray-300">{tool}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-dark-border">
              <button
                type="button"
                className="bg-orange-600 hover:bg-orange-500 text-white font-bold py-2.5 px-6 rounded-lg text-sm flex items-center space-x-1.5"
              >
                <Save size={16} />
                <span>Save Prompts</span>
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
