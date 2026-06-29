from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import uvicorn
import logging
import csv
import json
from io import StringIO
from typing import List, Dict, Any

from config.settings import settings
from database.db import engine, get_db, Base, SessionLocal
from database import models
from flows.main_flow import B2BDiscoveryFlow

# Setup logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("platform.api")

# Auto-create tables for development/demo ease
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title=settings.PROJECT_NAME,
    description="Agentic AI Platform B2B Customer Discovery Orchestrator",
    version="1.0.0"
)

# Enable CORS for React frontend (default local port is 5173)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For demo ease. Can be restricted in prod.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def seed_database():
    db = SessionLocal()
    try:
        # Pre-seed default workflows if none exist
        if db.query(models.Workflow).count() == 0:
            templates = [
                models.Workflow(
                    name="SaaS Lead Discovery & Scoring",
                    description="Automatically search and score B2B companies looking for software modernization solutions.",
                    domain="SaaS",
                    llm_provider="gemini",
                    icp_criteria={
                        "revenue_min": 50.0,
                        "employees_min": 200,
                        "location": "US"
                    },
                    personas=["CTO", "VP Engineering", "CEO"],
                    triggers=["Recently funded", "Hiring"]
                ),
                models.Workflow(
                    name="Healthcare Modernization Finder",
                    description="Find US-based healthcare providers and medical groups upgrading clinical software.",
                    domain="Healthcare",
                    llm_provider="gemini",
                    icp_criteria={
                        "revenue_min": 20.0,
                        "employees_min": 100,
                        "location": "US"
                    },
                    personas=["Chief Medical Officer", "VP Engineering", "HR Director"],
                    triggers=["New product launch", "Expansion"]
                ),
                models.Workflow(
                    name="Retail Digital Transformation Finder",
                    description="Identify retail chains scaling up e-commerce infrastructure and AI personalization platforms.",
                    domain="Retail",
                    llm_provider="openai",
                    icp_criteria={
                        "revenue_min": 10.0,
                        "employees_min": 50,
                        "location": "California, US"
                    },
                    personas=["CTO", "Product Manager", "CEO"],
                    triggers=["Hiring", "Expansion"]
                )
            ]
            db.add_all(templates)
            db.commit()
    except Exception as e:
        logger.error(f"Error seeding database: {e}")
    finally:
        db.close()

@app.get("/")
def read_root():
    return {"message": "Welcome to the Agentic AI Platform Backend!"}

# --- Dashboard API ---
@app.get("/api/dashboard")
def get_dashboard_metrics(db: Session = Depends(get_db)):
    # Calculate aggregate numbers
    total_companies = db.query(models.Company).count()
    qualified_leads = db.query(models.Company).filter(models.Company.is_qualified == True).count()
    pending_approval = db.query(models.Company).filter(models.Company.approval_status == "pending").count()
    
    # Cost & Token tracking aggregates
    runs = db.query(models.ProjectRun).all()
    total_tokens = sum(r.token_usage or 0 for r in runs)
    total_cost = sum(r.estimated_cost or 0.0 for r in runs)
    
    # Active/running agents status overview (mock representation for now)
    agent_status = [
        {"agent": "Planner", "status": "idle"},
        {"agent": "Discovery", "status": "idle"},
        {"agent": "Qualification", "status": "idle"},
        {"agent": "Decision Maker", "status": "idle"},
        {"agent": "Recommendation", "status": "idle"}
    ]
    
    return {
        "total_companies_found": total_companies,
        "qualified_leads": qualified_leads,
        "pending_approval": pending_approval,
        "agent_status": agent_status,
        "total_token_usage": total_tokens,
        "total_estimated_cost": round(total_cost, 4)
    }

# --- Workflows API ---
@app.post("/api/workflows")
def create_workflow(payload: Dict[str, Any], db: Session = Depends(get_db)):
    new_wf = models.Workflow(
        name=payload.get("name", "New Workflow"),
        description=payload.get("description", ""),
        domain=payload.get("domain", "SaaS"),
        llm_provider=payload.get("llm_provider", "gemini"),
        icp_criteria=payload.get("icp_criteria", {}),
        personas=payload.get("personas", []),
        triggers=payload.get("triggers", [])
    )
    db.add(new_wf)
    db.commit()
    db.refresh(new_wf)
    return new_wf

@app.post("/api/workflows/generate-nl")
def generate_workflow_from_natural_language(payload: Dict[str, Any]):
    prompt_text = payload.get("prompt", "")
    if not prompt_text:
        raise HTTPException(status_code=400, detail="Prompt is required")
        
    from flows.main_flow import call_llm, clean_json_text
    
    prompt = f"""
You are a campaign planning assistant for B2B Customer Discovery.
Analyze the user's campaign description and generate a valid JSON object matching this schema:
{{
  "name": "Campaign Name (short and descriptive)",
  "domain": "One of: 'SaaS', 'Healthcare', 'Retail', 'Energy'",
  "llm_provider": "One of: 'gemini', 'openai'",
  "icp_criteria": {{
    "revenue_min": float (minimum revenue in millions USD, default 10.0),
    "employees_min": int (minimum employees, default 50),
    "location": "location filter, e.g. 'US' or 'California, US'",
    "technologies": ["list", "of", "technologies", "mentioned"]
  }},
  "personas": ["list", "of", "target", "personas", "e.g.", "CTO", "CEO"],
  "triggers": ["list", "of", "business", "triggers", "mentioned", "e.g.", "Hiring", "Recently funded"]
}}

User description: "{prompt_text}"

Return ONLY valid JSON. Do not include markdown code block syntax.
"""
    try:
        response = call_llm(prompt, provider="gemini")
        cleaned = clean_json_text(response)
        parsed = json.loads(cleaned)
        return parsed
    except Exception as e:
        logger.error(f"Error parsing campaign description: {e}")
        return {
            "name": "AI Generated Campaign",
            "domain": "SaaS",
            "llm_provider": "gemini",
            "icp_criteria": {
                "revenue_min": 10.0,
                "employees_min": 50,
                "location": "US",
                "technologies": []
            },
            "personas": ["CTO"],
            "triggers": ["Hiring"]
        }

@app.get("/api/workflows")
def get_workflows(db: Session = Depends(get_db)):
    return db.query(models.Workflow).all()

# Background flow execution helper
def run_flow_task(workflow_id: int, run_id: int):
    try:
        flow = B2BDiscoveryFlow()
        flow.state.workflow_id = workflow_id
        flow.state.run_id = run_id
        flow.kickoff()
    except Exception as e:
        logger.error(f"Error executing flow task: {e}")

# --- Planner / Executions API ---
@app.post("/api/planner/kickoff")
def kickoff_workflow(payload: Dict[str, Any], background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    workflow_id = payload.get("workflow_id")
    workflow = db.query(models.Workflow).filter(models.Workflow.id == workflow_id).first()
    if not workflow:
        raise HTTPException(status_code=404, detail="Workflow not found")
    
    # Create a new run
    run = models.ProjectRun(workflow_id=workflow.id, status="running")
    db.add(run)
    db.commit()
    db.refresh(run)
    
    # Add initial agent logs
    log = models.AgentLog(run_id=run.id, agent_name="Planner", status="running", message="Initializing planner flow...")
    db.add(log)
    db.commit()
    
    # Enqueue background execution task
    background_tasks.add_task(run_flow_task, workflow.id, run.id)
    
    return {"run_id": run.id, "status": run.status}

@app.get("/api/runs/{run_id}/status")
def get_run_status(run_id: int, db: Session = Depends(get_db)):
    run = db.query(models.ProjectRun).filter(models.ProjectRun.id == run_id).first()
    if not run:
        raise HTTPException(status_code=404, detail="Run not found")
    
    logs = db.query(models.AgentLog).filter(models.AgentLog.run_id == run_id).all()
    companies = db.query(models.Company).filter(models.Company.run_id == run_id).all()
    
    return {
        "run_id": run.id,
        "status": run.status,
        "token_usage": run.token_usage or 0,
        "estimated_cost": round(run.estimated_cost or 0.0, 4),
        "logs": [{"agent_name": l.agent_name, "status": l.status, "message": l.message, "timestamp": l.timestamp} for l in logs],
        "companies": [{"id": c.id, "name": c.name, "score": c.score, "is_qualified": c.is_qualified, "approval_status": c.approval_status} for c in companies]
    }

# --- Human-in-the-Loop Approval API ---
@app.post("/api/approve")
def approve_recommendation(payload: Dict[str, Any], db: Session = Depends(get_db)):
    company_id = payload.get("company_id")
    action = payload.get("action")  # "approve" or "reject"
    notes = payload.get("notes", "")
    
    company = db.query(models.Company).filter(models.Company.id == company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    
    company.approval_status = "approved" if action == "approve" else "rejected"
    
    # Add or update recommendation record
    rec = db.query(models.Recommendation).filter(models.Recommendation.company_id == company_id).first()
    if rec:
        rec.status = company.approval_status
        if notes:
            rec.notes = notes
    else:
        new_rec = models.Recommendation(
            company_id=company_id,
            matches_icp_score=company.score,
            action=payload.get("recommended_action", "Contact"),
            priority=payload.get("priority", "Medium"),
            status=company.approval_status,
            notes=notes
        )
        db.add(new_rec)
        
    db.commit()
    return {"status": "success", "company_id": company_id, "approval_status": company.approval_status}

# --- Companies & Contacts API ---
def get_effective_run(workflow_id: int, db: Session):
    """Finds the latest run. If it is active and has 0 companies, falls back to the previous run that has data."""
    q = db.query(models.ProjectRun)
    if workflow_id:
        q = q.filter(models.ProjectRun.workflow_id == workflow_id)
    latest_run = q.order_by(models.ProjectRun.id.desc()).first()
    
    if latest_run:
        # Check if the latest run has any companies
        count = db.query(models.Company).filter(models.Company.run_id == latest_run.id).count()
        if count > 0:
            return latest_run
            
        # Try to find the previous run that contains companies
        q_prev = db.query(models.ProjectRun)
        if workflow_id:
            q_prev = q_prev.filter(models.ProjectRun.workflow_id == workflow_id)
        prev_runs = q_prev.filter(models.ProjectRun.id < latest_run.id).order_by(models.ProjectRun.id.desc()).all()
        for r in prev_runs:
            c_count = db.query(models.Company).filter(models.Company.run_id == r.id).count()
            if c_count > 0:
                return r
    return latest_run

@app.get("/api/companies")
def get_companies(workflow_id: int = None, db: Session = Depends(get_db)):
    effective_run = get_effective_run(workflow_id, db)
    if effective_run:
        companies = db.query(models.Company).filter(models.Company.run_id == effective_run.id).all()
    else:
        companies = []
            
    result = []
    for c in companies:
        contacts = db.query(models.Contact).filter(models.Contact.company_id == c.id).all()
        recs = db.query(models.Recommendation).filter(models.Recommendation.company_id == c.id).all()
        result.append({
            "id": c.id,
            "name": c.name,
            "domain": c.domain,
            "industry": c.industry,
            "revenue": c.revenue,
            "employees": c.employees,
            "location": c.location,
            "score": c.score,
            "is_qualified": c.is_qualified,
            "approval_status": c.approval_status,
            "contacts": [{"name": con.name, "role": con.role, "email": con.email, "phone": con.phone, "linkedin": con.linkedin} for con in contacts],
            "recommendations": [{"action": r.action, "priority": r.priority, "status": r.status, "notes": r.notes} for r in recs]
        })
    return result

# --- Reports API ---
@app.get("/api/reports/csv")
def export_csv(workflow_id: int = None, db: Session = Depends(get_db)):
    effective_run = get_effective_run(workflow_id, db)
    if effective_run:
        companies = db.query(models.Company).filter(models.Company.run_id == effective_run.id).all()
    else:
        companies = []
    
    output = StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "Company Name", "Domain", "Industry", "Location", "Revenue ($M)", 
        "Employees", "ICP Score", "Status", "Decision Maker", "Role", "Email", "LinkedIn", "Outreach Action", "Notes"
    ])
    
    for c in companies:
        contacts = db.query(models.Contact).filter(models.Contact.company_id == c.id).all()
        recs = db.query(models.Recommendation).filter(models.Recommendation.company_id == c.id).all()
        
        contact_name = contacts[0].name if contacts else ""
        contact_role = contacts[0].role if contacts else ""
        contact_email = contacts[0].email if contacts else ""
        contact_linkedin = contacts[0].linkedin if contacts else ""
        
        rec_action = recs[0].action if recs else ""
        rec_notes = recs[0].notes if recs else ""
        
        writer.writerow([
            c.name, c.domain, c.industry, c.location, c.revenue, 
            c.employees, c.score, c.approval_status, contact_name, contact_role, contact_email, contact_linkedin, rec_action, rec_notes
        ])
        
    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=b2b_leads_report.csv"}
    )

@app.get("/api/reports/json")
def export_json(workflow_id: int = None, db: Session = Depends(get_db)):
    effective_run = get_effective_run(workflow_id, db)
    if effective_run:
        companies = db.query(models.Company).filter(models.Company.run_id == effective_run.id).all()
    else:
        companies = []

            
    result = []
    for c in companies:
        contacts = db.query(models.Contact).filter(models.Contact.company_id == c.id).all()
        recs = db.query(models.Recommendation).filter(models.Recommendation.company_id == c.id).all()
        result.append({
            "name": c.name,
            "domain": c.domain,
            "industry": c.industry,
            "revenue": c.revenue,
            "employees": c.employees,
            "location": c.location,
            "score": c.score,
            "approval_status": c.approval_status,
            "contacts": [{"name": con.name, "role": con.role, "email": con.email, "phone": con.phone, "linkedin": con.linkedin} for con in contacts],
            "recommendations": [{"action": r.action, "priority": r.priority, "status": r.status, "notes": r.notes} for r in recs]
        })
    return result

if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
