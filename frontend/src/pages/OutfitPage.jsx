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

const STYLE_HELP = 'Type a style or occasion, like minimal, y2k, classic, or street. Anything else shows Streetwear.';

const STYLE_KEYWORDS = {
  streetwear: ['street', 'streetwear', 'urban', 'hype', 'skate', 'sneaker', 'hip hop', 'hiphop', 'baggy', 'goth', 'dark', 'edgy', 'grunge', 'casual', 'weekend'],
  minimalist: ['minimal', 'minimalist', 'clean', 'simple', 'neutral', 'basic', 'plain', 'monochrome', 'quiet', 'everyday'],
  y2k: ['y2k', '2000', 'retro', 'cyber', 'baby tee', 'throwback', 'pop', 'playful', 'bright'],
  'old-money': ['old money', 'classic', 'preppy', 'tailored', 'elegant', 'formal', 'smart', 'office', 'work', 'luxury', 'heritage', 'date', 'dinner'],
};

function normalizeStyle(text) {
  const clean = String(text ?? '')
    .trim()
    .toLowerCase()
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ');

  if (!clean) return null;

  let best = null;
  let bestScore = 0;

  for (const option of STYLE_OPTIONS) {
    const keywords = STYLE_KEYWORDS[option.key] || [];
    const score = keywords.reduce((total, word) => {
      const pattern = new RegExp(`\\b${word}\\b`);
      return total + (pattern.test(clean) ? 1 : 0);
    }, 0);

    if (score > bestScore) {
      best = option.key;
      bestScore = score;
    }
  }

  return best ?? 'streetwear';
}



export default function OutfitPage() {
  const { token } = useAuth();
  const { cart, addItem } = useCart();
  const { isOnline } = useNetworkStatus();



  const [query, setQuery] = useState('');
  const [styleLabel, setStyleLabel] = useState(null);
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
      setStyleLabel(STYLE_OPTIONS.find((option) => option.key === styleKey).label);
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



  // Checks the typed style in the browser first, so unknown styles never reach the API.
  function handleSubmit(event) {
    event.preventDefault();
    if (!isOnline) {
      setError(OFFLINE_MESSAGE);
      return;
    }

    const styleKey = normalizeStyle(query);
    if (!styleKey) {
      setOutfit(null);
      setError(STYLE_HELP);
      return;
    }

    loadOutfit(styleKey);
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
        Type a style, like Streetwear or Old money. We suggest a top, bottom, outerwear, and shoes from items in stock.
      </p>



      {!isOnline && <p className="cart-note" role="status">{OFFLINE_MESSAGE}</p>}



      <form className="outfit-form" onSubmit={handleSubmit}>
        <label htmlFor="outfit-style">Style</label>
        <input
          id="outfit-style"
          type="text"
          list="outfit-style-options"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="e.g. Streetwear"
          maxLength={30}
          autoComplete="off"
          disabled={loading || !isOnline}
        />
        <datalist id="outfit-style-options">
          {STYLE_OPTIONS.map((option) => (
            <option key={option.key} value={option.label} />
          ))}
        </datalist>
        <button
          type="submit"
          disabled={loading || !isOnline || query.trim() === ''}
          title={!isOnline ? OFFLINE_MESSAGE : undefined}
        >
          {loading ? 'Building...' : 'Build outfit'}
        </button>
      </form>



      {loading && <p>Building your outfit...</p>}
      {error && <p role="alert">{error}</p>}



      {outfit && !loading && (
        <div className="outfit-result">
          {styleLabel && <p className="outfit-style">Style: {styleLabel}</p>}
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