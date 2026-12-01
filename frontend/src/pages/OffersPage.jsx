import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPeso } from '../utils/currency';

const STATUS_TEXT = {
  pending: 'Waiting for review',
  countered: 'Counter-offer received',
  accepted: 'Accepted',
  rejected: 'Not accepted',
  expired: 'Expired',
};

const ACTION_MESSAGES = {
  INVALID_OFFER_STATE: 'This offer can no longer be accepted.',
  ITEM_ON_HOLD: 'Another shopper is holding this item right now.',
  ITEM_SOLD: 'Sorry, this item was just sold.',
};

function formatDate(value) {
  return new Date(value).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
}

export default function OffersPage() {
  const { token } = useAuth();
  const [offers, setOffers] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadOffers = useCallback(
    async (signal) => {
      try {
        const json = await apiRequest('/offers/mine', { token, signal });
        setOffers(json.data);
        setStatus('ready');
        setError(null);
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(`${err.code}: ${err.message}`);
        setStatus('error');
      }
    },
    [token]
  );

  useEffect(() => {
    const controller = new AbortController();
    loadOffers(controller.signal);
    return () => controller.abort();
  }, [loadOffers]);

  async function handleAcceptCounter(offerId) {
    setActionError(null);
    setBusyId(offerId);
    try {
      await apiRequest(`/offers/${offerId}/accept-counter`, { method: 'POST', token });
      await loadOffers();
    } catch (err) {
      setActionError(ACTION_MESSAGES[err.code] || err.message);
      await loadOffers();
    } finally {
      setBusyId(null);
    }
  }

  if (status === 'loading') return <p>Loading your offers...</p>;
  if (status === 'error') return <p role="alert">{error}</p>;

  return (
    <section className="offers-page">
      <h2>My offers</h2>

      {actionError && <p role="alert">{actionError}</p>}

      {offers.length === 0 && (
        <p>
          You have not made any offers yet. <Link to="/products">Browse the shop</Link>
        </p>
      )}

      <ul className="offers-list">
        {offers.map((offer) => {
          const expired =
            offer.status === 'accepted' &&
            offer.checkoutExpiresAt &&
            new Date(offer.checkoutExpiresAt).getTime() <= Date.now();

          return (
            <li key={offer._id} className="offer-item">
              <h3>
                {offer.product ? (
                  <Link to={`/products/${offer.product._id}`}>{offer.product.name}</Link>
                ) : (
                  'Item no longer available'
                )}
              </h3>

              <p className="offer-item__meta">
                Your offer: {formatPeso(offer.amountCentavos)}
                {offer.product && ` · Asking: ${formatPeso(offer.product.priceCentavos)}`}
              </p>

              <p className="offer-item__status">
                {expired ? 'Checkout window closed' : STATUS_TEXT[offer.status] || offer.status}
              </p>

              {offer.status === 'countered' && offer.counterAmountCentavos && (
                <>
                  <p>Counter-offer: {formatPeso(offer.counterAmountCentavos)}</p>
                  <button
                    type="button"
                    onClick={() => handleAcceptCounter(offer._id)}
                    disabled={busyId === offer._id}
                  >
                    {busyId === offer._id ? 'Accepting...' : 'Accept counter-offer'}
                  </button>
                </>
              )}

              {offer.status === 'accepted' && !expired && offer.checkoutExpiresAt && (
                <p>
                  Checkout price: {formatPeso(offer.checkoutPriceCentavos)}
                  <br />
                  Pay by {formatDate(offer.checkoutExpiresAt)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}