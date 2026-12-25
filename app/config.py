import json
import os
import re
from pathlib import Path
from urllib.parse import quote, urlsplit

from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parent.parent
load_dotenv(ROOT / ".env")
ANALYTICS_TOKEN = os.getenv("CF_WEB_ANALYTICS_TOKEN", "").strip()
if ANALYTICS_TOKEN and not re.fullmatch(r"[A-Za-z0-9_-]{1,128}", ANALYTICS_TOKEN):
    raise ValueError("CF_WEB_ANALYTICS_TOKEN must contain only the public Web Analytics beacon token.")


def load_data(name):
    return json.loads((ROOT / "data" / f"{name}.json").read_text(encoding="utf-8"))


business = load_data("business")
for key, variable in {
    "phone": "BUSINESS_PHONE",
    "whatsapp": "WHATSAPP_NUMBER",
    "site_url": "SITE_URL",
}.items():
    business[key] = os.getenv(variable) or business[key]

SITE_URL = business["site_url"].rstrip("/")
canonical = urlsplit(SITE_URL)
if canonical.scheme != "https" or not canonical.hostname or canonical.path or canonical.query or canonical.fragment or canonical.username:
    raise ValueError("SITE_URL must be an HTTPS origin.")

phone = re.sub(r"[\s()-]", "", business["phone"])
if not re.fullmatch(r"\+[1-9][0-9]{7,14}", phone):
    raise ValueError("BUSINESS_PHONE must include the international dialling code.")
if not re.fullmatch(r"[1-9][0-9]{7,14}", business["whatsapp"]):
    raise ValueError("WHATSAPP_NUMBER must contain international digits only.")

business["tel"] = f"tel:{phone}"
business["wa_base"] = f'https://wa.me/{business["whatsapp"]}'
business["instagram_url"] = f'https://www.instagram.com/{business["instagram_handle"]}/'
business["site_url"] = SITE_URL
business["short_phone"] = business["phone"].removeprefix("+91 ")
PRODUCTION = os.getenv("APP_ENV") == "production"
TRUSTED_HOSTS = [host.strip() for host in os.getenv("TRUSTED_HOSTS", canonical.hostname).split(",") if host.strip()]
DISCLAIMER = "Chennai Mobile X-Ray provides diagnostic imaging services. Information on this website is for general awareness and is not a substitute for professional medical advice or emergency medical care."


def whatsapp(message=None):
    default = f"Hello {business['name']}, I would like to know more about your home X-ray services."
    return f'{business["wa_base"]}?text={quote(message or default, safe="")}'
