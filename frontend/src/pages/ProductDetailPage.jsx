import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPeso } from '../utils/currency';
import OfferForm from '../components/OfferForm.jsx';

const AVAILABILITY_LABELS = {
  available: 'Available',
  held: 'Reserved by another shopper',
  sold: 'Sold',
};

const CART_MESSAGES = {
  ITEM_SOLD: 'Sorry, this item was just sold.',
  ITEM_ON_HOLD: 'Another shopper is holding this item right now.',
};

function measurementText([key, value]) {
  const label = key.replace(/Cm$/, '').replace(/([A-Z])/g, ' $1').toLowerCase();
  return `${label}: ${value} cm`;
}

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, token } = useAuth();
  const { cart, addItem } = useCart();

  const [product, setProduct] = useState(null);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [cartMessage, setCartMessage] = useState(null);

  const inCart = cart.items.some((item) => item.product._id === id);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    setCartMessage(null);

    apiRequest(`/products/${id}`, { signal: controller.signal })
      .then((json) => {
        setProduct(json.data);
        setStatus('ready');
      })
      .catch((err) => {
        if (err.name === 'AbortError') return;
        if (err.code === 'PRODUCT_NOT_FOUND') {
          setStatus('notFound');
          return;
        }
        setError(`${err.code}: ${err.message}`);
        setStatus('error');
      });

    return () => controller.abort();
  }, [id]);

  async function handleAddToCart() {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: location } });
      return;
    }

    setAdding(true);
    setCartMessage(null);
    try {
      await addItem(product._id);
      setCartMessage({ type: 'success', text: 'Added to your cart. Held for 15 minutes.' });
    } catch (err) {
      setCartMessage({ type: 'error', text: CART_MESSAGES[err.code] || err.message });
    } finally {
      setAdding(false);
    }
  }

  if (status === 'loading') return <p>Loading item...</p>;

  if (status === 'error') return <p role="alert">{error}</p>;

  if (status === 'notFound') {
    return (
      <section>
        <h2>Item not found</h2>
        <p>
          <Link to="/products">Back to the shop</Link>
        </p>
      </section>
    );
  }

  const measurements = Object.entries(product.measurements || {});

  let buttonLabel = 'Add to cart';
  if (inCart) buttonLabel = 'In your cart';
  else if (adding) buttonLabel = 'Adding...';
  else if (product.status !== 'available') buttonLabel = 'Unavailable';

  return (
    <article className="product-detail">
      <p className="product-detail__back">
        <Link to="/products">← Back to the shop</Link>
      </p>

      {product.imageUrls?.[0] ? (
        <img
          className="product-detail__image"
          src={product.imageUrls[0]}
          alt={product.name}
          width="600"
          height="800"
        />
      ) : (
        <div className="product-card__placeholder" aria-hidden="true" />
      )}

      <h2>{product.name}</h2>
      <p className="product-detail__price">{formatPeso(product.priceCentavos)}</p>
      <p className="product-detail__status">
        {AVAILABILITY_LABELS[product.status] || product.status}
      </p>

      <button
        type="button"
        onClick={handleAddToCart}
        disabled={adding || inCart || product.status !== 'available'}
      >
        {buttonLabel}
      </button>

      {cartMessage && (
        <p role={cartMessage.type === 'error' ? 'alert' : 'status'}>{cartMessage.text}</p>
      )}
      {inCart && (
        <p>
          <Link to="/cart">View cart</Link>
        </p>
      )}

      {product.status === 'available' &&
        (isAuthenticated ? (
          <OfferForm product={product} token={token} />
        ) : (
          <p>
            <Link to="/login" state={{ from: location }}>
              Log in to make an offer
            </Link>
          </p>
        ))}

      <dl className="product-detail__facts">
        <dt>Size</dt>
        <dd>{product.size}</dd>
        <dt>Condition</dt>
        <dd>{product.condition}</dd>
        <dt>Category</dt>
        <dd>{product.category}</dd>
      </dl>

      {measurements.length > 0 && (
        <section>
          <h3>Measurements</h3>
          <ul>
            {measurements.map((entry) => (
              <li key={entry[0]}>{measurementText(entry)}</li>
            ))}
          </ul>
        </section>
      )}

      {product.description && (
        <section>
          <h3>Description</h3>
          <p>{product.description}</p>
        </section>
      )}
    </article>
  );
}