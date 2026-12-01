import { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useNetworkStatus } from '../context/NetworkStatusContext.jsx';
import ProductCard from '../components/ProductCard';
import { formatPeso } from '../utils/currency';


const STYLE_OPTIONS = [
  { key: 'streetwear', label: 'Streetwear' },
  { key: 'minimalist', label: 'Minimalist' },
  { key: 'y2k', label: 'Y2K' },
  { key: 'old-money', label: 'Old money' },
];


const NOTICES = {
  AI_UNAVAILABLE: 'AI styling is unavailable right now. These are keyword matches instead.',
  NO_MATCHES: 'No available items match this style right now. Try another style.',
};


const OFFLINE_MESSAGE = 'Outfit suggestions and adding to cart need a connection. Reconnect to continue.';


export default function OutfitPage() {
  const { token } = useAuth();
  const { cart, addItem } = useCart();
  const { isOnline } = useNetworkStatus();


  const [style, setStyle] = useState(null);
  const [outfit, setOutfit] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState(null);


  async function loadOutfit(styleKey) {
    // Never call the AI endpoint while offline.
    if (!isOnline) {
      setError(OFFLINE_MESSAGE);
      return;
    }


    setStyle(styleKey);
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const json = await apiRequest('/outfits', {
        method: 'POST',
        token,
        body: { style: styleKey },
      });
      setOutfit(json.data);
    } catch (err) {
      setOutfit(null);
      setError(
        err.code === 'RATE_LIMITED'
          ? 'Too many requests. Please wait a minute and try again.'
          : err.message
      );
    } finally {
      setLoading(false);
    }
  }


  // Adds each outfit item to the cart. Each item is held separately by the server.
  async function handleAddOutfit() {
    if (!outfit) return;


    // Holding items needs the server, so block this while offline.
    if (!isOnline) {
      setMessage({ type: 'error', text: OFFLINE_MESSAGE });
      return;
    }


    setAdding(true);
    setMessage(null);


    const inCart = new Set(cart.items.map((item) => item.product._id));
    const failed = [];


    for (const item of outfit.items) {
      if (inCart.has(item.product._id)) continue;
      try {
        await addItem(item.product._id);
      } catch (err) {
        const reason = err.code === 'ITEM_SOLD' ? 'sold' : 'held by another shopper';
        failed.push(`${item.product.name} (${reason})`);
      }
    }


    setAdding(false);
    if (failed.length === 0) {
      setMessage({ type: 'success', text: 'Outfit added to your cart. Held for 15 minutes.' });
    } else {
      setMessage({
        type: 'error',
        text: `Some items could not be added: ${failed.join(', ')}. The rest are in your cart.`,
      });
    }
  }


  // The total is calculated from the item prices, not from the AI summary.
  const total = outfit
    ? outfit.items.reduce((sum, item) => sum + item.product.priceCentavos, 0)
    : 0;
  const allInCart =
    outfit && outfit.items.length > 0 &&
    outfit.items.every((item) => cart.items.some((c) => c.product._id === item.product._id));


  return (
    <section className="outfit-page">
      <h2>Build an outfit</h2>
      <p className="cart-note">
        Pick a style. We suggest a top, bottom, outerwear, and shoes from items in stock.
      </p>


      {!isOnline && <p className="cart-note" role="status">{OFFLINE_MESSAGE}</p>}


      <div className="style-buttons" role="group" aria-label="Choose a style">
        {STYLE_OPTIONS.map((option) => (
          <button
            key={option.key}
            type="button"
            aria-pressed={style === option.key}
            onClick={() => loadOutfit(option.key)}
            disabled={loading || !isOnline}
            title={!isOnline ? OFFLINE_MESSAGE : undefined}
          >
            {option.label}
          </button>
        ))}
      </div>


      {loading && <p>Building your outfit...</p>}
      {error && <p role="alert">{error}</p>}


      {outfit && !loading && (
        <div className="outfit-result">
          {outfit.mode === 'ai' && <p className="ai-badge">AI-Assisted</p>}
          {NOTICES[outfit.aiStatus] && <p role="status">{NOTICES[outfit.aiStatus]}</p>}
          {outfit.summary && <p>{outfit.summary}</p>}


          {outfit.items.length > 0 && (
            <>
              <ul className="outfit-list">
                {outfit.items.map((item) => (
                  <li key={item.slot} className="outfit-item">
                    <p className="outfit-item__slot">{item.label}</p>
                    <ProductCard product={item.product} />
                    <p className="ai-reason">{item.reason}</p>
                  </li>
                ))}
              </ul>


              <p className="cart-total">Outfit total: {formatPeso(total)}</p>


              <button
                type="button"
                onClick={handleAddOutfit}
                disabled={adding || allInCart || !isOnline}
                title={!isOnline ? OFFLINE_MESSAGE : undefined}
              >
                {allInCart ? 'Outfit in your cart' : adding ? 'Adding...' : 'Add outfit to cart'}
              </button>


              {message && (
                <p role={message.type === 'error' ? 'alert' : 'status'}>{message.text}</p>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}