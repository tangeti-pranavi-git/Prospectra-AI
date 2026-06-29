from crewai import Agent
from services.llm_service import get_configured_llm
from tools.crew_tools import email_finder_tool, linkedin_lookup_tool

def get_contacts_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="Executive Finder and Contact Resolver",
        goal="Identify key decision makers corresponding to configured personas and resolve verified contact channels (Email, LinkedIn).",
        backstory="You are a seasoned corporate researcher and headhunter. You search for executives matching target personas, find their verified contact details, and calculate confidence ratings.",
        tools=[email_finder_tool, linkedin_lookup_tool],
        llm=llm,
        verbose=True
    )
