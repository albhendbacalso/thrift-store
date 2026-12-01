import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useNetworkStatus } from '../context/NetworkStatusContext.jsx';
import { formatPeso } from '../utils/currency';


const FIELDS = [
  { key: 'fullName', label: 'Full name', autoComplete: 'name' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel' },
  { key: 'addressLine', label: 'Address', autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'province', label: 'Province', autoComplete: 'address-level1' },
  { key: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
];


const FIELD_KEYS = FIELDS.map((field) => field.key);


const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  addressLine: '',
  city: '',
  province: '',
  postalCode: '',
};


const OFFLINE_MESSAGE = 'Checkout is unavailable offline. Reconnect to pay.';


// These rules match backend/src/validators/checkout.validator.js.
function validate(address) {
  const errors = {};


  const name = address.fullName.trim();
  if (name.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (name.length > 100) errors.fullName = 'Full name must be 100 characters or fewer.';


  if (!/^[0-9+()\-\s]{7,20}$/.test(address.phone.trim())) {
    errors.phone = 'Enter a valid phone number (7 to 20 digits).';
  }


  const line = address.addressLine.trim();
  if (line.length < 5) errors.addressLine = 'Address must be at least 5 characters.';
  else if (line.length > 200) errors.addressLine = 'Address must be 200 characters or fewer.';


  const city = address.city.trim();
  if (city.length < 2) errors.city = 'City must be at least 2 characters.';
  else if (city.length > 100) errors.city = 'City must be 100 characters or fewer.';


  const province = address.province.trim();
  if (province.length < 2) errors.province = 'Province must be at least 2 characters.';
  else if (province.length > 100) errors.province = 'Province must be 100 characters or fewer.';


  if (!/^\d{4}$/.test(address.postalCode.trim())) {
    errors.postalCode = 'Postal code must be exactly 4 digits.';
  }


  return errors;
}


export default function CheckoutPage() {
  const { token } = useAuth();
  const { cart, loading } = useCart();
  const { isOnline } = useNetworkStatus();


  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);


  // One key per checkout attempt. A double tap or a retry after a network
  // error reuses this key, so the server cannot create two orders.
  const [idempotencyKey] = useState(() => crypto.randomUUID());


  function updateField(key, value) {
    setAddress((prev) => ({ ...prev, [key]: value }));
    // Clear the error for this field as soon as the user edits it.
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  }


  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;


    // Never start a payment while offline.
    if (!isOnline) {
      setFormError(OFFLINE_MESSAGE);
      return;
    }


    const errors = validate(address);
    setFieldErrors(errors);
    setFormError(null);
    if (Object.keys(errors).length > 0) return;


    setSubmitting(true);
    try {
      const shippingAddress = Object.fromEntries(
        Object.entries(address).map(([key, value]) => [key, value.trim()])
      );


      const json = await apiRequest('/checkout', {
        method: 'POST',
        token,
        idempotencyKey,
        body: { shippingAddress },
      });


      // The server returns the PayMongo link. The page only redirects.
      const checkoutUrl = json.data.checkoutUrl ?? json.data.order?.checkoutUrl;
      if (!checkoutUrl) {
        throw new Error('Checkout link is missing. Please try again.');
      }
      window.location.href = checkoutUrl;
    } catch (err) {
      if (err.code === 'VALIDATION_FAILED' && Array.isArray(err.details)) {
        // Show each server error under its matching field.
        const serverErrors = {};
        for (const detail of err.details) {
          const key = String(detail.field || '').replace('shippingAddress.', '');
          if (FIELD_KEYS.includes(key)) {
            serverErrors[key] = 'Please correct this field.';
          }
        }
        setFieldErrors(serverErrors);
        setFormError('Please check the highlighted fields.');
      } else {
        setFormError(
          err.code === 'UNAUTHENTICATED'
            ? 'Your session has expired. Please log in again.'
            : err.message
        );
      }
      setSubmitting(false);
    }
  }


  if (loading && cart.items.length === 0) {
    return <p>Loading your cart...</p>;
  }


  if (cart.items.length === 0) {
    return (
      <section>
        <h2>Checkout</h2>
        <p>Your cart is empty.</p>
        <p>
          <Link to="/products">Browse the shop</Link>
        </p>
      </section>
    );
  }


  return (
    <section className="checkout-page">
      <h2>Checkout</h2>


      <ul className="checkout-summary">
        {cart.items.map((item) => (
          <li key={item.product._id}>
            {item.product.name} · {formatPeso(item.product.priceCentavos)}
          </li>
        ))}
      </ul>
      <p className="cart-total">Total: {formatPeso(cart.subtotalCentavos)}</p>
      <p className="cart-note">
        Your items are held while you pay. Prices are confirmed by the server.
      </p>


      {!isOnline && <p className="cart-note" role="status">{OFFLINE_MESSAGE}</p>}


      <form className="auth-page" onSubmit={handleSubmit} noValidate>
        <h3>Shipping address</h3>


        {FIELDS.map((field) => {
          const errorId = `${field.key}-error`;
          return (
            <div className="field" key={field.key}>
              <label htmlFor={field.key}>{field.label}</label>
              <input
                id={field.key}
                type="text"
                autoComplete={field.autoComplete}
                value={address[field.key]}
                onChange={(e) => updateField(field.key, e.target.value)}
                aria-invalid={Boolean(fieldErrors[field.key])}
                aria-describedby={fieldErrors[field.key] ? errorId : undefined}
              />
              {fieldErrors[field.key] && (
                <p id={errorId} className="field__error">
                  {fieldErrors[field.key]}
                </p>
              )}
            </div>
          );
        })}


        {formError && <p role="alert">{formError}</p>}


        <button
          type="submit"
          disabled={submitting || !isOnline}
          title={!isOnline ? OFFLINE_MESSAGE : undefined}
        >
          {submitting ? 'Opening payment...' : 'Pay now'}
        </button>
      </form>
    </section>
  );
}