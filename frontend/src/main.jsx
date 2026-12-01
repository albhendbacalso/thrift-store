import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { registerSW } from 'virtual:pwa-register';
import App from './App.jsx';
import BottomNav from './components/BottomNav.jsx';
import MobileTopBar from './components/MobileTopBar.jsx';
import OfflineBanner from './components/OfflineBanner.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { CartProvider } from './context/CartContext.jsx';
import { NetworkStatusProvider } from './context/NetworkStatusContext.jsx';
import './index.css';
import './styles/pages.css';
import './styles/polish.css';

registerSW({ immediate: true });

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <NetworkStatusProvider>
        <AuthProvider>
          <CartProvider>
            <MobileTopBar />
            <App />
            <div className="bottom-dock">
              <OfflineBanner />
              <BottomNav />
            </div>
          </CartProvider>
        </AuthProvider>
      </NetworkStatusProvider>
    </BrowserRouter>
  </StrictMode>,
);