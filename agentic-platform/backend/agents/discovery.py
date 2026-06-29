from crewai import Agent
from services.llm_service import get_configured_llm
from tools.crew_tools import google_search_tool

def get_discovery_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="Lead Discovery Specialist",
        goal="Search the web and locate active business entities matching business triggers in the specified domain.",
        backstory="You are an expert market analyst with a talent for finding companies undergoing changes (funding, hiring, growth) using public search tools.",
        tools=[google_search_tool],
        llm=llm,
        verbose=True
    )
