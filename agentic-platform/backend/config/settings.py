import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Prospectra AI Backend"
    DATABASE_URL: str = "sqlite:///./agentic_platform.db"
    
    # API Keys for agents
    OPENAI_API_KEY: str = ""
    GEMINI_API_KEY: str = ""
    SERPAPI_API_KEY: str = ""
    NEWS_API_KEY: str = ""
    HUNTER_API_KEY: str = ""
    LINKEDIN_API_KEY: str = ""
    APOLLO_API_KEY: str = ""
    COMPANIES_API_KEY: str = ""

    
    # Optional services
    REDIS_URL: str = ""
    
    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
