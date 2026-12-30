# Rebikon Skincare — Full-Stack Storefront

Clean full-stack e-commerce storefront for **Rebikon Skincare**, built with:
- **Frontend:** React (`.jsx` only) + Vite + Simple Vanilla CSS
- **Backend:** Python FastAPI
- **Database:** MongoDB (`pymongo`)

## Features
- Product catalog, detailed product galleries, ingredients, routine, FAQs, and customer reviews loaded from MongoDB
- **Add to Cart** with slide-over Cart Drawer, Cart Page, quantity controls, removal, and free shipping indicator (free above ₹499)
- **Buy Now** express checkout from any product card, hero slide, or product detail page (preserves your existing cart)
- **Checkout** with contact details, Indian shipping address (state selector & PIN validation), and order notes
- **Payment Options:**
  - **Cash on Delivery (COD)** — ₹0 fee, instant confirmation
  - **Online Payment** — UPI, Credit/Debit Card, and Net Banking (runs in safe demo/test mode by default; supports live Razorpay if keys are set in `backend/.env`)
- **Order Confirmation & Receipt** (printable) and **Track Orders** lookup by Order ID, email, or mobile number
- **Contact Form** and **Bulk Order Inquiry** saved to MongoDB (optional Gmail SMTP email notification)

## Project Structure

```
rebikon_website-main/
├── backend/
│   ├── main.py              # FastAPI app & REST API endpoints
│   ├── database.py          # MongoDB connection, indexes & auto-seeding
│   ├── models.py            # Pydantic validation schemas
│   ├── seed_data.py         # Rebikon products, reviews & ingredients
│   ├── requirements.txt     # Python dependencies
│   └── .env.example         # Environment configuration template
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js       # Proxies /api -> http://127.0.0.1:8000
    ├── public/              # Brand logo, favicons, founder & product images
    └── src/
        ├── main.jsx
        ├── App.jsx
        ├── api.js
        ├── context/CartContext.jsx
        ├── data/siteConfig.js
        ├── styles/style.css
        ├── components/      # Reusable JSX components
        └── pages/           # All page views
```

## Setup & Run Locally

### 1. Start MongoDB
Make sure MongoDB is running locally (`mongodb://localhost:27017`), or use a MongoDB Atlas connection string in `backend/.env`.

### 2. Run FastAPI Backend
```bash
cd backend
python -m venv venv
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # (or cp on macOS/Linux) and edit MONGO_URI if needed
uvicorn main:app --reload --port 8000
```
- API Docs: http://127.0.0.1:8000/docs
- Health Check: http://127.0.0.1:8000/api/health
- Products and reviews are **automatically seeded** into MongoDB on first startup.

### 3. Run React Frontend
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## Key API Endpoints
| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server, MongoDB & payment mode status |
| `GET` | `/api/products` | List all products |
| `GET` | `/api/products/{slug}` | Single product, reviews & related items |
| `GET` | `/api/reviews` | All testimonials (optional `?product=slug`) |
| `GET` | `/api/ingredients` | Homepage featured ingredients |
| `POST` | `/api/orders` | Create COD or Online order (server-side totals) |
| `GET` | `/api/orders?query=...` | Search orders by Order ID, email, or phone |
| `GET` | `/api/orders/{order_ref}` | Fetch a single order receipt |
| `POST` | `/api/payments/create-order` | Start online payment (demo or Razorpay) |
| `POST` | `/api/payments/verify` | Verify online payment & confirm order |
| `POST` | `/api/contact` | Save general inquiry to MongoDB |
| `POST` | `/api/bulk-inquiry` | Save bulk order inquiry to MongoDB |

> **Note:** In demo payment mode, card numbers and CVV values are **never sent to or stored on the backend**. To enable live Razorpay payments, install `razorpay` and set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env`.
