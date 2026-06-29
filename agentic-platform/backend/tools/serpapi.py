import requests
import logging
from config.settings import settings

logger = logging.getLogger("platform.tools.serpapi")

def search_google(query: str) -> list:
    """Search Google using SerpAPI. Falls back to mock results if API key is not configured."""
    if not settings.SERPAPI_API_KEY:
        logger.warning("SerpAPI key not configured, returning mock search results.")
        return get_mock_search_results(query)
    
    url = "https://serpapi.com/search"
    params = {
        "engine": "google",
        "q": query,
        "api_key": settings.SERPAPI_API_KEY
    }
    
    try:
        response = requests.get(url, params=params, timeout=10)
        if response.status_code == 200:
            data = response.json()
            results = []
            # Extract organic results
            for result in data.get("organic_results", []):
                results.append({
                    "title": result.get("title"),
                    "link": result.get("link"),
                    "snippet": result.get("snippet")
                })
            return results
        else:
            logger.error(f"SerpAPI returned status code {response.status_code}: {response.text}")
    except Exception as e:
        logger.error(f"Error querying SerpAPI: {e}")
        
    return get_mock_search_results(query)

def get_mock_search_results(query: str) -> list:
    """Mock search results based on the search query."""
    q_lower = query.lower()
    
    if "healthcare" in q_lower:
        return [
            {
                "title": "Medvantage Health Systems - Enterprise Medical Software Solutions",
                "link": "https://medvantagehealth.com",
                "snippet": "Medvantage Health provides comprehensive software solutions for large healthcare networks. Headquartered in New York, with 1200 employees, generating $150M ARR. Leveraging AWS, React and python."
            },
            {
                "title": "Careflow Digital Inc - Modernizing Healthcare Workflow Automation",
                "link": "https://careflowdigital.io",
                "snippet": "Careflow Digital is an emerging SaaS platform for automating doctor-patient routing. Based in Chicago, US. Recently announced Series B of $15M, currently expanding tech team."
            }
        ]
    elif "retail" in q_lower:
        return [
            {
                "title": "CartStream Systems - High-volume E-commerce Orchestration",
                "link": "https://cartstream.io",
                "snippet": "CartStream Systems offers headless commerce and inventory tracking for large retail chains. Revenue over $80M, uses React, Node, and Postgres."
            },
            {
                "title": "Shoply Logistics LLC - AI-driven Retail Fulfillment",
                "link": "https://shoplylogistics.com",
                "snippet": "Shoply Logistics provides logistics routing using machine learning. 300 employees, Austin Texas. Uses AWS."
            }
        ]
    else:
        # Default mock companies
        return [
            {
                "title": "CloudSync Solutions - Managed Multi-Cloud Storage Platform",
                "link": "https://cloudsyncsolutions.net",
                "snippet": "CloudSync Solutions is a SaaS platform helping enterprises sync files across AWS, Azure and GCP. Located in San Francisco, US. Revenue $55M."
            },
            {
                "title": "Apex Digital Systems - Enterprise Middleware",
                "link": "https://apexdigital.com",
                "snippet": "Apex Digital provides system integration software. Founded in Boston. 150 employees."
            }
        ]
