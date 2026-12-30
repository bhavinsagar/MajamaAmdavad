import re
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field, field_validator


class OrderItemInput(BaseModel):
    slug: str = Field(..., min_length=1, max_length=60)
    quantity: int = Field(..., ge=1, le=20)


class CustomerInput(BaseModel):
    fullName: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=10, max_length=15)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if len(digits) == 12 and digits.startswith("91"):
            digits = digits[2:]
        if len(digits) != 10:
            raise ValueError("Please enter a valid 10-digit mobile number.")
        return digits


class AddressInput(BaseModel):
    street: str = Field(..., min_length=5, max_length=250)
    landmark: Optional[str] = Field(default="", max_length=120)
    city: str = Field(..., min_length=2, max_length=80)
    state: str = Field(..., min_length=2, max_length=80)
    pincode: str = Field(..., min_length=6, max_length=10)

    @field_validator("pincode")
    @classmethod
    def validate_pincode(cls, value: str) -> str:
        digits = re.sub(r"\D", "", value)
        if len(digits) != 6:
            raise ValueError("Please enter a valid 6-digit PIN code.")
        return digits


class CreateOrderRequest(BaseModel):
    items: List[OrderItemInput] = Field(..., min_length=1)
    customer: CustomerInput
    address: AddressInput
    paymentMethod: Literal["cod", "online"]
    onlineChannel: Optional[Literal["upi", "card", "netbanking"]] = None
    orderSource: Literal["cart", "buynow"] = "cart"
    notes: Optional[str] = Field(default="", max_length=500)


class CreatePaymentOrderRequest(BaseModel):
    orderNumber: str = Field(..., min_length=4, max_length=40)


class VerifyPaymentRequest(BaseModel):
    orderNumber: str = Field(..., min_length=4, max_length=40)
    paymentChannel: Literal["upi", "card", "netbanking"] = "upi"
    paymentDetail: Optional[str] = Field(default="", max_length=80)
    # Optional Razorpay fields when real keys are configured
    razorpayOrderId: Optional[str] = None
    razorpayPaymentId: Optional[str] = None
    razorpaySignature: Optional[str] = None


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    subject: str = Field(..., min_length=2, max_length=200)
    message: str = Field(..., min_length=5, max_length=5000)


class BulkItemInput(BaseModel):
    product: str = Field(..., min_length=2, max_length=120)
    quantity: int = Field(..., ge=1, le=100000)


class BulkInquiryRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=100)
    email: EmailStr
    phone: str = Field(..., min_length=7, max_length=20)
    business: str = Field(..., min_length=2, max_length=120)
    city: str = Field(..., min_length=2, max_length=80)
    message: str = Field(..., min_length=3, max_length=3000)
    items: List[BulkItemInput] = Field(..., min_length=1)


class AdminLoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=80)
    password: str = Field(..., min_length=1, max_length=120)


class AdminProductCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=160)
    slug: Optional[str] = Field(default="", max_length=80)
    tagline: Optional[str] = Field(default="", max_length=180)
    benefit: str = Field(..., min_length=2, max_length=240)
    shortDescription: Optional[str] = Field(default="", max_length=1000)
    description: Optional[str] = Field(default="", max_length=3000)
    price: int = Field(..., ge=1, le=1000000)
    originalPrice: Optional[int] = Field(default=None, ge=1, le=1000000)
    volume: Optional[str] = Field(default="", max_length=60)
    sku: Optional[str] = Field(default="", max_length=60)
    stock: int = Field(default=50, ge=0, le=100000)
    imageUrl: Optional[str] = Field(default="", max_length=500)
    images: Optional[List[str]] = None
    highlights: Optional[List[str]] = None
    benefits: Optional[List[str]] = None
    howToUse: Optional[List[str]] = None
    badges: Optional[List[str]] = None


class AdminOrderStatusUpdate(BaseModel):
    orderStatus: Optional[Literal["payment_pending", "confirmed", "processing", "shipped", "delivered", "cancelled"]] = None
    paymentStatus: Optional[Literal["awaiting_payment", "pending_cod", "paid", "voided"]] = None

