import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useNetworkStatus } from '../context/NetworkStatusContext.jsx';


const OFFLINE_MESSAGE = 'Login needs a connection. Reconnect to log in.';


function messageFor(err) {
  if (err.code === 'INVALID_CREDENTIALS') return 'Email or password is incorrect.';
  if (err.code === 'RATE_LIMITED') return 'Too many attempts. Please wait 15 minutes and try again.';
  return err.message;
}


export default function LoginPage() {
  const { login } = useAuth();
  const { isOnline } = useNetworkStatus();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || '/products';


  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);


  function validate() {
    const next = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    return next;
  }


  async function handleSubmit(e) {
    e.preventDefault();


    // Never send credentials while offline.
    if (!isOnline) {
      setFormError(OFFLINE_MESSAGE);
      return;
    }


    const next = validate();
    setFieldErrors(next);
    setFormError(null);
    if (Object.keys(next).length > 0) return;


    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate(from, { replace: true });
    } catch (err) {
      setFormError(messageFor(err));
      setSubmitting(false);
    }
  }


  return (
    <section className="auth-page">
      <h2>Log in</h2>


      {!isOnline && <p className="cart-note" role="status">{OFFLINE_MESSAGE}</p>}


      <form onSubmit={handleSubmit} noValidate>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          />
          {fieldErrors.email && (
            <p id="email-error" className="field__error">{fieldErrors.email}</p>
          )}
        </div>


        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'password-error' : undefined}
          />
          {fieldErrors.password && (
            <p id="password-error" className="field__error">{fieldErrors.password}</p>
          )}
        </div>


        {formError && <p role="alert">{formError}</p>}


        <button
          type="submit"
          disabled={submitting || !isOnline}
          title={!isOnline ? OFFLINE_MESSAGE : undefined}
        >
          {submitting ? 'Logging in...' : 'Log in'}
        </button>
      </form>


      <p className="auth-page__switch">
        No account yet? <Link to="/register">Create one</Link>
      </p>
    </section>
  );
}