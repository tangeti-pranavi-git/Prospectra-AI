import requests
import logging
from config.settings import settings

logger = logging.getLogger("platform.tools.apollo")

def match_person_with_apollo(domain: str, first_name: str, last_name: str, title: str = None) -> dict:
    """Query Apollo's people/match API to find real contact details for an executive."""
    if not settings.APOLLO_API_KEY:
        logger.warning("APOLLO_API_KEY not configured, skipping real-world Apollo contact search.")
        return {}
        
    url = "https://api.apollo.io/v1/people/match"
    headers = {
        "Content-Type": "application/json",
        "Cache-Control": "no-cache",
        "X-Api-Key": settings.APOLLO_API_KEY.strip()
    }
    
    # Apollo match payload
    payload = {
        "first_name": first_name,
        "last_name": last_name,
        "domain": domain.strip()
    }
    if title:
        payload["title"] = title

        
    try:
        logger.info(f"Querying Apollo.io match for: {first_name} {last_name} at domain: {domain}")
        response = requests.post(url, json=payload, headers=headers, timeout=12)
        if response.status_code == 200:
            data = response.json()
            person = data.get("person")
            if person:
                # Resolve email
                email = person.get("email")
                
                # Resolve LinkedIn URL
                linkedin_url = person.get("linkedin_url") or person.get("linkedin")
                
                # Resolve phone number
                phone = person.get("phone_number")
                if not phone:
                    phone_numbers = person.get("phone_numbers", [])
                    if phone_numbers:
                        # Grab first raw_number or number
                        phone = phone_numbers[0].get("raw_number") or phone_numbers[0].get("number")
                        
                return {
                    "name": person.get("name") or f"{first_name} {last_name}",
                    "role": person.get("title") or title,
                    "email": email,
                    "phone": phone,
                    "linkedin": linkedin_url,
                    "confidence": 0.95 if email else 0.50
                }
            else:
                logger.info("No matching contact found in Apollo database.")
        else:
            logger.error(f"Apollo API error {response.status_code}: {response.text}")
    except Exception as e:
        logger.error(f"Failed to fetch data from Apollo API: {e}")
        
    return {}
