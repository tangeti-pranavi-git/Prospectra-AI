from sqlalchemy import Column, Integer, String, Boolean, JSON, DateTime, ForeignKey, Float
from sqlalchemy.orm import relationship
import datetime
from database.db import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    role = Column(String, default="user") # admin, user
    is_active = Column(Boolean, default=True)

class Workflow(Base):
    __tablename__ = "workflows"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=True)
    domain = Column(String, nullable=False) # e.g. Healthcare, SaaS, Retail, Energy
    
    # Configuration fields stored as JSON structures
    # icp_criteria: {revenue_min, employees_min, locations: [], technologies: []}
    icp_criteria = Column(JSON, nullable=True)
    # personas: [{role_title: str, seniorities: []}]
    personas = Column(JSON, nullable=True)
    # triggers: [str] (e.g. Recently funded, hiring)
    triggers = Column(JSON, nullable=True)
    
    is_active = Column(Boolean, default=True)
    llm_provider = Column(String, default="gemini") # "gemini" or "openai"
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    runs = relationship("ProjectRun", back_populates="workflow")

class ProjectRun(Base):
    __tablename__ = "project_runs"
    
    id = Column(Integer, primary_key=True, index=True)
    workflow_id = Column(Integer, ForeignKey("workflows.id"), nullable=False)
    status = Column(String, default="pending") # pending, running, hitl, completed, failed
    token_usage = Column(Integer, default=0)
    estimated_cost = Column(Float, default=0.0)
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    workflow = relationship("Workflow", back_populates="runs")
    companies = relationship("Company", back_populates="run", cascade="all, delete-orphan")
    agent_logs = relationship("AgentLog", back_populates="run", cascade="all, delete-orphan")

class Company(Base):
    __tablename__ = "companies"
    
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("project_runs.id"), nullable=False)
    name = Column(String, index=True, nullable=False)
    domain = Column(String, nullable=True) # Website domain
    industry = Column(String, nullable=True)
    revenue = Column(Float, nullable=True)
    employees = Column(Integer, nullable=True)
    location = Column(String, nullable=True)
    tech_stack = Column(JSON, nullable=True) # list of tech
    funding = Column(String, nullable=True)
    news = Column(JSON, nullable=True) # recent news articles
    score = Column(Float, default=0.0)
    is_qualified = Column(Boolean, default=False)
    
    # HITL columns
    approval_status = Column(String, default="pending") # pending, approved, rejected
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    run = relationship("ProjectRun", back_populates="companies")
    contacts = relationship("Contact", back_populates="company", cascade="all, delete-orphan")
    recommendations = relationship("Recommendation", back_populates="company", cascade="all, delete-orphan")

class Contact(Base):
    __tablename__ = "contacts"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    name = Column(String, nullable=False)
    role = Column(String, nullable=False)
    email = Column(String, nullable=True)
    phone = Column(String, nullable=True)
    linkedin = Column(String, nullable=True)
    confidence_score = Column(Float, default=0.0)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    company = relationship("Company", back_populates="contacts")

class Recommendation(Base):
    __tablename__ = "recommendations"
    
    id = Column(Integer, primary_key=True, index=True)
    company_id = Column(Integer, ForeignKey("companies.id"), nullable=False)
    matches_icp_score = Column(Float, default=0.0)
    decision_maker_name = Column(String, nullable=True)
    action = Column(String, nullable=False) # e.g. "Schedule Product Demo"
    priority = Column(String, default="Medium") # High, Medium, Low
    status = Column(String, default="pending") # pending, approved, rejected
    notes = Column(String, nullable=True)
    
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    company = relationship("Company", back_populates="recommendations")

class AgentLog(Base):
    __tablename__ = "agent_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    run_id = Column(Integer, ForeignKey("project_runs.id"), nullable=False)
    agent_name = Column(String, nullable=False) # Planner, Discovery, Matcher, etc.
    status = Column(String, nullable=False) # idle, running, completed, waiting
    message = Column(String, nullable=True)
    timestamp = Column(DateTime, default=datetime.datetime.utcnow)
    
    run = relationship("ProjectRun", back_populates="agent_logs")
