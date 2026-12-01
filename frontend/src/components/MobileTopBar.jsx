import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import './MobileTopBar.css';

export default function MobileTopBar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';

  function handleLogout() {
    logout();
    navigate('/products', { replace: true });
  }

  return (
    <header className="mobile-topbar">
      <Link to="/products" className="mobile-topbar__brand">
        UKAYVERSE
      </Link>

      <div className="mobile-topbar__actions">
        {isAdmin && (
          <Link to="/admin/products" className="mobile-topbar__admin">
            Admin
          </Link>
        )}
        {isAuthenticated ? (
          <button type="button" onClick={handleLogout}>
            Log out
          </button>
        ) : (
          <Link to="/login" className="mobile-topbar__login">
            Log in
          </Link>
        )}
      </div>
    </header>
  );
}