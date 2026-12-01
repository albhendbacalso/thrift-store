import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPeso } from '../utils/currency';
import { ORDER_STATUS_TEXT, formatOrderDate } from '../utils/orders';

export default function OrdersPage() {
  const { token } = useAuth();
  const [orders, setOrders] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const json = await apiRequest('/orders', { token, signal: controller.signal });
        setOrders(json.data);
        setStatus('ready');
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(`${err.code}: ${err.message}`);
        setStatus('error');
      }
    }

    load();
    return () => controller.abort();
  }, [token]);

  if (status === 'loading') return <p>Loading your orders...</p>;
  if (status === 'error') return <p role="alert">{error}</p>;

  return (
    <section className="orders-page">
      <h2>My orders</h2>
      {orders.length === 0 && (
        <p>
          You have no orders yet. <Link to="/products">Browse the shop</Link>
        </p>
      )}
      <ul className="orders-list">
        {orders.map((order) => (
          <li key={order._id} className="order-item">
            <h3>
              <Link to={`/orders/${order._id}`}>Order from {formatOrderDate(order.createdAt)}</Link>
            </h3>
            <p className="order-item__meta">{order.items.map((item) => item.name).join(', ')}</p>
            <p className="order-item__status">{ORDER_STATUS_TEXT[order.status] || order.status}</p>
            <p>Total: {formatPeso(order.totalCentavos)}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}