import { useState } from 'react';
import { apiRequest } from '../api/client';

// Messages for the server's offer errors. The minimum offer is never shown.
const ERROR_MESSAGES = {
  OFFER_BELOW_MINIMUM: 'Your offer is too low. Please try a higher amount.',
  OFFER_NOT_BELOW_ASKING: 'Your offer must be lower than the asking price.',
  OFFER_ALREADY_PENDING: 'You already have an open offer on this item.',
  ITEM_ON_HOLD: 'Another shopper is holding this item right now.',
  ITEM_SOLD: 'Sorry, this item was just sold.',
};

// Converts "450" or "450.50" (pesos) into whole centavos. Returns null if invalid.
function pesosToCentavos(text) {
  const trimmed = text.trim();
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  const centavos = Math.round(Number(trimmed) * 100);
  return Number.isInteger(centavos) && centavos > 0 ? centavos : null;
}

export default function OfferForm({ product, token, onSubmitted }) {
  const [amount, setAmount] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    const centavos = pesosToCentavos(amount);
    if (centavos === null) {
      setError('Enter an amount in pesos, such as 450 or 450.50.');
      return;
    }
    if (centavos >= product.priceCentavos) {
      setError('Your offer must be lower than the asking price.');
      return;
    }

    setSubmitting(true);
    try {
      await apiRequest(`/products/${product._id}/offers`, {
        method: 'POST',
        token,
        body: { amountCentavos: centavos },
      });
      setSuccess('Offer sent. We will review it and let you know.');
      setAmount('');
      if (onSubmitted) onSubmitted();
    } catch (err) {
      setError(ERROR_MESSAGES[err.code] || err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="offer-form" aria-labelledby="offer-heading">
      <h3 id="offer-heading">Make an offer</h3>
      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="offer-amount">Your offer (₱)</label>
          <input
            id="offer-amount"
            type="text"
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            aria-invalid={Boolean(error)}
          />
        </div>

        {error && <p role="alert" className="field__error">{error}</p>}
        {success && <p role="status">{success}</p>}

        <button type="submit" disabled={submitting}>
          {submitting ? 'Sending...' : 'Send offer'}
        </button>
      </form>
    </section>
  );
}