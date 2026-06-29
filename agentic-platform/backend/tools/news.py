import requests
import logging
from config.settings import settings

logger = logging.getLogger("platform.tools.news")

def search_news(query: str) -> list:
    """Fetch news articles using NewsAPI. Falls back to mock news if key is not configured."""
    if not settings.NEWS_API_KEY:
        return get_mock_news(query)
        
    url = "https://newsapi.org/v2/everything"
    params = {
        "q": query,
        "sortBy": "publishedAt",
        "pageSize": 5,
        "apiKey": settings.NEWS_API_KEY
    }
    
    try:
        response = requests.get(url, params=params, timeout=10)
        if response.status_code == 200:
            data = response.json()
            articles = []
            for item in data.get("articles", []):
                articles.append({
                    "title": item.get("title"),
                    "source": item.get("source", {}).get("name"),
                    "url": item.get("url"),
                    "description": item.get("description")
                })
            return articles
    except Exception as e:
        logger.error(f"Error querying NewsAPI: {e}")
        
    return get_mock_news(query)

def get_mock_news(query: str) -> list:
    return [
        {
            "title": f"New expansion announced by leading {query} firms",
            "source": "TechCrunch",
            "url": "https://techcrunch.com/mock-article-1",
            "description": "Firms are investing heavily in new AI infrastructure and engineering roles to support massive traffic growth."
        },
        {
            "title": "Series B and C rounds surging in high-growth B2B sectors",
            "source": "VentureBeat",
            "url": "https://venturebeat.com/mock-article-2",
            "description": "Venture capital inflow picks up for systems delivering workflows and automated integration tooling."
        }
    ]
