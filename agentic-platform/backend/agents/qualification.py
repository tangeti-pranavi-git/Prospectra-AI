from crewai import Agent
from services.llm_service import get_configured_llm

def get_qualification_agent(provider: str = None) -> Agent:
    llm = get_configured_llm(provider)
    return Agent(
        role="ICP Qualification Assessor",
        goal="Score targets against the configured Ideal Customer Profile criteria and filter qualified candidates.",
        backstory="You are a strict data analyst. You review raw profile metadata, matching revenue, employee count, and technology keywords, and output structured scores.",
        llm=llm,
        verbose=True
    )
