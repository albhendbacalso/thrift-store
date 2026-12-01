import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import './BottomNav.css';


export default function BottomNav() {
  const { isAuthenticated } = useAuth();
  const { itemCount } = useCart();


  const links = isAuthenticated
    ? [
        { to: '/products', label: 'Shop' },
        { to: '/ai-assistant', label: 'Find' },
        { to: '/outfits', label: 'Outfits' },
        { to: '/cart', label: 'Cart', badge: itemCount },
        { to: '/offers', label: 'Offers' },
        { to: '/orders', label: 'Orders' },
      ]
    : [
        { to: '/products', label: 'Shop' },
        { to: '/login', label: 'Log in' },
      ];


  return (
    <nav className="bottom-nav" aria-label="Main">
      <ul>
        {links.map((link) => (
          <li key={link.to}>
            <NavLink to={link.to} className="bottom-nav__link">
              {link.label}
              {link.badge > 0 && <span className="bottom-nav__badge">{link.badge}</span>}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}