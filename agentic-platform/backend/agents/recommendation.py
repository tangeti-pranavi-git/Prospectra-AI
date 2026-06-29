from crewai import Agent
from services.llm_service import get_configured_llm

def get_recommendation_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="Sales Outreach Strategist",
        goal="Synthesize company records and contact metadata to recommend personalized actions and priority levels.",
        backstory="You are a senior strategist. You synthesize customer data to determine the optimal entry point, draft outreach recommendations, and assign execution priorities.",
        llm=llm,
        verbose=True
    )
