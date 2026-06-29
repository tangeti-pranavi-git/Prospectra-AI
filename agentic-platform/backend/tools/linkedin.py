import random

def search_linkedin_profile(company_name: str, name: str, role: str) -> str:
    """Find LinkedIn profile. Generates a realistic mock link for demo realism."""
    comp_slug = company_name.lower().replace(" ", "-")
    name_slug = name.lower().replace(" ", "-")
    return f"https://www.linkedin.com/in/{name_slug}-{comp_slug}"
