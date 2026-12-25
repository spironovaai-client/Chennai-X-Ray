from datetime import datetime, timezone, timedelta
from html import escape

from fastapi import APIRouter, Request
from fastapi.responses import PlainTextResponse, Response
from fastapi.templating import Jinja2Templates

from app.config import ANALYTICS_TOKEN, DISCLAIMER, ROOT, SITE_URL, business, load_data, whatsapp

router = APIRouter()
templates = Jinja2Templates(directory=str(ROOT / "templates"))
SERVICES = load_data("services")
AREAS = load_data("service_areas")
FAQS = [
    (question, answer.format(phone=business["phone"], area_list=", ".join(AREAS[:-1])))
    for question, answer in load_data("faq")
]
TESTIMONIALS = load_data("testimonials")

PAGES = {
    "/": ("index.html", "Home X-Ray Service in Chennai", "Professional mobile digital X-ray services at your doorstep across Chennai. Home X-ray services for elderly, bedridden and post-surgery patients. Call {phone}.", "Home"),
    "/about": ("about.html", "About Us", "Meet Rishi, a radiography professional focused on portable digital imaging and patient-focused home X-ray services in Chennai.", "About Us"),
    "/services": ("services.html", "Home & Portable X-Ray Services in Chennai", "Explore doorstep digital X-ray services for older adults, bedridden patients and people needing follow-up imaging across Chennai.", "Services"),
    "/services/home-x-ray": ("service-detail.html", "Digital X-Ray at Home in Chennai", "Request a digital X-ray at home in Chennai and learn how to prepare for a confirmed visit.", "Digital X-Ray at Home"),
    "/services/portable-digital-x-ray": ("service-detail.html", "Portable Digital X-Ray in Chennai", "Learn about portable digital imaging, visit suitability and digital image delivery for home and care settings in Chennai.", "Portable Digital X-Ray"),
    "/patient-care": ("patient-care.html", "Home X-Ray Patient Care", "Plan doorstep X-ray services for elderly patients, loved ones with mobility difficulties and patients recovering at home.", "Patient Care"),
    "/service-areas": ("service-areas.html", "Chennai Service Areas", "Check home X-ray availability in OMR, ECR, Kelambakkam, Tambaram, Adyar, Parrys, Velachery, Porur and elsewhere in Chennai.", "Service Areas"),
    "/gallery": ("gallery.html", "Home Radiography Gallery", "Explore sample X-rays alongside illustrations of home radiography, portable equipment and patient care.", "Gallery"),
    "/faq": ("faq.html", "Home X-Ray Frequently Asked Questions", "Find answers about home X-ray availability, appointment requests, costs and digital report delivery in Chennai.", "FAQs"),
    "/contact": ("contact.html", "Contact Chennai Mobile X-Ray", "Call or use WhatsApp to reach Chennai Mobile X-Ray about doorstep imaging, availability and appointments in Chennai.", "Contact"),
    "/book-appointment": ("book-appointment.html", "Book a Home X-Ray in Chennai", "Prepare a WhatsApp appointment request for Chennai Mobile X-Ray. Our team confirms availability and visit details with you.", "Book an X-Ray"),
    "/privacy-policy": ("privacy-policy.html", "Privacy Policy", "Learn how the booking form handles your details and what happens when you open WhatsApp to request an appointment.", "Privacy Policy"),
    "/terms": ("terms.html", "Terms and Conditions", "Read the terms for home X-ray enquiries, availability, pricing and appointment confirmation.", "Terms and Conditions"),
}
NOT_FOUND = ("404.html", "Page not found", "Find Chennai Mobile X-Ray services and appointment options.", "Page not found")
CARE = [
    ("elderly", "Elderly patients", "A home visit can reduce travel for older adults who experience discomfort or need assistance getting around.", "services/family-care"),
    ("bedridden", "Bedridden patients", "Tell our team if the patient needs to remain in bed so we can discuss the requested examination and suitability.", "services/recovery"),
    ("post-surgery", "Post-surgery patients", "Ask about prescribed follow-up imaging during recovery and tell us about any positioning instructions when we confirm the appointment.", "services/recovery"),
    ("mobility", "People with mobility difficulties", "Discuss access, available space and the patient’s comfort with our team while arranging a visit.", "services/family-care"),
    ("home-nursing", "Home nursing patients", "A caregiver or family member can help coordinate a visit with our radiography professional.", "hero/home-visit"),
    ("follow-up", "Patients needing follow-up imaging", "Tell us which examination has been requested and ask how digital images or reports will be delivered.", "hero/home-visit"),
]
XRAY_TYPES = ["Chest", "Shoulder", "Elbow", "Hand and wrist", "Knee", "Leg", "Foot and ankle", "Hip and pelvis", "Spine", "Prescribed follow-up"]
GALLERY = [
    ("home", "Home X-Ray Services", "hero/home-visit", "Illustration of a radiography professional visiting an older adult at home"),
    ("portable", "Portable X-Ray Equipment", "equipment/portable-imaging", "Illustration of a portable imaging unit and flat digital detector"),
    ("care", "Professional Patient Care", "services/family-care", "Illustration of a family member and healthcare professional supporting an older adult"),
    ("digital", "Digital Imaging Technology", "svg/digital-detector.svg", "Illustration of a flat digital imaging detector"),
    ("care", "Care During Recovery", "services/recovery", "Illustration of a home nurse adjusting a pillow for a patient"),
    ("mobile", "Mobile X-Ray Services", None, "Original Chennai Mobile X-Ray logo featuring a mobile X-ray van"),
    ("sample", "Hand and wrist X-ray", "xray-samples/wrist", "Three views of the hand and wrist in an X-ray image"),
    ("sample", "Knee X-ray", "xray-samples/knee", "Front and side X-ray views of the knee"),
    ("sample", "Lower spine X-ray", "xray-samples/lumbar-spine", "Front and side X-ray views of the lower spine"),
    ("sample", "Cervical spine X-ray", "xray-samples/cervical-spine", "Front and side X-ray views of the neck vertebrae"),
    ("sample", "Pelvis and lower spine X-ray", "xray-samples/pelvis-and-spine", "X-ray showing the pelvis from the front and the lower spine from the side"),
    ("sample", "Pelvis X-ray", "xray-samples/pelvis-front", "Front-view X-ray of the pelvis and upper thigh bones"),
    ("sample", "Pelvis and both hips X-ray", "xray-samples/pelvis-bilateral", "Front-view X-ray showing both hip joints and the pelvis"),
    ("sample", "Left hip X-ray", "xray-samples/hip-left", "Two X-ray views of the left hip"),
    ("sample", "Right hip X-ray", "xray-samples/hip-right", "Two X-ray views of the right hip"),
    ("sample", "Hip X-ray with surgical hardware", "xray-samples/hip-follow-up", "Two X-ray views of the hip with a metal rod and screws"),
    ("sample", "Femur X-ray with surgical hardware", "xray-samples/femur", "Two X-ray views of the thigh bone with a metal plate and screws"),
]
IMAGE_ALTS = {item[2]: item[3] for item in GALLERY if item[2]}
BOOK_SERVICES = [service["title"] for service in SERVICES[:6]] + ["Other Enquiry"]
IST = timezone(timedelta(hours=5, minutes=30))
LOCAL_BUSINESS = {
    "@type": "LocalBusiness",
    "@id": f"{SITE_URL}/#business",
    "name": business["name"],
    "url": SITE_URL,
    "telephone": business["tel"].removeprefix("tel:"),
    "image": f"{SITE_URL}/static/images/branding/logo.png",
    "areaServed": {"@type": "City", "name": "Chennai"},
}
templates.env.globals.update(whatsapp=whatsapp)


def render(request, path, page, status=200, *, static_export=False):
    template, title, description, label = page
    today = datetime.now(IST).date()
    title = title if title.endswith(business["name"]) else f'{title} | {business["name"]}'
    description = description.format(phone=business["tel"].removeprefix("tel:+91"))
    crumbs = [("Home", "/")]
    if path.startswith("/services/"):
        crumbs.append(("Services", "/services"))
    if path != "/":
        crumbs.append((label, path))

    graph = [LOCAL_BUSINESS]
    if path == "/" or path.startswith("/services"):
        graph.extend({
            "@type": "Service", "name": item["title"], "description": item["description"],
            "provider": {"@id": LOCAL_BUSINESS["@id"]}, "url": f'{SITE_URL}{item["path"]}',
            "areaServed": {"@type": "City", "name": "Chennai"},
        } for item in SERVICES[:2] if not path.startswith("/services/") or item["path"] == path)
    if path == "/faq":
        graph.append({"@type": "FAQPage", "mainEntity": [
            {"@type": "Question", "name": question, "acceptedAnswer": {"@type": "Answer", "text": answer}}
            for question, answer in FAQS
        ]})
    if len(crumbs) > 1:
        graph.append({"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": index, "name": name, "item": f"{SITE_URL}{url}"}
            for index, (name, url) in enumerate(crumbs, 1)
        ]})

    prefill = {}
    for key, choices in (("type", XRAY_TYPES), ("service", BOOK_SERVICES), ("area", AREAS)):
        candidate = request.query_params.get(key)
        prefill[key] = candidate if candidate in choices else ""
    return templates.TemplateResponse(
        request=request, name=template, status_code=status, context={
            "business": business, "path": path, "title": title, "description": description,
            "canonical": f"{SITE_URL}{path}", "crumbs": crumbs, "data_schema": {"@context": "https://schema.org", "@graph": graph},
            "services": SERVICES, "areas": AREAS, "faq": FAQS, "testimonials": TESTIMONIALS,
            "care": CARE, "xray_types": XRAY_TYPES, "gallery": GALLERY, "image_alts": IMAGE_ALTS,
            "book_services": BOOK_SERVICES, "prefill": prefill,
            "today": None if static_export else today.isoformat(), "year": today.year,
            "disclaimer": DISCLAIMER, "noindex": status != 200,
            "analytics_token": ANALYTICS_TOKEN,
            "selected_service": next((item for item in SERVICES[:2] if item["path"] == path), None),
        },
    )


def page_handler(path, page):
    async def view(request: Request):
        return render(request, path, page)
    return view


for page_path, info in PAGES.items():
    router.add_api_route(page_path, page_handler(page_path, info), methods=["GET", "HEAD"], name=info[0])


@router.get("/robots.txt", response_class=PlainTextResponse)
async def robots():
    return f"User-agent: *\nAllow: /\nSitemap: {SITE_URL}/sitemap.xml\n"


@router.get("/sitemap.xml")
async def sitemap():
    links = "".join(f"<url><loc>{escape(SITE_URL + path)}</loc></url>" for path in PAGES)
    return Response(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{links}</urlset>', media_type="application/xml")


async def not_found(request, exception):
    return render(request, request.url.path, NOT_FOUND, status=404)
