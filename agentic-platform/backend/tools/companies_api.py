import requests
import logging
from config.settings import settings

logger = logging.getLogger("platform.tools.companies_api")

def parse_revenue(rev_val) -> float:
    """Helper to parse raw API revenue strings (like 'over-100b', '50m') to millions of USD float."""
    if not rev_val:
        return 0.0
    if isinstance(rev_val, (int, float)):
        return float(rev_val)
        
    s = str(rev_val).lower()
    s = s.replace('over-', '').replace('under-', '').replace('over ', '').replace('under ', '').replace('$', '').strip()
    
    # Target scale is Millions (M)
    multiplier = 1.0
    if 'b' in s:
        multiplier = 1000.0  # 1 Billion = 1000 Million
        s = s.replace('b', '')
    elif 'm' in s:
        multiplier = 1.0
        s = s.replace('m', '')
    elif 'k' in s:
        multiplier = 0.001
        s = s.replace('k', '')
        
    try:
        # Extract first numeric parts in case of ranges e.g. "50-100"
        if '-' in s:
            s = s.split('-')[0].strip()
        return float(s.strip()) * multiplier
    except ValueError:
        logger.warning(f"Could not parse revenue string: '{rev_val}'")
        return 0.0

def enrich_company_with_tca(domain: str) -> dict:
    """Query thecompaniesapi.com to enrich company profile with real-world metadata."""
    if not settings.COMPANIES_API_KEY:
        logger.warning("COMPANIES_API_KEY not configured, skipping real-world company enrichment.")
        return {}
        
    # Clean domain
    domain = domain.lower().strip().replace("https://", "").replace("http://", "").replace("www.", "")
    if "/" in domain:
        domain = domain.split("/")[0]
        
    url = f"https://api.thecompaniesapi.com/v2/companies/{domain}"
    headers = {
        "Authorization": f"Bearer {settings.COMPANIES_API_KEY.strip()}"
    }
    
    try:
        logger.info(f"Querying The Companies API for domain: {domain}")
        response = requests.get(url, headers=headers, timeout=12)
        if response.status_code == 200:
            data = response.json()
            about = data.get("about", {})
            descriptions = data.get("descriptions", {})
            finances = data.get("finances", {})
            locations = data.get("locations", {})
            socials = data.get("socials", {})
            
            # Resolve headquarters location safely
            hq = locations.get("headquarters", {})
            loc_parts = []
            for field in ["city", "state", "country"]:
                val = hq.get(field)
                if val:
                    if isinstance(val, dict):
                        field_str = val.get("name") or val.get("code") or ""
                    else:
                        field_str = str(val)
                    if field_str:
                        loc_parts.append(field_str)
            location = ", ".join(loc_parts) if loc_parts else hq.get("address", "")
            
            # Resolve industry safely
            industry = about.get("industry")
            if not industry and about.get("industries"):
                ind_val = about.get("industries")[0]
                if isinstance(ind_val, dict):
                    industry = ind_val.get("name") or ind_val.get("code") or "SaaS"
                else:
                    industry = str(ind_val)
            if not industry:
                industry = "SaaS"

            
            # Resolve employee count
            employees = about.get("totalEmployees") or about.get("totalEmployeesExact") or 0
            
            # Resolve revenue
            raw_rev = finances.get("revenue")
            revenue = parse_revenue(raw_rev)
            
            # Technologies or description enrichment
            description = descriptions.get("primary") or descriptions.get("tagline") or ""
            
            # Return parsed structure
            return {
                "name": about.get("name") or about.get("nameLegal"),
                "industry": industry,
                "employees": int(employees),
                "revenue": float(revenue),
                "location": location,
                "description": description,
                "linkedin_url": socials.get("linkedin"),
                "logo": data.get("assets", {}).get("logoSquare")
            }
        else:
            logger.error(f"The Companies API error {response.status_code}: {response.text}")
    except Exception as e:
        logger.error(f"Failed to fetch data from The Companies API: {e}")
        
    return {}
