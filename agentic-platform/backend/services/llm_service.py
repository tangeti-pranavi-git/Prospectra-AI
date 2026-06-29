from crewai import LLM
from config.settings import settings
import logging

logger = logging.getLogger("platform.services.llm")

def get_configured_llm(provider: str = None) -> LLM:
    """Instantiate and return a CrewAI LLM wrapper based on configured keys."""
    # Determine provider automatically if not specified
    if not provider:
        if settings.GEMINI_API_KEY:
            provider = "gemini"
        elif settings.OPENAI_API_KEY:
            provider = "openai"
        else:
            provider = "mock"
            
    if provider == "gemini" and settings.GEMINI_API_KEY:
        logger.info("Using Gemini model for agent execution.")
        # Ensure we clean whitespace from key if any
        key = settings.GEMINI_API_KEY.strip()
        return LLM(
            model="gemini/gemini-1.5-flash",
            api_key=key,
            temperature=0.2
        )
    elif provider == "openai" and settings.OPENAI_API_KEY:
        logger.info("Using OpenAI model for agent execution.")
        key = settings.OPENAI_API_KEY.strip()
        return LLM(
            model="openai/gpt-4o-mini",
            api_key=key,
            temperature=0.2
        )
    
    # Fallback/Mock LLM or standard warning
    logger.warning("No valid API keys configured. Using OpenAI GPT-4o-mini default (which may fail without key).")
    return LLM(
        model="openai/gpt-4o-mini",
        temperature=0.2
    )
