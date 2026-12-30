import hashlib
import hmac
import os
import secrets
import smtplib
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Optional

from bson import ObjectId
from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pymongo.errors import PyMongoError

from database import DB_NAME, check_connection, get_db, init_db
from models import (
    AdminLoginRequest,
    AdminOrderStatusUpdate,
    AdminProductCreate,
    BulkInquiryRequest,
    ContactRequest,
    CreateOrderRequest,
    CreatePaymentOrderRequest,
    VerifyPaymentRequest,
)
from seed_data import HOME_INGREDIENTS

load_dotenv()

FREE_SHIPPING_THRESHOLD = int(os.getenv("FREE_SHIPPING_THRESHOLD", "499"))
SHIPPING_FEE = int(os.getenv("SHIPPING_FEE", "49"))
RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID", "").strip()
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET", "").strip()
ADMIN_USERNAME = os.getenv("ADMIN_USERNAME", "admin").strip()
ADMIN_PASSWORD = os.getenv("ADMIN_PASSWORD", "admin123").strip()
_admin_tokens: set[str] = set()
CORS_ORIGINS = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]


def serialize_doc(doc: dict) -> dict:
    """Convert MongoDB ObjectId fields into JSON-safe strings."""
    cleaned = {}
    for key, value in doc.items():
        if key == "_id":
            cleaned["id"] = str(value)
        elif isinstance(value, ObjectId):
            cleaned[key] = str(value)
        elif isinstance(value, datetime):
            cleaned[key] = value.isoformat()
        else:
            cleaned[key] = value
    return cleaned


def generate_order_number() -> str:
    year = datetime.now(timezone.utc).year
    token = secrets.token_hex(3).upper()
    return f"RBK-{year}-{token}"


def calculate_shipping(subtotal: int) -> int:
    if subtotal <= 0:
        return 0
    return 0 if subtotal >= FREE_SHIPPING_THRESHOLD else SHIPPING_FEE


def razorpay_enabled() -> bool:
    return bool(RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET)


def send_contact_email(payload: ContactRequest) -> bool:
    user = os.getenv("GMAIL_USER", "").strip()
    password = os.getenv("GMAIL_APP_PASSWORD", "").strip()
    to_email = os.getenv("CONTACT_EMAIL", "").strip()
    if not (user and password and to_email):
        return False

    msg = EmailMessage()
    msg["Subject"] = f"New Contact Us Message - {payload.name}"
    msg["From"] = f"Rebikon Website <{user}>"
    msg["To"] = to_email
    msg["Reply-To"] = str(payload.email)
    msg.set_content(
        "\n".join(
            [
                "New contact message",
                "",
                f"Name: {payload.name}",
                f"Email: {payload.email}",
                f"Phone: {payload.phone}",
                f"Subject: {payload.subject}",
                "",
                payload.message,
            ]
        )
    )

    try:
        with smtplib.SMTP_SSL("smtp.gmail.com", 465, timeout=10) as smtp:
            smtp.login(user, password)
            smtp.send_message(msg)
        return True
    except Exception as exc:
        print(f"Optional email notification failed: {exc}")
        return False


def ensure_db():
    try:
        return get_db()
    except PyMongoError as exc:
        raise HTTPException(
            status_code=503,
            detail="Database connection failed. Please ensure MongoDB is running.",
        ) from exc


@asynccontextmanager
async def lifespan(_: FastAPI):
    try:
        init_db()
    except PyMongoError as exc:
        print(
            "Warning: Could not connect to MongoDB on startup. "
            f"Make sure MongoDB is running ({exc})."
        )
    yield


app = FastAPI(
    title="Rebikon Skincare API",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {
        "message": "Rebikon Skincare API is running",
        "docs": "/docs",
        "health": "/api/health",
        "products": "/api/products",
    }


@app.get("/api/health")
def health_check():
    connected = check_connection()
    return {
        "status": "ok" if connected else "degraded",
        "database": DB_NAME,
        "mongoConnected": connected,
        "paymentMode": "razorpay" if razorpay_enabled() else "demo",
        "freeShippingThreshold": FREE_SHIPPING_THRESHOLD,
        "shippingFee": SHIPPING_FEE,
    }


@app.get("/api/products")
def list_products():
    db = ensure_db()
    try:
        docs = list(db.products.find().sort("sortOrder", 1))
        return {
            "products": [serialize_doc(doc) for doc in docs],
            "freeShippingThreshold": FREE_SHIPPING_THRESHOLD,
            "shippingFee": SHIPPING_FEE,
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Could not load products from MongoDB.") from exc


@app.get("/api/products/{slug}")
def get_product(slug: str):
    db = ensure_db()
    try:
        product = db.products.find_one({"slug": slug})
        if not product:
            raise HTTPException(status_code=404, detail="Product not found.")
        reviews = list(db.reviews.find({"product": slug}))
        related = list(
            db.products.find({"slug": {"$ne": slug}}).sort("sortOrder", 1).limit(3)
        )
        return {
            "product": serialize_doc(product),
            "reviews": [serialize_doc(r) for r in reviews],
            "related": [serialize_doc(p) for p in related],
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Could not load product from MongoDB.") from exc


@app.get("/api/reviews")
def list_reviews(product: Optional[str] = Query(default=None)):
    db = ensure_db()
    try:
        query = {"product": product} if product else {}
        reviews = list(db.reviews.find(query))
        return {"reviews": [serialize_doc(r) for r in reviews]}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Could not load reviews from MongoDB.") from exc


@app.get("/api/ingredients")
def list_ingredients():
    return {"ingredients": HOME_INGREDIENTS}


@app.post("/api/orders", status_code=201)
def create_order(payload: CreateOrderRequest):
    db = ensure_db()

    # Merge duplicate slugs if sent
    requested_qty: dict[str, int] = {}
    for item in payload.items:
        requested_qty[item.slug] = requested_qty.get(item.slug, 0) + item.quantity

    order_items = []
    subtotal = 0
    mrp_total = 0

    try:
        for slug, qty in requested_qty.items():
            product = db.products.find_one({"slug": slug})
            if not product:
                raise HTTPException(status_code=400, detail=f"Product '{slug}' not found.")
            if not product.get("inStock", True):
                raise HTTPException(
                    status_code=400,
                    detail=f"{product['name']} is currently out of stock.",
                )

            price = int(product["price"])
            original_price = int(product.get("originalPrice", price))
            line_total = price * qty
            subtotal += line_total
            mrp_total += original_price * qty

            order_items.append(
                {
                    "slug": product["slug"],
                    "sku": product.get("sku", ""),
                    "name": product["name"],
                    "volume": product.get("volume", ""),
                    "image": product.get("listingImage") or (product.get("images") or [""])[0],
                    "price": price,
                    "originalPrice": original_price,
                    "quantity": qty,
                    "lineTotal": line_total,
                }
            )

        discount_savings = max(0, mrp_total - subtotal)
        shipping_fee = calculate_shipping(subtotal)
        total = subtotal + shipping_fee

        now = datetime.now(timezone.utc)
        order_number = generate_order_number()

        is_cod = payload.paymentMethod == "cod"
        order_doc = {
            "orderNumber": order_number,
            "items": order_items,
            "customer": {
                "fullName": payload.customer.fullName.strip(),
                "email": str(payload.customer.email).lower().strip(),
                "phone": payload.customer.phone,
            },
            "address": {
                "street": payload.address.street.strip(),
                "landmark": (payload.address.landmark or "").strip(),
                "city": payload.address.city.strip(),
                "state": payload.address.state.strip(),
                "pincode": payload.address.pincode,
            },
            "pricing": {
                "mrpTotal": mrp_total,
                "subtotal": subtotal,
                "savings": discount_savings,
                "shippingFee": shipping_fee,
                "codFee": 0,
                "total": total,
                "currency": "INR",
            },
            "payment": {
                "method": payload.paymentMethod,
                "channel": None if is_cod else (payload.onlineChannel or "upi"),
                "status": "pending_cod" if is_cod else "awaiting_payment",
                "mode": "cod" if is_cod else ("razorpay" if razorpay_enabled() else "demo"),
                "transactionId": None,
                "detail": None,
                "paidAt": None,
            },
            "orderStatus": "confirmed" if is_cod else "payment_pending",
            "orderSource": payload.orderSource,
            "notes": (payload.notes or "").strip(),
            "createdAt": now,
            "updatedAt": now,
        }

        result = db.orders.insert_one(order_doc)
        order_doc["_id"] = result.inserted_id
        return {
            "success": True,
            "order": serialize_doc(order_doc),
            "paymentMode": order_doc["payment"]["mode"],
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to save order in MongoDB.") from exc


@app.get("/api/orders")
def search_orders(query: str = Query(..., min_length=3, max_length=120)):
    db = ensure_db()
    cleaned = query.strip()
    lower = cleaned.lower()
    digits = "".join(ch for ch in cleaned if ch.isdigit())

    filters = [
        {"orderNumber": cleaned.upper()},
        {"customer.email": lower},
    ]
    if len(digits) >= 10:
        filters.append({"customer.phone": digits[-10:]})

    try:
        docs = list(
            db.orders.find({"$or": filters}).sort("createdAt", -1).limit(20)
        )
        return {"orders": [serialize_doc(doc) for doc in docs]}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to search orders.") from exc


@app.get("/api/orders/{order_ref}")
def get_order(order_ref: str):
    db = ensure_db()
    ref = order_ref.strip()
    try:
        doc = db.orders.find_one({"orderNumber": ref.upper()})
        if not doc and ObjectId.is_valid(ref):
            doc = db.orders.find_one({"_id": ObjectId(ref)})
        if not doc:
            raise HTTPException(status_code=404, detail="Order not found.")
        return {"order": serialize_doc(doc)}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to load order.") from exc


@app.post("/api/payments/create-order")
def create_payment_order(payload: CreatePaymentOrderRequest):
    db = ensure_db()
    try:
        order = db.orders.find_one({"orderNumber": payload.orderNumber.upper()})
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")
        if order["payment"]["method"] != "online":
            raise HTTPException(status_code=400, detail="This order uses Cash on Delivery.")
        if order["payment"]["status"] == "paid":
            return {
                "alreadyPaid": True,
                "orderNumber": order["orderNumber"],
                "amount": order["pricing"]["total"],
            }

        amount_inr = int(order["pricing"]["total"])
        amount_paise = amount_inr * 100

        if razorpay_enabled():
            import razorpay  # Imported only when configured

            client = razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))
            rp_order = client.order.create(
                {
                    "amount": amount_paise,
                    "currency": "INR",
                    "receipt": order["orderNumber"],
                }
            )
            db.orders.update_one(
                {"_id": order["_id"]},
                {
                    "$set": {
                        "payment.gatewayOrderId": rp_order["id"],
                        "updatedAt": datetime.now(timezone.utc),
                    }
                },
            )
            return {
                "mode": "razorpay",
                "keyId": RAZORPAY_KEY_ID,
                "gatewayOrderId": rp_order["id"],
                "amount": amount_inr,
                "amountPaise": amount_paise,
                "currency": "INR",
                "orderNumber": order["orderNumber"],
            }

        # Safe built-in demo / test mode when Razorpay keys are not set
        demo_order_id = f"DEMO-{secrets.token_hex(4).upper()}"
        db.orders.update_one(
            {"_id": order["_id"]},
            {
                "$set": {
                    "payment.gatewayOrderId": demo_order_id,
                    "updatedAt": datetime.now(timezone.utc),
                }
            },
        )
        return {
            "mode": "demo",
            "gatewayOrderId": demo_order_id,
            "amount": amount_inr,
            "amountPaise": amount_paise,
            "currency": "INR",
            "orderNumber": order["orderNumber"],
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to initialize payment.") from exc


@app.post("/api/payments/verify")
def verify_payment(payload: VerifyPaymentRequest):
    db = ensure_db()
    try:
        order = db.orders.find_one({"orderNumber": payload.orderNumber.upper()})
        if not order:
            raise HTTPException(status_code=404, detail="Order not found.")

        now = datetime.now(timezone.utc)

        if razorpay_enabled():
            if not (
                payload.razorpayOrderId
                and payload.razorpayPaymentId
                and payload.razorpaySignature
            ):
                raise HTTPException(
                    status_code=400, detail="Missing Razorpay payment signature."
                )

            message = f"{payload.razorpayOrderId}|{payload.razorpayPaymentId}".encode()
            expected = hmac.new(
                RAZORPAY_KEY_SECRET.encode(), message, hashlib.sha256
            ).hexdigest()
            if not hmac.compare_digest(expected, payload.razorpaySignature):
                raise HTTPException(
                    status_code=400, detail="Payment verification failed."
                )
            txn_id = payload.razorpayPaymentId
            mode = "razorpay"
        else:
            txn_id = f"TXN-{secrets.token_hex(5).upper()}"
            mode = "demo"

        # Never store full card numbers or CVV — only a safe masked label
        safe_detail = (payload.paymentDetail or "").strip()[:60]

        db.orders.update_one(
            {"_id": order["_id"]},
            {
                "$set": {
                    "payment.status": "paid",
                    "payment.mode": mode,
                    "payment.channel": payload.paymentChannel,
                    "payment.transactionId": txn_id,
                    "payment.detail": safe_detail,
                    "payment.paidAt": now,
                    "orderStatus": "confirmed",
                    "updatedAt": now,
                }
            },
        )

        updated = db.orders.find_one({"_id": order["_id"]})
        return {
            "success": True,
            "order": serialize_doc(updated),
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to confirm payment.") from exc


@app.post("/api/contact", status_code=201)
def submit_contact(payload: ContactRequest):
    db = ensure_db()
    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name.strip(),
        "email": str(payload.email).lower().strip(),
        "phone": payload.phone.strip(),
        "subject": payload.subject.strip(),
        "message": payload.message.strip(),
        "createdAt": now,
    }
    try:
        result = db.contacts.insert_one(doc)
        email_sent = send_contact_email(payload)
        return {
            "success": True,
            "id": str(result.inserted_id),
            "emailSent": email_sent,
            "message": "Your message has been sent successfully.",
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Could not save your message.") from exc


@app.post("/api/bulk-inquiry", status_code=201)
def submit_bulk_inquiry(payload: BulkInquiryRequest):
    db = ensure_db()
    now = datetime.now(timezone.utc)
    doc = {
        "name": payload.name.strip(),
        "email": str(payload.email).lower().strip(),
        "phone": payload.phone.strip(),
        "business": payload.business.strip(),
        "city": payload.city.strip(),
        "message": payload.message.strip(),
        "items": [item.model_dump() for item in payload.items],
        "createdAt": now,
    }
    try:
        result = db.bulk_inquiries.insert_one(doc)
        return {
            "success": True,
            "id": str(result.inserted_id),
            "message": "Bulk order inquiry received successfully.",
        }
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Could not save bulk inquiry.") from exc



def _slugify(text: str) -> str:
    cleaned = "".join(ch.lower() if ch.isalnum() else "-" for ch in text.strip())
    while "--" in cleaned:
        cleaned = cleaned.replace("--", "-")
    return cleaned.strip("-") or f"product-{secrets.token_hex(2)}"


def _require_admin(x_admin_token: Optional[str]) -> None:
    if not x_admin_token or x_admin_token not in _admin_tokens:
        raise HTTPException(status_code=401, detail="Admin authentication required.")


@app.post("/api/admin/login")
def admin_login(payload: AdminLoginRequest):
    if payload.username != ADMIN_USERNAME or payload.password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="Invalid admin username or password.")
    token = secrets.token_urlsafe(32)
    _admin_tokens.add(token)
    return {"success": True, "token": token, "username": ADMIN_USERNAME}


@app.get("/api/admin/orders")
def admin_list_orders(x_admin_token: Optional[str] = Header(default=None)):
    _require_admin(x_admin_token)
    db = ensure_db()
    try:
        docs = list(db.orders.find().sort("createdAt", -1).limit(200))
        return {"orders": [serialize_doc(doc) for doc in docs]}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to load orders.") from exc


@app.patch("/api/admin/orders/{order_number}")
def admin_update_order(
    order_number: str,
    payload: AdminOrderStatusUpdate,
    x_admin_token: Optional[str] = Header(default=None),
):
    _require_admin(x_admin_token)
    db = ensure_db()
    updates: dict = {"updatedAt": datetime.now(timezone.utc)}
    if payload.orderStatus:
        updates["orderStatus"] = payload.orderStatus
    if payload.paymentStatus:
        updates["payment.status"] = payload.paymentStatus
        if payload.paymentStatus == "paid":
            updates["payment.paidAt"] = datetime.now(timezone.utc)

    try:
        result = db.orders.update_one(
            {"orderNumber": order_number.upper()}, {"$set": updates}
        )
        if result.matched_count == 0:
            raise HTTPException(status_code=404, detail="Order not found.")
        updated = db.orders.find_one({"orderNumber": order_number.upper()})
        return {"success": True, "order": serialize_doc(updated)}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to update order.") from exc


@app.post("/api/admin/products", status_code=201)
def admin_create_product(
    payload: AdminProductCreate,
    x_admin_token: Optional[str] = Header(default=None),
):
    _require_admin(x_admin_token)
    db = ensure_db()
    slug = _slugify(payload.slug or payload.name)
    try:
        if db.products.find_one({"slug": slug}):
            slug = f"{slug}-{secrets.token_hex(2)}"
        count = db.products.count_documents({})
        clean_images = [u.strip() for u in (payload.images or []) if u and u.strip()][:10]
        if not clean_images and (payload.imageUrl or "").strip():
            clean_images = [payload.imageUrl.strip()]
        if not clean_images:
            clean_images = ["/products/facewash/listing.png"]
        primary_img = clean_images[0]

        clean_highlights = [h.strip() for h in (payload.highlights or []) if h and h.strip()]
        clean_benefits = [b.strip() for b in (payload.benefits or []) if b and b.strip()]
        clean_how_to_use = [s.strip() for s in (payload.howToUse or []) if s and s.strip()]
        clean_badges = [b.strip() for b in (payload.badges or []) if b and b.strip()]

        mrp = payload.originalPrice if (payload.originalPrice and payload.originalPrice >= payload.price) else payload.price

        doc = {
            "slug": slug,
            "name": payload.name.strip(),
            "fullTitle": payload.name.strip(),
            "tagline": (payload.tagline or "").strip() or "Everyday Skincare",
            "shortDescription": (payload.shortDescription or "").strip() or payload.benefit.strip(),
            "description": (payload.description or "").strip() or payload.benefit.strip(),
            "price": payload.price,
            "originalPrice": mrp,
            "stock": payload.stock,
            "inStock": payload.stock > 0,
            "benefit": payload.benefit.strip(),
            "volume": (payload.volume or "").strip() or "100 g",
            "sku": (payload.sku or "").strip() or f"RBK-{secrets.token_hex(3).upper()}",
            "heroImage": primary_img,
            "listingImage": primary_img,
            "images": clean_images,
            "badges": clean_badges or ["Made in India", "Cruelty Free"],
            "highlights": clean_highlights or [payload.benefit.strip()],
            "benefits": clean_benefits or [payload.benefit.strip()],
            "howToUse": clean_how_to_use or ["Apply evenly to clean skin.", "Use daily for best results."],
            "ingredients": [],
            "specs": [],
            "faqs": [],
            "marketplaces": [],
            "sortOrder": count + 1,
        }
        result = db.products.insert_one(doc)
        doc["_id"] = result.inserted_id
        return {"success": True, "product": serialize_doc(doc)}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to create product.") from exc


@app.put("/api/admin/products/{slug}")
def admin_update_product(
    slug: str,
    payload: AdminProductCreate,
    x_admin_token: Optional[str] = Header(default=None),
):
    _require_admin(x_admin_token)
    db = ensure_db()
    try:
        existing = db.products.find_one({"slug": slug})
        if not existing:
            raise HTTPException(status_code=404, detail="Product not found.")

        clean_images = [u.strip() for u in (payload.images or []) if u and u.strip()][:10]
        if not clean_images and (payload.imageUrl or "").strip():
            clean_images = [payload.imageUrl.strip()]
        if not clean_images:
            clean_images = existing.get("images") or ["/products/facewash/listing.png"]
        primary_img = clean_images[0]

        clean_highlights = [h.strip() for h in (payload.highlights or []) if h and h.strip()]
        clean_benefits = [b.strip() for b in (payload.benefits or []) if b and b.strip()]
        clean_how_to_use = [s.strip() for s in (payload.howToUse or []) if s and s.strip()]
        clean_badges = [b.strip() for b in (payload.badges or []) if b and b.strip()]

        mrp = payload.originalPrice if (payload.originalPrice and payload.originalPrice >= payload.price) else payload.price

        updates = {
            "name": payload.name.strip(),
            "fullTitle": payload.name.strip(),
            "tagline": (payload.tagline or "").strip() or existing.get("tagline", "Everyday Skincare"),
            "shortDescription": (payload.shortDescription or "").strip() or payload.benefit.strip(),
            "description": (payload.description or "").strip() or payload.benefit.strip(),
            "price": payload.price,
            "originalPrice": mrp,
            "stock": payload.stock,
            "inStock": payload.stock > 0,
            "benefit": payload.benefit.strip(),
            "volume": (payload.volume or "").strip() or existing.get("volume", "100 g"),
            "sku": (payload.sku or "").strip() or existing.get("sku", ""),
            "heroImage": primary_img,
            "listingImage": primary_img,
            "images": clean_images,
            "badges": clean_badges or existing.get("badges", ["Made in India", "Cruelty Free"]),
            "highlights": clean_highlights or existing.get("highlights", [payload.benefit.strip()]),
            "benefits": clean_benefits or existing.get("benefits", [payload.benefit.strip()]),
            "howToUse": clean_how_to_use or existing.get("howToUse", ["Apply evenly to clean skin."]),
        }

        db.products.update_one({"slug": slug}, {"$set": updates})
        updated = db.products.find_one({"slug": slug})
        return {"success": True, "product": serialize_doc(updated)}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to update product.") from exc


@app.delete("/api/admin/products/{slug}")
def admin_delete_product(
    slug: str,
    x_admin_token: Optional[str] = Header(default=None),
):
    _require_admin(x_admin_token)
    db = ensure_db()
    try:
        result = db.products.delete_one({"slug": slug})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Product not found.")
        return {"success": True, "deletedSlug": slug}
    except PyMongoError as exc:
        raise HTTPException(status_code=503, detail="Failed to delete product.") from exc
