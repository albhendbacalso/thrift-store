import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { formatPeso } from '../utils/currency';

const FIELDS = [
  { key: 'fullName', label: 'Full name', autoComplete: 'name' },
  { key: 'phone', label: 'Phone', autoComplete: 'tel' },
  { key: 'addressLine', label: 'Address', autoComplete: 'street-address' },
  { key: 'city', label: 'City', autoComplete: 'address-level2' },
  { key: 'province', label: 'Province', autoComplete: 'address-level1' },
  { key: 'postalCode', label: 'Postal code', autoComplete: 'postal-code' },
];

const EMPTY_ADDRESS = {
  fullName: '',
  phone: '',
  addressLine: '',
  city: '',
  province: '',
  postalCode: '',
};

function validate(address) {
  const errors = {};
  if (!address.fullName.trim()) errors.fullName = 'Full name is required.';
  if (!/^[0-9+()\-\s]{7,20}$/.test(address.phone.trim())) {
    errors.phone = 'Enter a valid phone number.';
  }
  if (!address.addressLine.trim()) errors.addressLine = 'Address is required.';
  if (!address.city.trim()) errors.city = 'City is required.';
  if (!address.province.trim()) errors.province = 'Province is required.';
  if (!/^\d{4}$/.test(address.postalCode.trim())) {
    errors.postalCode = 'Postal code must be 4 digits.';
  }
  return errors;
}

export default function CheckoutPage() {
  const { token } = useAuth();
  const { cart, loading } = useCart();

  const [address, setAddress] = useState(EMPTY_ADDRESS);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // One key per checkout attempt. A double tap or a retry after a network
  // error reuses this key, so the server cannot create two orders.
  const [idempotencyKey] = useState(() => crypto.randomUUID());

  function updateField(key, value) {
    setAddress((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (submitting) return;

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
      setFormError(
        err.code === 'UNAUTHENTICATED'
          ? 'Your session has expired. Please log in again.'
          : err.message
      );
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

        <button type="submit" disabled={submitting}>
          {submitting ? 'Opening payment...' : 'Pay now'}
        </button>
      </form>
    </section>
  );
}