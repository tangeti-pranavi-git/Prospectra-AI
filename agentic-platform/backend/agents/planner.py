from crewai import Agent
from services.llm_service import get_configured_llm

def get_planner_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="Orchestration Architect",
        goal="Analyze workflow parameters and plan scheduling priorities across specialized sub-agents.",
        backstory="You are a principal architect. You review high-level business goals and coordinate the execution order of sub-agents to achieve maximum efficiency.",
        llm=llm,
        verbose=True
    )
