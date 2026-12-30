import hashlib
import os
import re
import sys
import uuid
from datetime import datetime, timezone
from pathlib import Path
from fastapi import Header, HTTPException, Request

BACKEND_DIR = str(Path(__file__).resolve().parent.parent / "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from database import check_connection, get_db  # noqa: E402
from main import app  # noqa: E402

BOT_UA_RE = re.compile(
    r"bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|go-http-client|scrapy|axios|node-fetch",
    re.IGNORECASE,
)
ANALYTICS_SALT = os.getenv("ANALYTICS_SALT", "majama_ahm_secure_visit_salt_v1")


def _hash_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for") or request.headers.get("x-real-ip") or ""
    raw_ip = fwd.split(",")[0].strip() or (request.client.host if request.client else "unknown")
    return hashlib.sha256(f"{ANALYTICS_SALT}:{raw_ip}".encode("utf-8")).hexdigest()[:12]


@app.post("/api/analytics/visit", status_code=201)
async def track_visit(request: Request):
    ua = request.headers.get("user-agent", "")
    if not ua or BOT_UA_RE.search(ua):
        return {"ok": True, "skipped": "bot"}

    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON")

    clean_path = str(body.get("path") or "/")[:200]
    if clean_path.startswith("/admin"):
        return {"ok": True, "skipped": "admin"}

    allowed_types = {"page_view", "add_to_cart", "checkout_start", "order_placed", "visitor_profile"}
    event_type = body.get("eventType") if body.get("eventType") in allowed_types else "page_view"

    raw_profile = body.get("profile") if isinstance(body.get("profile"), dict) else None
    profile = None
    if raw_profile:
        profile = {
            "name": str(raw_profile.get("name") or "")[:120],
            "phone": str(raw_profile.get("phone") or "")[:30],
            "email": str(raw_profile.get("email") or "")[:120],
            "address": str(raw_profile.get("address") or "")[:260],
            "city": str(raw_profile.get("city") or "")[:80],
            "state": str(raw_profile.get("state") or "")[:60],
            "pincode": str(raw_profile.get("pincode") or "")[:16],
            "leadSource": str(raw_profile.get("leadSource") or "Website Form")[:60],
        }

    try:
        val = float(body.get("value") or 0)
    except (TypeError, ValueError):
        val = 0.0

    event = {
        "id": str(uuid.uuid4()),
        "ts": datetime.now(timezone.utc).isoformat(),
        "eventType": event_type,
        "path": clean_path,
        "title": str(body.get("title") or "")[:120],
        "productSlug": str(body.get("productSlug") or "")[:120],
        "productName": str(body.get("productName") or "")[:120],
        "value": val,
        "profile": profile,
        "source": str(body.get("source") or "Direct")[:60],
        "referrer": str(body.get("referrer") or "")[:200],
        "device": str(body.get("device") or "Unknown")[:30],
        "browser": str(body.get("browser") or "Unknown")[:40],
        "os": str(body.get("os") or "Unknown")[:40],
        "screen": str(body.get("screen") or "")[:24],
        "language": str(body.get("language") or "")[:20],
        "visitorId": str(body.get("visitorId") or "")[:64],
        "sessionId": str(body.get("sessionId") or "")[:64],
        "utmSource": str(body.get("utmSource") or "")[:60],
        "utmCampaign": str(body.get("utmCampaign") or "")[:80],
        "ipHash": _hash_ip(request),
    }

    if check_connection():
        get_db()["visitor_analytics"].insert_one(dict(event))

    return {"ok": True}


@app.get("/api/admin/analytics")
def get_admin_analytics(x_admin_token: str = Header(default="")):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        return {"events": [], "total": 0}
    docs = list(
        get_db()["visitor_analytics"]
        .find({}, {"_id": 0})
        .sort("ts", -1)
        .limit(20000)
    )
    docs.reverse()
    return {"events": docs, "total": len(docs)}


@app.delete("/api/admin/analytics")
def clear_admin_analytics(x_admin_token: str = Header(default="")):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if check_connection():
        get_db()["visitor_analytics"].delete_many({})
    return {"ok": True}


@app.get("/api/site-settings")
def get_site_settings():
    if not check_connection():
        return {"settings": None}
    doc = get_db()["site_settings"].find_one({"_id": "global"}, {"_id": 0})
    return {"settings": doc.get("settings") if doc else None}


@app.put("/api/admin/site-settings")
async def save_admin_site_settings(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    try:
        body = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON")
    settings_payload = body.get("settings") if isinstance(body, dict) else None
    if not isinstance(settings_payload, dict):
        raise HTTPException(status_code=400, detail="Missing settings object")
    if check_connection():
        get_db()["site_settings"].update_one(
            {"_id": "global"},
            {
                "$set": {
                    "settings": settings_payload,
                    "updatedAt": datetime.now(timezone.utc).isoformat(),
                }
            },
            upsert=True,
        )
    return {"ok": True}
