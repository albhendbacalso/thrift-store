import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPeso } from '../utils/currency';
import { ORDER_STATUS_TEXT, formatOrderDate } from '../utils/orders';

const SOURCE_TEXT = { offer: 'Offer price', asking: 'Asking price' };

export default function OrderDetailPage() {
  const { id } = useParams();
  const { token } = useAuth();
  const [order, setOrder] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  const loadOrder = useCallback(
    async (signal) => {
      try {
        const json = await apiRequest(`/orders/${id}`, { token, signal });
        setOrder(json.data);
        setStatus('ready');
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        if (err.code === 'ORDER_NOT_FOUND') {
          setStatus('notFound');
          return;
        }
        setError(`${err.code}: ${err.message}`);
        setStatus('error');
      }
    },
    [id, token]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOrder(controller.signal);
    return () => controller.abort();
  }, [loadOrder]);

  if (status === 'loading') return <p>Loading order...</p>;

  if (status === 'notFound') {
    return (
      <section>
        <h2>Order not found</h2>
        <p>
          <Link to="/orders">Back to my orders</Link>
        </p>
      </section>
    );
  }

  if (status === 'error') return <p role="alert">{error}</p>;

  const address = order.shippingAddress;

  return (
    <section className="order-detail">
      <h2>Order details</h2>
      <p className="order-item__status">{ORDER_STATUS_TEXT[order.status] || order.status}</p>
      <p>Placed {formatOrderDate(order.createdAt)}</p>
      {order.paidAt && <p>Paid {formatOrderDate(order.paidAt)}</p>}

      <h3>Items</h3>
      <ul className="checkout-summary">
        {order.items.map((item) => (
          <li key={String(item.product)}>
            {item.name} · {formatPeso(item.unitPriceCentavos)}{' '}
            <small>({SOURCE_TEXT[item.source] || item.source})</small>
          </li>
        ))}
      </ul>
      <p className="cart-total">Total: {formatPeso(order.totalCentavos)}</p>

      <h3>Shipping to</h3>
      <p>
        {address.fullName}
        <br />
        {address.phone}
        <br />
        {address.addressLine}, {address.city}, {address.province} {address.postalCode}
      </p>

      <p>
        <button type="button" onClick={() => loadOrder()}>
          Refresh status
        </button>
      </p>
      <p>
        <Link to="/orders">Back to my orders</Link>
      </p>
    </section>
  );
}