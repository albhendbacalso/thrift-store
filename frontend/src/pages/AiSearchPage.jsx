import { useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useNetworkStatus } from '../context/NetworkStatusContext.jsx';
import ProductCard from '../components/ProductCard';


const MIN_LENGTH = 2;
const MAX_LENGTH = 200;


const OFFLINE_MESSAGE = 'AI search is unavailable offline. Reconnect to search.';


const STATUS_NOTICES = {
  AI_UNAVAILABLE: 'AI ranking is unavailable right now. These are keyword matches instead.',
  NO_MATCHES: 'No available items match that request. Try different words.',
};


function messageFor(err) {
  if (err.code === 'RATE_LIMITED') return 'Too many searches. Please wait a minute and try again.';
  if (err.code === 'UNAUTHENTICATED') return 'Your session has expired. Please log in again.';
  return err.message;
}


export default function AiSearchPage() {
  const { token } = useAuth();
  const { isOnline } = useNetworkStatus();


  const [query, setQuery] = useState('');
  const [fieldError, setFieldError] = useState(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);


  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);


    // Never call the AI endpoint while offline.
    if (!isOnline) {
      setError(OFFLINE_MESSAGE);
      return;
    }


    const text = query.trim();
    if (text.length < MIN_LENGTH) {
      setFieldError(`Type at least ${MIN_LENGTH} characters.`);
      return;
    }
    if (text.length > MAX_LENGTH) {
      setFieldError(`Keep your search under ${MAX_LENGTH} characters.`);
      return;
    }
    setFieldError(null);


    setSearching(true);
    try {
      const json = await apiRequest('/ai/discover', {
        method: 'POST',
        token,
        body: { query: text },
      });
      setResult({ ...json.data, meta: json.meta });
    } catch (err) {
      setError(messageFor(err));
      setResult(null);
    } finally {
      setSearching(false);
    }
  }


  const notice = result?.meta?.aiStatus ? STATUS_NOTICES[result.meta.aiStatus] : null;
  const isAi = result?.meta?.mode === 'ai';


  return (
    <section className="ai-page">
      <h2>Find something for you</h2>
      <p className="cart-note">
        Describe a style or occasion, such as "something cozy for a cold day" or "tops under 500."
      </p>


      {!isOnline && <p className="cart-note" role="status">{OFFLINE_MESSAGE}</p>}


      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="ai-query">What are you looking for?</label>
          <input
            id="ai-query"
            type="text"
            value={query}
            maxLength={MAX_LENGTH}
            onChange={(e) => setQuery(e.target.value)}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? 'ai-query-error' : undefined}
          />
          {fieldError && (
            <p id="ai-query-error" className="field__error">{fieldError}</p>
          )}
        </div>


        <button
          type="submit"
          disabled={searching || !isOnline}
          title={!isOnline ? OFFLINE_MESSAGE : undefined}
        >
          {searching ? 'Searching...' : 'Search'}
        </button>
      </form>


      {error && <p role="alert">{error}</p>}


      {result && (
        <div className="ai-results">
          {isAi && <p className="ai-badge">AI-Assisted</p>}
          {notice && <p role="status">{notice}</p>}


          {result.results.length > 0 && (
            <ul className="product-grid ai-grid">
              {result.results.map((item) => (
                <li key={item.product._id} className="ai-result">
                  <ProductCard product={item.product} />
                  <p className="ai-reason">{item.reason}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}