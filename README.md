# Prospectra AI: B2B Agentic AI Customer Discovery Platform

**Prospectra AI** is a production-grade B2B Customer Discovery and Outbound Sales Campaign automation platform built using the **CrewAI Flow framework, FastAPI, and React**. It orchestrates a cooperative team of AI agents to monitor market triggers, qualify leads against target ICP guidelines, enrich target company profiles, resolve direct decision-makers' contact details, and draft personalized outreach strategies.

---

## 1. Prototype Sections Overview

The frontend interface is divided into functional tabs designed for a seamless Sales Rep experience:

### A. Dashboard
*   **KPI Highlight Cards**: Real-time counter of total discovered targets, qualified leads, pending reviews, tokens consumed, and accumulated API execution cost.
*   **Visual SVG Execution Timeline**: An interactive, pulsing node connector showing the active agent’s state (`idle` $\rightarrow$ `running` $\rightarrow$ `completed` $\rightarrow$ `waiting`).
*   **Lead CRM Table**: Displays candidate names, website domains, target industries, headquarters locations, and qualification match scores.
*   **CSV/JSON Exports**: Dual export buttons to immediately download reports containing verified contact and recommendation data.

### B. Human Approval Queue (HITL)
*   **Lead Cards Review**: Lists all prospects qualified by the ICP Assessor agent.
*   **Edit Recommendation Modal**: Allows sales reps to change the decision-maker's contact details (emails, phone numbers, social URLs), modify target outreach playbooks, adjust priority tiers, or append custom notes.
*   **Approve/Reject Triggers**: Approving a card immediately logs positive feedback to trigger database few-shot learning for future campaign runs.

### C. Create Campaign (AI Copilot)
*   **AI Campaign Copilot**: A natural language input field (e.g. *"Find retail companies with over $100M revenue hiring AI developers"*). Clicking "Parse Campaign" calls the LLM to auto-populate all criteria.
*   **ICP Criteria Panel**: Configure parameters like minimum annual revenue, employee counts, target geographies, and technology stacks.
*   **Personas & Triggers**: Define executive personas (e.g., CTO, CEO) and market events (e.g., recently funded, expanding teams).

### D. Agent Status Log
*   **Terminal Emulator**: A live log aggregator displaying log messages and timestamps from the background Python workers as they query APIs and execute model calls.

---

## 2. Platform Architecture & Backend Implementation

The backend is built as an asynchronous service powered by **FastAPI, SQLAlchemy, and SQLite**:

```
[React Stark-Orange UI] <----> [FastAPI Gateway] <----> [SQLAlchemy ORM] <----> [SQLite DB]
                                      |
                              [Background Threads]
                                      |
                          [CrewAI Flow State Machine]
                                      |
                      [Agents: Discovery -> ICP -> Resolve]
                                      |
                      [External APIs: SerpAPI / Apollo / TCA]
```

### A. Data Schema (`backend/database/models.py`)
*   `Workflow`: Stores campaign blueprints (ICP requirements, personas, provider preferences).
*   `ProjectRun`: Tracks run metadata, statuses (`running`, `hitl`, `completed`), token counters, and cost fields.
*   `Company`: Retains company name, domain, industry, location, score, and approval statuses.
*   `Contact`: Holds resolved executive details (name, title, email, phone number, LinkedIn URL).
*   `Recommendation`: Retains generated action plan, priorities, and CRM notes.

### B. Agentic Pipeline Orchestration (`backend/flows/main_flow.py`)
The pipeline runs inside a Pydantic-state-managed machine (`B2BDiscoveryFlow`):
1.  **Planner Agent**: Compiles campaign requirements, LLM preferences, and sets the active run state.
2.  **Discovery Agent**: Triggers web lookups based on intent keywords.
3.  **ICP Assessor Agent**: Evaluates company profiles against constraints. Integrates a **Few-Shot Prompt Feedback Loop** that retrieves past approved/rejected companies and appends them to system instructions, teaching the model to refine qualification logic.
4.  **Profile Enricher Agent**: Fetches corporate developments and recent press announcements.
5.  **Contact Resolver Agent**: Matches executive personnel, obtaining verified email and phone details.
6.  **Outreach Strategist Agent**: Drafts entries, priorities, and personal pitch guides.

---

## 3. External API Integrations & Resiliency

To run completely live, Prospectra AI integrates with real-world business databases:

*   **Google Search (SerpAPI)**: Used to search the live web index for target companies matching triggers and find decision-maker name listings.
*   **The Companies API**: Enriches company records with official registration details, actual headquarters addresses, exact employee ranges, financials, and taglines.
*   **Apollo.io matching API**: Queries the `/v1/people/match` endpoint to fetch verified professional emails, direct phone numbers, and LinkedIn URLs for matching personnel.
*   **Hunter.io API**: Integrates as a fallback email guessing engine if Apollo cannot resolve a match.
*   **NewsAPI**: Pulls recent corporate articles about qualified company names.
*   **Dual LLM Router**: Routes requests to Gemini `2.5-flash` or OpenAI `gpt-4o-mini`. Features an **automatic 429 quota failover**: if Gemini hits free-tier rate limits, it automatically fails over to OpenAI. If both are rate-limited, it serves template mocks to guarantee 100% demo uptime.

---

## 4. How to Set Up & Run the Prototype

### Prerequisites
*   Python 3.10+
*   Node.js 18+

### Step 1: Clone and Configure Environment
Create a `.env` file inside `backend/` and configure your API keys:
```env
DATABASE_URL=sqlite:///./agentic_platform.db
GEMINI_API_KEY=your_gemini_key
OPENAI_API_KEY=your_openai_key
SERPAPI_API_KEY=your_serpapi_key
NEWS_API_KEY=your_newsapi_key
APOLLO_API_KEY=your_apollo_key
COMPANIES_API_KEY=your_companies_api_key
```

### Step 2: Start Backend Server
```bash
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

### Step 3: Start Frontend Client
```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173/](http://localhost:5173/) in your browser to interact with Prospectra AI.
