import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCart } from '../context/CartContext.jsx';
import { formatPeso } from '../utils/currency';

function formatCountdown(ms) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, '0')}`;
}

// Shows time left on one hold. When it runs out, asks the server for the
// current cart. The server decides whether the hold is really gone.
function HoldTimer({ expiresAt, onExpire }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const remaining = new Date(expiresAt).getTime() - now;
  const expired = remaining <= 0;

  useEffect(() => {
    if (expired) onExpire();
  }, [expired, onExpire]);

  return (
    <p className="hold-timer" aria-live="polite">
      {expired ? 'Hold expired' : `Held for ${formatCountdown(remaining)}`}
    </p>
  );
}

export default function CartPage() {
  const { cart, loading, error, refresh, removeItem } = useCart();
  const [removingId, setRemovingId] = useState(null);
  const [actionError, setActionError] = useState(null);

  async function handleRemove(productId) {
    setActionError(null);
    setRemovingId(productId);
    try {
      await removeItem(productId);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setRemovingId(null);
    }
  }

  if (loading && cart.items.length === 0) {
    return <p>Loading your cart...</p>;
  }

  if (cart.items.length === 0) {
    return (
      <section className="cart-page">
        <h2>Your cart</h2>
        <p>Your cart is empty.</p>
        <p>
          <Link to="/products">Browse the shop</Link>
        </p>
      </section>
    );
  }

  return (
    <section className="cart-page">
      <h2>Your cart</h2>

      {error && <p role="alert">{error.message}</p>}
      {actionError && <p role="alert">{actionError}</p>}

      <ul className="cart-list">
        {cart.items.map((item) => (
          <li key={item.product._id} className="cart-item">
            <div className="cart-item__info">
              <Link to={`/products/${item.product._id}`}>{item.product.name}</Link>
              <p className="cart-item__meta">
                Size {item.product.size} · {formatPeso(item.product.priceCentavos)}
              </p>
              <HoldTimer expiresAt={item.holdExpiresAt} onExpire={refresh} />
            </div>
            <button
              type="button"
              onClick={() => handleRemove(item.product._id)}
              disabled={removingId === item.product._id}
            >
              {removingId === item.product._id ? 'Removing...' : 'Remove'}
            </button>
          </li>
        ))}
      </ul>

      <p className="cart-total">Subtotal: {formatPeso(cart.subtotalCentavos)}</p>
      <p className="cart-note">
        Items are held for 15 minutes. After that they may be released to other shoppers.
      </p>
      <Link to="/checkout" className="button-link">
        Checkout
      </Link>
    </section>
  );
}