import os
from typing import Optional
from dotenv import load_dotenv
from pymongo import MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError
from seed_data import PRODUCTS, REVIEWS

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "rebikon_db")

_client: Optional[MongoClient] = None
_db: Optional[Database] = None


def get_client() -> MongoClient:
    global _client
    if _client is None:
        _client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=5000)
    return _client


def get_db() -> Database:
    global _db
    if _db is None:
        _db = get_client()[DB_NAME]
    return _db


def check_connection() -> bool:
    try:
        get_client().admin.command("ping")
        return True
    except PyMongoError:
        return False


def init_db() -> None:
    """Create indexes and seed default products & reviews if collections are empty."""
    db = get_db()

    # Ensure MongoDB is reachable before seeding
    get_client().admin.command("ping")

    # Helpful indexes
    db.products.create_index("slug", unique=True)
    db.orders.create_index("orderNumber", unique=True)
    db.orders.create_index("customer.email")
    db.orders.create_index("customer.phone")
    db.reviews.create_index("product")

    # Seed products when empty
    if PRODUCTS and db.products.count_documents({}) == 0:
        db.products.insert_many([dict(product) for product in PRODUCTS])
        print(f"Seeded {len(PRODUCTS)} products into MongoDB '{DB_NAME}'.")

    # Seed reviews when empty
    if REVIEWS and db.reviews.count_documents({}) == 0:
        db.reviews.insert_many([dict(review) for review in REVIEWS])
        print(f"Seeded {len(REVIEWS)} reviews into MongoDB '{DB_NAME}'.")

