from crewai import Agent
from services.llm_service import get_configured_llm
from tools.crew_tools import news_scraper_tool

def get_enrichment_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="Company Profile Enricher",
        goal="Gather news, announcements, and descriptive growth metrics to enrich qualified company profiles.",
        backstory="You are an investigative business reporter. You cross-reference company announcements, press releases, and industry news to add context to qualified lead candidates.",
        tools=[news_scraper_tool],
        llm=llm,
        verbose=True
    )
