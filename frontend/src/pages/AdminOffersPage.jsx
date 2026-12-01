import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { formatPeso } from '../utils/currency';

const STATUS_TEXT = {
  pending: 'Waiting for review',
  countered: 'Counter-offer sent, waiting for buyer',
  accepted: 'Accepted',
  rejected: 'Rejected',
  expired: 'Expired',
};

const ACTION_MESSAGES = {
  INVALID_OFFER_STATE: 'This offer has already been decided.',
  ITEM_ON_HOLD: 'Another shopper is holding this item right now.',
  ITEM_SOLD: 'This item was just sold.',
  INVALID_COUNTER: 'The counter-offer must be a whole amount greater than zero.',
  FORBIDDEN: 'You need an admin account to do this.',
};

export default function AdminOffersPage() {
  const { token } = useAuth();
  const [offers, setOffers] = useState([]);
  const [status, setStatus] = useState('loading');
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [counterInputs, setCounterInputs] = useState({});

  const loadOffers = useCallback(
    async (signal) => {
      try {
        const json = await apiRequest('/admin/offers', { token, signal });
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

  async function runAction(offerId, path, body) {
    setActionError(null);
    setBusyId(offerId);
    try {
      await apiRequest(path, { method: 'POST', token, body });
      await loadOffers();
    } catch (err) {
      setActionError(ACTION_MESSAGES[err.code] || err.message);
      await loadOffers();
    } finally {
      setBusyId(null);
    }
  }

  function handleCounter(offerId) {
    const pesos = Number(counterInputs[offerId]);
    if (!Number.isFinite(pesos) || pesos <= 0) {
      setActionError('Enter a counter-offer in pesos, like 500.');
      return;
    }
    runAction(offerId, `/admin/offers/${offerId}/counter`, {
      counterAmountCentavos: Math.round(pesos * 100),
    });
  }

  if (status === 'loading') return <p>Loading offers...</p>;
  if (status === 'error') return <p role="alert">{error}</p>;

  return (
    <section className="offers-page">
      <h2>Admin: offers</h2>
      {actionError && <p role="alert">{actionError}</p>}
      {offers.length === 0 && <p>No offers yet.</p>}

      <ul className="offers-list">
        {offers.map((offer) => {
          const busy = busyId === offer._id;
          const isPending = offer.status === 'pending';
          return (
            <li key={offer._id} className="offer-item">
              <h3>{offer.product?.name || 'Item no longer available'}</h3>
              <p className="offer-item__meta">
                Buyer offer: {formatPeso(offer.amountCentavos)}
                {offer.product && ` · Asking: ${formatPeso(offer.product.priceCentavos)}`}
              </p>
              <p className="offer-item__status">
                {STATUS_TEXT[offer.status] || offer.status}
              </p>
              {offer.counterAmountCentavos && (
                <p>Your counter: {formatPeso(offer.counterAmountCentavos)}</p>
              )}

              {isPending && (
                <div>
                  <button
                    type="button"
                    onClick={() => runAction(offer._id, `/admin/offers/${offer._id}/accept`)}
                    disabled={busy}
                  >
                    {busy ? 'Working...' : 'Accept'}
                  </button>{' '}
                  <button
                    type="button"
                    onClick={() => runAction(offer._id, `/admin/offers/${offer._id}/reject`)}
                    disabled={busy}
                  >
                    Reject
                  </button>

                  <div>
                    <label htmlFor={`counter-${offer._id}`}>Counter-offer (pesos): </label>
                    <input
                      id={`counter-${offer._id}`}
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      value={counterInputs[offer._id] || ''}
                      onChange={(e) =>
                        setCounterInputs((prev) => ({ ...prev, [offer._id]: e.target.value }))
                      }
                    />{' '}
                    <button type="button" onClick={() => handleCounter(offer._id)} disabled={busy}>
                      Send counter
                    </button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}