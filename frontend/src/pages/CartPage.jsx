import { Link } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";

export default function CartPage() {
  const { items, totals, updateQuantity, removeFromCart, clearCart } = useCart();

  return (
    <>
      <section className="page-hero">
        <div className="container">
          <p className="eyebrow">Shopping Bag</p>
          <h1 className="page-title">Your Cart</h1>
          <p className="page-subtitle">
            {totals.itemCount === 0
              ? "Your bag is currently empty."
              : `${totals.itemCount} item${totals.itemCount > 1 ? "s" : ""} ready for checkout.`}
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {items.length === 0 ? (
            <div className="empty-state">
              <h2>Nothing in your cart yet</h2>
              <p>Browse our everyday skincare essentials and add them to your cart.</p>
              <Link to="/products" className="btn btn-primary">
                Shop Products →
              </Link>
            </div>
          ) : (
            <div className="shop-layout">
              <div className="panel">
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 20,
                    paddingBottom: 14,
                    borderBottom: "1px solid var(--line)",
                  }}
                >
                  <p className="form-note">
                    {totals.amountForFreeShipping > 0 ? (
                      <>
                        Add <strong>{formatINR(totals.amountForFreeShipping)}</strong> more for{" "}
                        <strong>FREE delivery</strong>.
                      </>
                    ) : (
                      <strong>You unlocked FREE delivery on this order!</strong>
                    )}
                  </p>
                  <button type="button" className="remove-link" onClick={clearCart}>
                    Clear cart
                  </button>
                </div>

                {items.map((item) => (
                  <article key={item.slug} className="cart-table-item">
                    <Link to={`/products/${item.slug}`}>
                      <img src={item.image} alt={item.name} />
                    </Link>

                    <div>
                      <Link
                        to={`/products/${item.slug}`}
                        className="font-display"
                        style={{ fontSize: "1.45rem", fontWeight: 500 }}
                      >
                        {item.name}
                      </Link>
                      <p className="form-note" style={{ marginTop: 4 }}>
                        {item.volume} · {formatINR(item.price)} each
                        {item.originalPrice > item.price && (
                          <span className="price-mrp">{formatINR(item.originalPrice)}</span>
                        )}
                      </p>

                      <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 16 }}>
                        <div className="qty-control">
                          <button
                            type="button"
                            aria-label="Decrease quantity"
                            onClick={() => updateQuantity(item.slug, item.quantity - 1)}
                          >
                            −
                          </button>
                          <span>{item.quantity}</span>
                          <button
                            type="button"
                            aria-label="Increase quantity"
                            onClick={() => updateQuantity(item.slug, item.quantity + 1)}
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          className="remove-link"
                          onClick={() => removeFromCart(item.slug)}
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="cart-line-price" style={{ textAlign: "right" }}>
                      <strong>{formatINR(item.price * item.quantity)}</strong>
                    </div>
                  </article>
                ))}
              </div>

              <aside className="summary-box">
                <h2 className="panel-title" style={{ marginBottom: 4 }}>
                  Order Summary
                </h2>
                <div className="summary-row">
                  <span>MRP Total</span>
                  <span>{formatINR(totals.mrpTotal)}</span>
                </div>
                {totals.savings > 0 && (
                  <div className="summary-row savings">
                    <span>Product Discount</span>
                    <span>−{formatINR(totals.savings)}</span>
                  </div>
                )}
                <div className="summary-row">
                  <span>Subtotal</span>
                  <span>{formatINR(totals.subtotal)}</span>
                </div>
                <div className="summary-row">
                  <span>Delivery Charges</span>
                  <span>{totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}</span>
                </div>
                <div className="summary-row total">
                  <span>Grand Total</span>
                  <span>{formatINR(totals.total)}</span>
                </div>
                <Link to="/checkout" className="btn btn-primary btn-block">
                  Proceed to Checkout →
                </Link>
                <Link to="/products" className="btn btn-outline btn-block">
                  Continue Shopping
                </Link>
                <p className="form-note" style={{ textAlign: "center" }}>
                  Cash on Delivery (COD) available · Free Delivery
                </p>
              </aside>
            </div>
          )}
        </div>
      </section>
    </>
  );
}

