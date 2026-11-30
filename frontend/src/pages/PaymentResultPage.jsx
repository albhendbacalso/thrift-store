import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPeso } from '../utils/currency';

// Chooses the message from the server's order status.
// The URL (success or cancelled) never decides whether the order is paid.
function describe(variant, status) {
  if (status === 'paid') {
    return { title: 'Payment confirmed', body: 'Thank you! Your order is confirmed.' };
  }
  if (status === 'pending_payment' && variant === 'cancelled') {
    return {
      title: 'Payment not completed',
      body: 'You left the payment page before finishing. You can try again from your cart.',
    };
  }
  if (status === 'pending_payment') {
    return {
      title: 'Confirming your payment',
      body: 'This can take a minute. Tap "Check again" shortly.',
    };
  }
  if (status === 'cancelled') {
    return { title: 'Order cancelled', body: 'This order was cancelled.' };
  }
  if (status === 'expired') {
    return { title: 'Order expired', body: 'The payment window closed. Please try again from your cart.' };
  }
  if (status === 'review_required') {
    return { title: 'Order under review', body: 'We need to check this order. We will contact you.' };
  }
  return { title: 'Order status', body: '' };
}

export default function PaymentResultPage({ variant }) {
  const [searchParams] = useSearchParams();
  const orderId = searchParams.get('orderId');
  const { token } = useAuth();
  const { refresh } = useCart();

  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [checking, setChecking] = useState(false);

  const loadOrder = useCallback(
    async (signal) => {
      if (!orderId) {
        setStatus('missing');
        return;
      }
      setChecking(true);
      try {
        const json = await apiRequest(`/orders/${orderId}`, { token, signal });
        setOrder(json.data);
        setStatus('ready');
        setError(null);
        // A paid order means the cart items were sold, so reload the cart.
        if (json.data.status === 'paid') refresh();
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(
          err.code === 'ORDER_NOT_FOUND' ? 'We could not find this order.' : `${err.code}: ${err.message}`
        );
        setStatus('error');
      } finally {
        setChecking(false);
      }
    },
    [orderId, token, refresh]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrder(controller.signal);
    return () => controller.abort();
  }, [loadOrder]);

  if (status === 'loading') return <p>Checking your order...</p>;

  if (status === 'missing') {
    return (
      <section>
        <h2>Order not found</h2>
        <p>
          <Link to="/products">Back to the shop</Link>
        </p>
      </section>
    );
  }

  if (status === 'error') return <p role="alert">{error}</p>;

  const text = describe(variant, order.status);

  return (
    <section className="payment-result">
      <h2>{text.title}</h2>
      <p>{text.body}</p>
      <p className="payment-result__total">Order total: {formatPeso(order.totalCentavos)}</p>
      <p className="cart-note">The status above comes from the server.</p>

      {order.status === 'pending_payment' && (
        <button type="button" onClick={() => loadOrder()} disabled={checking}>
          {checking ? 'Checking...' : 'Check again'}
        </button>
      )}

      <p>
        <Link to="/products">Back to the shop</Link>
      </p>
    </section>
  );
}