from crewai.tools import tool
from tools.serpapi import search_google
from tools.news import search_news
from tools.hunter import get_contact_email
from tools.linkedin import search_linkedin_profile

@tool("Google Search Tool")
def google_search_tool(query: str) -> str:
    """Useful to search Google for business profiles, websites, company details, and market information."""
    results = search_google(query)
    return str(results)

@tool("News Scraper Tool")
def news_scraper_tool(query: str) -> str:
    """Useful to fetch recent news, funding announcements, or corporate actions for a company."""
    results = search_news(query)
    return str(results)

@tool("Email Finder Tool")
def email_finder_tool(domain: str, first_name: str, last_name: str) -> str:
    """Useful to find and verify the professional email address of an executive given their domain and name."""
    res = get_contact_email(domain, first_name, last_name)
    return str(res)

@tool("LinkedIn Lookup Tool")
def linkedin_lookup_tool(company_name: str, name: str, role: str) -> str:
    """Useful to find the LinkedIn profile link for a specific company employee."""
    link = search_linkedin_profile(company_name, name, role)
    return str({"linkedin_url": link})
