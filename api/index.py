import hashlib
import json
import os
import re
import secrets
import smtplib
import sys
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from pathlib import Path
from fastapi import Header, HTTPException, Request
from fastapi.responses import Response

BACKEND_DIR = str(Path(__file__).resolve().parent.parent / "backend")
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

from database import check_connection, get_db  # noqa: E402
import main as backend_main  # noqa: E402
from main import app  # noqa: E402

BOT_UA_RE = re.compile(
    r"bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|curl|wget|python-requests|go-http-client|scrapy|axios|node-fetch",
    re.IGNORECASE,
)
ANALYTICS_SALT = os.getenv("ANALYTICS_SALT", "majama_ahm_secure_visit_salt_v1")
SITE_URL = os.getenv("SITE_URL", "https://www.majamaamdavad.in").rstrip("/")


def _find_token_store(token: str):
    for attr_name, obj in vars(backend_main).items():
        if isinstance(obj, set) and token in obj:
            return attr_name, "set", None
        if isinstance(obj, dict) and token in obj:
            val = obj[token]
            safe_val = val if isinstance(val, (str, int, float, bool, dict, list, type(None))) else True
            return attr_name, "dict", safe_val
    return None, None, None


def _inject_token_into_backend(token: str, username: str = "admin"):
    for attr_name, obj in vars(backend_main).items():
        upper = attr_name.upper()
        if ("SESSION" in upper or "TOKEN" in upper) and isinstance(obj, set):
            obj.add(token)
            return attr_name, "set", None
        if ("SESSION" in upper or "TOKEN" in upper) and isinstance(obj, dict):
            obj[token] = username
            return attr_name, "dict", username
    return None, None, None


def _restore_token_from_db(token: str) -> None:
    if not token or not check_connection():
        return
    try:
        doc = get_db()["admin_sessions"].find_one({"_id": token})
        if not doc:
            return
        attr_name = doc.get("attrName")
        kind = doc.get("kind")
        val = doc.get("val")
        if attr_name and hasattr(backend_main, attr_name):
            store = getattr(backend_main, attr_name)
            if kind == "set" and isinstance(store, set):
                store.add(token)
            elif kind == "dict" and isinstance(store, dict) and token not in store:
                store[token] = val
    except Exception:
        pass


def _hash_password(password: str, salt: str = "") -> str:
    use_salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), use_salt.encode("utf-8"), 120_000)
    return f"{use_salt}${dk.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    if "$" not in stored:
        return False
    salt, expected = stored.split("$", 1)
    actual = _hash_password(password, salt).split("$", 1)[1]
    return secrets.compare_digest(actual, expected)


def _send_html_email(to_email: str, subject: str, html_body: str, text_body: str = "") -> bool:
    gmail_user = os.getenv("GMAIL_USER", "").strip()
    gmail_pass = os.getenv("GMAIL_APP_PASSWORD", "").strip()
    if not gmail_user or not gmail_pass or not to_email:
        return False
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = f"Majama Amdavad <{gmail_user}>"
    msg["To"] = to_email
    if text_body:
        msg.attach(MIMEText(text_body, "plain", "utf-8"))
    msg.attach(MIMEText(html_body, "html", "utf-8"))
    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=10) as server:
            server.login(gmail_user, gmail_pass)
            server.sendmail(gmail_user, [to_email], msg.as_string())
        return True
    except Exception:
        return False


def _send_sms_otp(phone10: str, otp: str) -> tuple[bool, str]:
    """Send 6-digit OTP via configured SMS provider (Fast2SMS, Twilio, or MSG91). Never falls back to email."""
    fast2sms_key = os.getenv("FAST2SMS_API_KEY", "").strip()
    if fast2sms_key:
        try:
            payload = json.dumps({
                "route": "otp",
                "variables_values": otp,
                "numbers": phone10,
            }).encode("utf-8")
            req = urllib.request.Request(
                "https://www.fast2sms.com/dev/bulkV2",
                data=payload,
                headers={
                    "authorization": fast2sms_key,
                    "Content-Type": "application/json",
                },
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                res_data = json.loads(resp.read().decode("utf-8"))
                if res_data.get("return"):
                    return True, f"6-digit OTP sent via SMS to +91 {phone10}!"
                return False, str(res_data.get("message") or "Fast2SMS rejected the request.")
        except Exception as exc:
            return False, f"SMS delivery failed: {exc}"

    tw_sid = os.getenv("TWILIO_ACCOUNT_SID", "").strip()
    tw_tok = os.getenv("TWILIO_AUTH_TOKEN", "").strip()
    tw_from = os.getenv("TWILIO_FROM_NUMBER", "").strip()
    if tw_sid and tw_tok and tw_from:
        try:
            import base64
            auth = base64.b64encode(f"{tw_sid}:{tw_tok}".encode("utf-8")).decode("ascii")
            form = urllib.parse.urlencode({
                "To": f"+91{phone10}",
                "From": tw_from,
                "Body": f"Your Majama Amdavad Admin OTP is {otp}. Valid for 10 minutes.",
            }).encode("utf-8")
            req = urllib.request.Request(
                f"https://api.twilio.com/2010-04-01/Accounts/{tw_sid}/Messages.json",
                data=form,
                headers={"Authorization": f"Basic {auth}"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=10) as resp:
                if 200 <= resp.status < 300:
                    return True, f"6-digit OTP sent via SMS to +91 {phone10}!"
        except Exception as exc:
            return False, f"Twilio SMS failed: {exc}"

    msg91_key = os.getenv("MSG91_AUTHKEY", "").strip()
    msg91_tpl = os.getenv("MSG91_TEMPLATE_ID", "").strip()
    if msg91_key and msg91_tpl:
        try:
            url = (
                f"https://control.msg91.com/api/v5/otp?template_id={urllib.parse.quote(msg91_tpl)}"
                f"&mobile=91{phone10}&otp={otp}"
            )
            req = urllib.request.Request(url, headers={"authkey": msg91_key}, method="POST")
            with urllib.request.urlopen(req, timeout=10) as resp:
                if 200 <= resp.status < 300:
                    return True, f"6-digit OTP sent via SMS to +91 {phone10}!"
        except Exception as exc:
            return False, f"MSG91 SMS failed: {exc}"

    return (
        False,
        "SMS gateway not configured. Add FAST2SMS_API_KEY (or Twilio / MSG91) in Vercel Environment Variables to send Mobile OTP.",
    )


def _build_products_email_html(heading: str, intro: str, products: list, order_block_html: str = "") -> str:
    cards_html = ""
    for p in products[:4]:
        name = str(p.get("name") or "Product")
        slug = str(p.get("slug") or "")
        price = int(float(p.get("price") or 0))
        orig = int(float(p.get("originalPrice") or price))
        desc = str(p.get("shortDescription") or p.get("tagline") or "")[:110]
        off_badge = ""
        if orig > price:
            pct = round(((orig - price) / orig) * 100)
            off_badge = f'<span style="background:#800020;color:#fff;font-size:11px;font-weight:700;padding:2px 8px;border-radius:999px;margin-left:8px;">{pct}% OFF</span>'
        mrp_html = f'<span style="color:#64748b;text-decoration:line-through;font-size:13px;margin-left:6px;">₹{orig}</span>' if orig > price else ""
        cards_html += f"""
        <div style="border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:12px;background:#ffffff;">
          <div style="font-size:16px;font-weight:700;color:#142D4E;margin-bottom:4px;">{name}</div>
          <div style="font-size:13px;color:#475569;margin-bottom:8px;">{desc}</div>
          <div style="margin-bottom:10px;">
            <strong style="font-size:17px;color:#800020;">₹{price}</strong>{mrp_html}{off_badge}
          </div>
          <a href="{SITE_URL}/products/{slug}" style="display:inline-block;background:#142D4E;color:#ffffff;text-decoration:none;padding:9px 16px;border-radius:8px;font-size:13px;font-weight:700;">
            Buy Now (Free Delivery · COD) →
          </a>
        </div>
        """

    return f"""
    <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;background:#f8fafc;padding:20px;">
      <div style="background:#142D4E;color:#ffffff;padding:18px 20px;border-radius:12px 12px 0 0;border-bottom:4px solid #800020;">
        <h1 style="margin:0;font-size:20px;">Majama Amdavad</h1>
        <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Free Delivery · Cash on Delivery Available</p>
      </div>
      <div style="background:#ffffff;padding:20px;border-radius:0 0 12px 12px;border:1px solid #e2e8f0;border-top:none;">
        <h2 style="margin:0 0 8px;color:#142D4E;font-size:18px;">{heading}</h2>
        <p style="margin:0 0 16px;color:#334155;font-size:14px;line-height:1.5;">{intro}</p>
        {order_block_html}
        <h3 style="margin:18px 0 10px;color:#800020;font-size:15px;">Shop Our Featured Products</h3>
        {cards_html}
        <div style="margin-top:18px;text-align:center;">
          <a href="{SITE_URL}/products" style="display:inline-block;background:#800020;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:999px;font-size:13.5px;font-weight:700;">
            View All Products →
          </a>
        </div>
      </div>
    </div>
    """


@app.middleware("http")
async def persist_admin_sessions(request: Request, call_next):
    path = request.url.path
    token = request.headers.get("x-admin-token") or request.headers.get("X-Admin-Token") or ""

    if path.startswith("/api/admin/") and path != "/api/admin/login" and token:
        _restore_token_from_db(token)

    # Support password reset stored in MongoDB admin_auth collection
    if path == "/api/admin/login" and request.method == "POST":
        body_bytes = await request.body()
        try:
            creds = json.loads(body_bytes.decode("utf-8"))
        except Exception:
            creds = {}
        if check_connection():
            auth_doc = get_db()["admin_auth"].find_one({"_id": "primary"})
            if auth_doc:
                req_user = str(creds.get("username") or "").strip()
                req_pass = str(creds.get("password") or "")
                expected_user = auth_doc.get("username") or os.getenv("ADMIN_USERNAME", "admin")
                if auth_doc.get("passwordHash"):
                    if req_user == expected_user and _verify_password(req_pass, auth_doc["passwordHash"]):
                        new_token = secrets.token_urlsafe(32)
                        attr_name, kind, val = _inject_token_into_backend(new_token, req_user)
                        get_db()["admin_sessions"].update_one(
                            {"_id": new_token},
                            {
                                "$set": {
                                    "attrName": attr_name,
                                    "kind": kind,
                                    "val": val,
                                    "createdAt": datetime.now(timezone.utc).isoformat(),
                                }
                            },
                            upsert=True,
                        )
                        return Response(
                            content=json.dumps({"token": new_token, "username": req_user}),
                            status_code=200,
                            media_type="application/json",
                        )
                    return Response(
                        content=json.dumps({"detail": "Invalid admin username or password."}),
                        status_code=401,
                        media_type="application/json",
                    )
                if auth_doc.get("username"):
                    if req_user != expected_user:
                        return Response(
                            content=json.dumps({"detail": "Invalid admin username or password."}),
                            status_code=401,
                            media_type="application/json",
                        )
                    # Forward with backend's configured username so backend_main verifies the original password
                    body_bytes = json.dumps({
                        "username": os.getenv("ADMIN_USERNAME", "admin"),
                        "password": req_pass,
                    }).encode("utf-8")

        # Fallback: rebuild request stream and run backend login
        async def receive():
            return {"type": "http.request", "body": body_bytes, "more_body": False}

        request = Request(request.scope, receive)

    response = await call_next(request)

    if path == "/api/admin/login" and request.method == "POST" and response.status_code == 200:
        body_bytes = b""
        async for chunk in response.body_iterator:
            body_bytes += chunk
        try:
            data = json.loads(body_bytes.decode("utf-8"))
            issued_token = data.get("token")
            if issued_token and check_connection():
                attr_name, kind, val = _find_token_store(issued_token)
                if attr_name:
                    get_db()["admin_sessions"].update_one(
                        {"_id": issued_token},
                        {
                            "$set": {
                                "attrName": attr_name,
                                "kind": kind,
                                "val": val,
                                "createdAt": datetime.now(timezone.utc).isoformat(),
                            }
                        },
                        upsert=True,
                    )
        except Exception:
            pass
        return Response(
            content=body_bytes,
            status_code=response.status_code,
            headers=dict(response.headers),
            media_type=response.media_type,
        )

    return response


# --- Admin 2-Step Forgot Password OTP Endpoints ---
def _get_recovery_contacts():
    env_email = (os.getenv("ADMIN_RECOVERY_EMAIL") or os.getenv("CONTACT_EMAIL") or os.getenv("GMAIL_USER") or "").strip().lower()
    env_phone = re.sub(r"\D", "", os.getenv("ADMIN_RECOVERY_PHONE", "7359266824"))[-10:]
    if check_connection():
        doc = get_db()["admin_auth"].find_one({"_id": "primary"}) or {}
        return {
            "email": (doc.get("recoveryEmail") or env_email).strip().lower(),
            "phone": re.sub(r"\D", "", doc.get("recoveryPhone") or env_phone)[-10:],
        }
    return {"email": env_email, "phone": env_phone}


@app.get("/api/admin/profile")
def get_admin_profile(x_admin_token: str = Header(default="")):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    contacts = _get_recovery_contacts()
    existing_auth = get_db()["admin_auth"].find_one({"_id": "primary"}) or {}
    username = existing_auth.get("username") or os.getenv("ADMIN_USERNAME", "admin")
    if check_connection():
        doc = get_db()["admin_auth"].find_one({"_id": "primary"}) or {}
        if doc.get("username"):
            username = doc["username"]
    return {
        "username": username,
        "recoveryEmail": contacts["email"],
        "recoveryPhone": contacts["phone"],
    }


@app.put("/api/admin/profile/username")
async def update_admin_username(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    new_username = str(body.get("username") or "").strip()
    if not re.match(r"^[a-zA-Z0-9_.-]{3,32}$", new_username):
        raise HTTPException(
            status_code=400,
            detail="Username must be 3–32 characters (letters, numbers, _ . - only).",
        )
    get_db()["admin_auth"].update_one(
        {"_id": "primary"},
        {
            "$set": {
                "username": new_username,
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    return {
        "ok": True,
        "username": new_username,
        "message": f"Admin username updated to '{new_username}'!",
    }


@app.post("/api/admin/profile/request-otp")
async def request_admin_profile_change_otp(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    channel = str(body.get("channel") or "").strip().lower()
    target = str(body.get("target") or "").strip()

    if channel == "email":
        if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", target):
            raise HTTPException(status_code=400, detail="Please enter a valid email address.")
        target = target.lower()
    elif channel == "phone":
        digits = re.sub(r"\D", "", target)[-10:]
        if len(digits) != 10:
            raise HTTPException(status_code=400, detail="Please enter a valid 10-digit mobile number.")
        target = digits
    else:
        raise HTTPException(status_code=400, detail="Choose email or phone.")

    otp = str(secrets.randbelow(900000) + 100000)
    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()

    get_db()["admin_otps"].update_one(
        {"_id": f"profile_change_{channel}"},
        {
            "$set": {
                "channel": channel,
                "target": target,
                "otpHash": otp_hash,
                "expiresAt": expires_at,
                "attempts": 0,
            }
        },
        upsert=True,
    )

    if channel == "email":
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;border:2px solid #142D4E;border-top:6px solid #800020;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#142D4E;">Majama Amdavad — Verify New Admin Email</h2>
          <p style="color:#334155;font-size:14px;">Enter this 6-digit OTP to confirm changing your Admin recovery email to <strong>{target}</strong>:</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#800020;background:#f8fafc;padding:14px;text-align:center;border-radius:10px;margin:14px 0;">
            {otp}
          </div>
          <p style="color:#64748b;font-size:12px;">Valid for 10 minutes.</p>
        </div>
        """
        sent = _send_html_email(
            target,
            f"Verify Admin Email OTP: {otp}",
            html,
            f"Your Majama Amdavad Admin Email verification OTP is: {otp}",
        )
        if not sent:
            raise HTTPException(status_code=500, detail="Could not send OTP to that email. Check Gmail SMTP settings.")
        return {"ok": True, "message": f"6-digit OTP sent to {target}!"}

    ok_sms, sms_msg = _send_sms_otp(target, otp)
    if not ok_sms:
        raise HTTPException(status_code=400, detail=sms_msg)
    return {"ok": True, "message": sms_msg}


@app.post("/api/admin/profile/verify-save")
async def verify_and_save_admin_profile(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    channel = str(body.get("channel") or "").strip().lower()
    otp = str(body.get("otp") or "").strip()
    if channel not in ("email", "phone"):
        raise HTTPException(status_code=400, detail="Invalid channel.")

    doc_id = f"profile_change_{channel}"
    doc = get_db()["admin_otps"].find_one({"_id": doc_id})
    if not doc:
        raise HTTPException(status_code=400, detail="No active OTP found. Request a new OTP first.")
    if int(doc.get("attempts") or 0) >= 5:
        raise HTTPException(status_code=400, detail="Too many wrong attempts. Request a new OTP.")
    if datetime.now(timezone.utc).isoformat() > str(doc.get("expiresAt") or ""):
        raise HTTPException(status_code=400, detail="OTP expired. Request a new OTP.")

    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    if not secrets.compare_digest(otp_hash, str(doc.get("otpHash") or "")):
        get_db()["admin_otps"].update_one({"_id": doc_id}, {"$inc": {"attempts": 1}})
        raise HTTPException(status_code=400, detail="Invalid OTP. Please try again.")

    field_name = "recoveryEmail" if channel == "email" else "recoveryPhone"
    new_val = doc["target"]
    get_db()["admin_auth"].update_one(
        {"_id": "primary"},
        {"$set": {field_name: new_val, "updatedAt": datetime.now(timezone.utc).isoformat()}},
        upsert=True,
    )
    get_db()["admin_otps"].delete_one({"_id": doc_id})
    return {
        "ok": True,
        field_name: new_val,
        "message": f"Verified! Admin recovery {'email' if channel == 'email' else 'mobile'} updated to {new_val}.",
    }


@app.post("/api/admin/forgot-password/request-otp")
async def request_admin_otp(request: Request):
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    channel = str(body.get("channel") or "email").strip().lower()
    target = str(body.get("target") or "").strip()
    contacts = _get_recovery_contacts()

    if channel == "email":
        if not contacts["email"]:
            raise HTTPException(status_code=400, detail="Admin recovery email is not set in Admin Profile.")
        if target.lower() != contacts["email"]:
            raise HTTPException(status_code=400, detail="Email does not match your fixed Admin Profile recovery email.")
        target = contacts["email"]
    elif channel == "phone":
        digits = re.sub(r"\D", "", target)[-10:]
        if not contacts["phone"]:
            raise HTTPException(status_code=400, detail="Admin recovery mobile is not set in Admin Profile.")
        if len(digits) != 10 or digits != contacts["phone"]:
            raise HTTPException(status_code=400, detail="Mobile number does not match your fixed Admin Profile number.")
        target = digits
    else:
        raise HTTPException(status_code=400, detail="Choose email or phone.")

    otp = str(secrets.randbelow(900000) + 100000)
    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()

    get_db()["admin_otps"].update_one(
        {"_id": "active_reset"},
        {
            "$set": {
                "channel": channel,
                "target": target,
                "otpHash": otp_hash,
                "expiresAt": expires_at,
                "attempts": 0,
                "verified": False,
                "resetToken": "",
            }
        },
        upsert=True,
    )

    if channel == "email":
        email_html = f"""
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;border:2px solid #142D4E;border-top:6px solid #800020;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#142D4E;">Majama Amdavad — Admin Password Reset OTP</h2>
          <p style="color:#334155;font-size:14px;">Use this 6-digit verification code to reset your Admin password (valid for 10 minutes):</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#800020;background:#f8fafc;padding:14px;text-align:center;border-radius:10px;margin:14px 0;">
            {otp}
          </div>
          <p style="color:#64748b;font-size:12px;">If you did not request this, ignore this email.</p>
        </div>
        """
        sent_email = _send_html_email(
            target,
            f"Majama Amdavad Admin OTP: {otp}",
            email_html,
            f"Your Majama Amdavad Admin password reset OTP is: {otp} (valid for 10 minutes).",
        )
        if not sent_email:
            raise HTTPException(status_code=500, detail="Could not send OTP email. Check GMAIL_USER / GMAIL_APP_PASSWORD in Vercel.")
        return {"ok": True, "message": f"6-digit OTP sent to {target}!"}

    ok_sms, sms_msg = _send_sms_otp(target, otp)
    if not ok_sms:
        raise HTTPException(status_code=400, detail=sms_msg)
    return {"ok": True, "message": sms_msg}


@app.post("/api/admin/forgot-password/verify-otp")
async def verify_admin_otp(request: Request):
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    otp = str(body.get("otp") or "").strip()
    doc = get_db()["admin_otps"].find_one({"_id": "active_reset"})
    if not doc:
        raise HTTPException(status_code=400, detail="No active OTP found. Please request a new OTP.")
    if int(doc.get("attempts") or 0) >= 5:
        raise HTTPException(status_code=400, detail="Too many failed attempts. Request a new OTP.")
    if datetime.now(timezone.utc).isoformat() > str(doc.get("expiresAt") or ""):
        raise HTTPException(status_code=400, detail="OTP expired. Please request a new OTP.")

    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    if not secrets.compare_digest(otp_hash, str(doc.get("otpHash") or "")):
        get_db()["admin_otps"].update_one({"_id": "active_reset"}, {"$inc": {"attempts": 1}})
        raise HTTPException(status_code=400, detail="Invalid OTP. Please check and try again.")

    reset_token = secrets.token_urlsafe(32)
    get_db()["admin_otps"].update_one(
        {"_id": "active_reset"},
        {"$set": {"verified": True, "resetToken": reset_token}},
    )
    return {"ok": True, "resetToken": reset_token}


@app.post("/api/admin/forgot-password/reset")
async def reset_admin_password(request: Request):
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    reset_token = str(body.get("resetToken") or "").strip()
    new_password = str(body.get("newPassword") or "")
    if len(new_password) < 6:
        raise HTTPException(status_code=400, detail="New password must be at least 6 characters.")

    doc = get_db()["admin_otps"].find_one({"_id": "active_reset"})
    if not doc or not doc.get("verified") or not secrets.compare_digest(reset_token, str(doc.get("resetToken") or "")):
        raise HTTPException(status_code=400, detail="Verification expired. Please verify OTP again.")

    existing_auth = get_db()["admin_auth"].find_one({"_id": "primary"}) or {}
    username = existing_auth.get("username") or os.getenv("ADMIN_USERNAME", "admin")
    get_db()["admin_auth"].update_one(
        {"_id": "primary"},
        {
            "$set": {
                "username": username,
                "passwordHash": _hash_password(new_password),
                "updatedAt": datetime.now(timezone.utc).isoformat(),
            }
        },
        upsert=True,
    )
    get_db()["admin_otps"].delete_one({"_id": "active_reset"})
    get_db()["admin_sessions"].delete_many({})
    return {"ok": True, "message": "Password reset successfully! Please sign in with your new password."}


# --- Subscriber & Order Product-Catalog Emails ---
@app.post("/api/subscribe")
async def subscribe_user(request: Request):
    body = await request.json()
    email = str(body.get("email") or "").strip().lower()
    name = str(body.get("name") or "Friend").strip()[:80]
    source = str(body.get("source") or "Website").strip()[:40]
    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        raise HTTPException(status_code=400, detail="Please enter a valid email address.")

    products = []
    if check_connection():
        get_db()["subscribers"].update_one(
            {"_id": email},
            {
                "$set": {
                    "email": email,
                    "name": name,
                    "source": source,
                    "active": True,
                    "updatedAt": datetime.now(timezone.utc).isoformat(),
                },
                "$setOnInsert": {"subscribedAt": datetime.now(timezone.utc).isoformat()},
            },
            upsert=True,
        )
        products = list(get_db()["products"].find({}, {"_id": 0}).limit(4))

    html = _build_products_email_html(
        f"Welcome to Majama Amdavad, {name}!",
        "Thank you for subscribing! Enjoy Free Delivery and Cash on Delivery (COD) across our products below — tap any item to buy directly:",
        products,
    )
    _send_html_email(
        email,
        "Welcome to Majama Amdavad — Shop Featured Products (Free Delivery & COD)",
        html,
        f"Welcome to Majama Amdavad! Browse and buy our products at {SITE_URL}/products",
    )
    return {"ok": True, "message": "Subscribed! Check your email for product details & direct buy links."}


@app.post("/api/orders/notify-email")
async def send_order_confirmation_email(request: Request):
    body = await request.json()
    email = str(body.get("email") or "").strip().lower()
    name = str(body.get("name") or "Customer").strip()[:80]
    order_number = str(body.get("orderNumber") or "").strip()
    total = int(float(body.get("total") or 0))
    items = body.get("items") if isinstance(body.get("items"), list) else []

    if not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return {"ok": False, "skipped": "no_email"}

    products = []
    if check_connection():
        get_db()["subscribers"].update_one(
            {"_id": email},
            {
                "$set": {
                    "email": email,
                    "name": name,
                    "source": "Order",
                    "active": True,
                    "updatedAt": datetime.now(timezone.utc).isoformat(),
                },
                "$setOnInsert": {"subscribedAt": datetime.now(timezone.utc).isoformat()},
            },
            upsert=True,
        )
        products = list(get_db()["products"].find({}, {"_id": 0}).limit(4))

    items_rows = "".join(
        f'<li style="margin-bottom:6px;color:#142D4E;"><strong>{str(it.get("name") or "Item")}</strong> × {int(it.get("quantity") or 1)} — ₹{int(float(it.get("price") or 0) * int(it.get("quantity") or 1))}</li>'
        for it in items
    )
    order_block = f"""
    <div style="background:#eef2f7;border:1.5px solid #142D4E;border-radius:10px;padding:14px;margin-bottom:16px;">
      <div style="font-size:13px;color:#800020;font-weight:700;">ORDER CONFIRMED · {order_number}</div>
      <ul style="margin:8px 0;padding-left:18px;font-size:13.5px;">{items_rows}</ul>
      <div style="font-size:15px;font-weight:800;color:#142D4E;">Total Payable (COD): ₹{total} (Free Delivery)</div>
      <div style="margin-top:10px;">
        <a href="{SITE_URL}/orders?query={order_number}" style="display:inline-block;background:#800020;color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-size:12.5px;font-weight:700;">
          Track Your Order →
        </a>
      </div>
    </div>
    """
    html = _build_products_email_html(
        f"Thank you for your order, {name}!",
        "Your Cash on Delivery order is confirmed. You are also subscribed for Majama Amdavad offers and can buy more items below anytime:",
        products,
        order_block,
    )
    sent = _send_html_email(
        email,
        f"Order Confirmed ({order_number}) — Majama Amdavad",
        html,
        f"Your Majama Amdavad order {order_number} (Total ₹{total} COD) is confirmed. Track at {SITE_URL}/orders?query={order_number}",
    )
    return {"ok": True, "sent": sent}


@app.get("/api/admin/subscribers")
def list_subscribers(x_admin_token: str = Header(default="")):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        return {"subscribers": []}
    docs = list(get_db()["subscribers"].find({}, {"_id": 0}).sort("updatedAt", -1).limit(1000))
    return {"subscribers": docs}


# --- Visitor Analytics Endpoints ---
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
async def clear_admin_analytics(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    try:
        body = await request.json()
    except Exception:
        body = {}
    password = str((body or {}).get("password") or "")
    if not password:
        raise HTTPException(status_code=403, detail="Admin password is required to clear logs.")

    verified = False
    if check_connection():
        auth_doc = get_db()["admin_auth"].find_one({"_id": "primary"}) or {}
        if auth_doc.get("passwordHash"):
            verified = _verify_password(password, auth_doc["passwordHash"])
        else:
            env_pass = os.getenv("ADMIN_PASSWORD", "")
            if env_pass:
                verified = secrets.compare_digest(password, env_pass)
            else:
                # Fallback: verify against backend_main login handler via ASGI or configured default
                for attr_name in ("ADMIN_PASSWORD",):
                    val = getattr(backend_main, attr_name, None)
                    if isinstance(val, str) and val:
                        verified = secrets.compare_digest(password, val)
                        break
    if not verified:
        raise HTTPException(status_code=403, detail="Incorrect Admin password. Logs were NOT cleared.")

    if check_connection():
        get_db()["visitor_analytics"].delete_many({})
    return {"ok": True}


@app.post("/api/admin/brand-otp/request")
async def request_brand_change_otp(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    channel = str(body.get("channel") or "email").strip().lower()
    contacts = _get_recovery_contacts()

    if channel == "email":
        target = contacts["email"]
        if not target:
            raise HTTPException(status_code=400, detail="Fixed recovery email is not set in Admin Profile.")
    elif channel == "phone":
        target = contacts["phone"]
        if not target:
            raise HTTPException(status_code=400, detail="Fixed recovery mobile is not set in Admin Profile.")
    else:
        raise HTTPException(status_code=400, detail="Choose email or phone.")

    otp = str(secrets.randbelow(900000) + 100000)
    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    expires_at = (datetime.now(timezone.utc) + timedelta(minutes=10)).isoformat()

    get_db()["admin_otps"].update_one(
        {"_id": "brand_change"},
        {
            "$set": {
                "channel": channel,
                "target": target,
                "otpHash": otp_hash,
                "expiresAt": expires_at,
                "attempts": 0,
                "verified": False,
                "brandToken": "",
            }
        },
        upsert=True,
    )

    if channel == "email":
        html = f"""
        <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;padding:20px;border:2px solid #142D4E;border-top:6px solid #800020;border-radius:12px;">
          <h2 style="margin:0 0 8px;color:#142D4E;">Majama Amdavad — Brand &amp; Logo Change OTP</h2>
          <p style="color:#334155;font-size:14px;">Enter this 6-digit OTP to authorize changing your store Brand Name or Logo:</p>
          <div style="font-size:32px;font-weight:800;letter-spacing:6px;color:#800020;background:#f8fafc;padding:14px;text-align:center;border-radius:10px;margin:14px 0;">
            {otp}
          </div>
          <p style="color:#64748b;font-size:12px;">Valid for 10 minutes.</p>
        </div>
        """
        sent = _send_html_email(
            target,
            f"Brand & Logo Change OTP: {otp}",
            html,
            f"Your Majama Amdavad Brand & Logo change OTP is: {otp}",
        )
        if not sent:
            raise HTTPException(status_code=500, detail="Could not send OTP email. Check Gmail SMTP settings.")
        return {"ok": True, "message": f"6-digit OTP sent to {target}!"}

    ok_sms, sms_msg = _send_sms_otp(target, otp)
    if not ok_sms:
        raise HTTPException(status_code=400, detail=sms_msg)
    return {"ok": True, "message": sms_msg}


@app.post("/api/admin/brand-otp/verify")
async def verify_brand_change_otp(
    request: Request,
    x_admin_token: str = Header(default=""),
):
    if not x_admin_token:
        raise HTTPException(status_code=401, detail="Admin authentication required.")
    if not check_connection():
        raise HTTPException(status_code=503, detail="Database unavailable.")
    body = await request.json()
    otp = str(body.get("otp") or "").strip()

    doc = get_db()["admin_otps"].find_one({"_id": "brand_change"})
    if not doc:
        raise HTTPException(status_code=400, detail="No active OTP found. Request a new OTP first.")
    if int(doc.get("attempts") or 0) >= 5:
        raise HTTPException(status_code=400, detail="Too many wrong attempts. Request a new OTP.")
    if datetime.now(timezone.utc).isoformat() > str(doc.get("expiresAt") or ""):
        raise HTTPException(status_code=400, detail="OTP expired. Request a new OTP.")

    otp_hash = hashlib.sha256(f"{ANALYTICS_SALT}:{otp}".encode("utf-8")).hexdigest()
    if not secrets.compare_digest(otp_hash, str(doc.get("otpHash") or "")):
        get_db()["admin_otps"].update_one({"_id": "brand_change"}, {"$inc": {"attempts": 1}})
        raise HTTPException(status_code=400, detail="Invalid OTP. Please try again.")

    brand_token = secrets.token_urlsafe(24)
    get_db()["admin_otps"].update_one(
        {"_id": "brand_change"},
        {"$set": {"verified": True, "brandToken": brand_token}},
    )
    return {"ok": True, "brandToken": brand_token, "message": "OTP verified! You can now save your Brand & Logo."}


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
    x_brand_otp_token: str = Header(default=""),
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
        existing_doc = get_db()["site_settings"].find_one({"_id": "global"}) or {}
        existing_settings = existing_doc.get("settings") if isinstance(existing_doc.get("settings"), dict) else {}
        old_brand = str(existing_settings.get("brandName") or "Majama Ahmedabad")
        old_logo = str(existing_settings.get("logoUrl") or "")
        new_brand = str(settings_payload.get("brandName") or "Majama Ahmedabad")
        new_logo = str(settings_payload.get("logoUrl") or "")

        if new_brand != old_brand or new_logo != old_logo:
            otp_doc = get_db()["admin_otps"].find_one({"_id": "brand_change"})
            if (
                not otp_doc
                or not otp_doc.get("verified")
                or not x_brand_otp_token
                or not secrets.compare_digest(x_brand_otp_token, str(otp_doc.get("brandToken") or ""))
            ):
                raise HTTPException(
                    status_code=403,
                    detail="OTP verification required to change Brand Name or Logo.",
                )
            get_db()["admin_otps"].delete_one({"_id": "brand_change"})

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
