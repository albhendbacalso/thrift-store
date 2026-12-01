import { Link, NavLink, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import { useCart } from './context/CartContext.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ProductsPage from './pages/ProductsPage.jsx';
import ProductDetailPage from './pages/ProductDetailPage.jsx';
import CartPage from './pages/CartPage.jsx';
import CheckoutPage from './pages/CheckoutPage.jsx';
import PaymentResultPage from './pages/PaymentResultPage.jsx';
import OffersPage from './pages/OffersPage.jsx';
import AiSearchPage from './pages/AiSearchPage.jsx';
import OutfitPage from './pages/OutfitPage.jsx';
import AdminOffersPage from './pages/AdminOffersPage.jsx';
import AdminProductsPage from './pages/AdminProductsPage.jsx';
import OrdersPage from './pages/OrdersPage.jsx';
import OrderDetailPage from './pages/OrderDetailPage.jsx';


function Header() {
  const { isAuthenticated, user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'admin';


  function handleLogout() {
    logout();
    navigate('/products');
  }


  return (
    <header>
      <h1>
        <Link to="/products">UKAYVERSE</Link>
      </h1>
      <nav aria-label="Main">
        <NavLink to="/products">Shop</NavLink>
        {isAuthenticated && <NavLink to="/ai-assistant">Find for me</NavLink>}
        {isAuthenticated && <NavLink to="/outfits">Outfits</NavLink>}
        {isAuthenticated && (
          <NavLink to="/cart">
            Cart{itemCount > 0 ? ` (${itemCount})` : ''}
          </NavLink>
        )}
        {isAuthenticated && <NavLink to="/offers">My offers</NavLink>}
        {isAuthenticated && <NavLink to="/orders">My orders</NavLink>}
        {isAdmin && <NavLink to="/admin/offers">Admin offers</NavLink>}
        {isAdmin && <NavLink to="/admin/products">Admin products</NavLink>}
        {isAuthenticated ? (
          <button type="button" onClick={handleLogout}>
            Log out
          </button>
        ) : (
          <NavLink to="/login">Log in</NavLink>
        )}
      </nav>
    </header>
  );
}


// Wraps pages that need a logged-in customer.
function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();


  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return children;
}


// Wraps pages that need a logged-in admin.
function RequireAdmin({ children }) {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();


  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  if (user?.role !== 'admin') {
    return (
      <section>
        <h2>Admins only</h2>
        <p>
          Your account does not have admin access. <Link to="/products">Back to the shop</Link>
        </p>
      </section>
    );
  }
  return children;
}


export default function App() {
  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Navigate to="/products" replace />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:id" element={<ProductDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/ai-assistant"
            element={
              <RequireAuth>
                <AiSearchPage />
              </RequireAuth>
            }
          />
          <Route
            path="/outfits"
            element={
              <RequireAuth>
                <OutfitPage />
              </RequireAuth>
            }
          />
          <Route
            path="/cart"
            element={
              <RequireAuth>
                <CartPage />
              </RequireAuth>
            }
          />
          <Route
            path="/checkout"
            element={
              <RequireAuth>
                <CheckoutPage />
              </RequireAuth>
            }
          />
          <Route
            path="/offers"
            element={
              <RequireAuth>
                <OffersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/orders"
            element={
              <RequireAuth>
                <OrdersPage />
              </RequireAuth>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <RequireAuth>
                <OrderDetailPage />
              </RequireAuth>
            }
          />
          <Route
            path="/admin/offers"
            element={
              <RequireAdmin>
                <AdminOffersPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/admin/products"
            element={
              <RequireAdmin>
                <AdminProductsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/payment/success"
            element={
              <RequireAuth>
                <PaymentResultPage variant="success" />
              </RequireAuth>
            }
          />
          <Route
            path="/payment/cancelled"
            element={
              <RequireAuth>
                <PaymentResultPage variant="cancelled" />
              </RequireAuth>
            }
          />
          <Route
            path="*"
            element={
              <section>
                <h2>Page not found</h2>
                <p>
                  <Link to="/products">Back to the shop</Link>
                </p>
              </section>
            }
          />
        </Routes>
      </main>
    </>
  );
}