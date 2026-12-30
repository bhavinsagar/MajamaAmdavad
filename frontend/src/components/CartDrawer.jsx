import { Link, useNavigate } from "react-router-dom";
import { useCart } from "../context/CartContext.jsx";
import { formatINR } from "../data/siteConfig.js";

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    totals,
    drawerOpen,
    setDrawerOpen,
    updateQuantity,
    removeFromCart,
  } = useCart();

  if (!drawerOpen) return null;

  function goToCheckout() {
    setDrawerOpen(false);
    navigate("/checkout");
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping cart"
      onClick={() => setDrawerOpen(false)}
    >
      <aside className="cart-drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Your Cart ({totals.itemCount})</h2>
          <button
            type="button"
            className="icon-close"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
          >
            ×
          </button>
        </div>

        <div className="shipping-banner">
          {totals.subtotal === 0 ? (
            <>Free delivery on orders of ₹499 and above.</>
          ) : totals.amountForFreeShipping > 0 ? (
            <>
              Add <strong>{formatINR(totals.amountForFreeShipping)}</strong> more to get{" "}
              <strong>FREE delivery</strong>.
            </>
          ) : (
            <>You unlocked <strong>FREE delivery</strong> on this order!</>
          )}
        </div>

        <div className="drawer-items">
          {items.length === 0 ? (
            <div className="empty-state" style={{ border: "none", background: "transparent" }}>
              <h3>Your cart is empty</h3>
              <p>Add your favorite Rebikon essentials to get started.</p>
              <Link
                to="/products"
                className="btn btn-primary"
                onClick={() => setDrawerOpen(false)}
              >
                Shop Products →
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div key={item.slug} className="drawer-item">
                <img src={item.image} alt={item.name} />
                <div>
                  <Link
                    to={`/products/${item.slug}`}
                    className="drawer-item-title"
                    onClick={() => setDrawerOpen(false)}
                  >
                    {item.name}
                  </Link>
                  <p className="drawer-item-meta">
                    {item.volume} · {formatINR(item.price)}
                  </p>
                  <div className="drawer-item-bottom">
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
              </div>
            ))
          )}
        </div>

        {items.length > 0 && (
          <div className="drawer-footer">
            <div className="summary-row">
              <span>Subtotal</span>
              <span>{formatINR(totals.subtotal)}</span>
            </div>
            {totals.savings > 0 && (
              <div className="summary-row savings">
                <span>You save</span>
                <span>−{formatINR(totals.savings)}</span>
              </div>
            )}
            <div className="summary-row">
              <span>Delivery</span>
              <span>{totals.shippingFee === 0 ? "FREE" : formatINR(totals.shippingFee)}</span>
            </div>
            <div className="summary-row total">
              <span>Total</span>
              <span>{formatINR(totals.total)}</span>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-block"
              onClick={goToCheckout}
            >
              Proceed to Checkout →
            </button>
            <Link
              to="/cart"
              className="btn btn-outline btn-block"
              onClick={() => setDrawerOpen(false)}
            >
              View Full Cart
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}

