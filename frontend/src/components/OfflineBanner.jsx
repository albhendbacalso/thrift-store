import { useNetworkStatus } from '../context/NetworkStatusContext.jsx';
import './OfflineBanner.css';

export default function OfflineBanner() {
  const { isOnline } = useNetworkStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div className="offline-banner" role="status" aria-live="polite">
      You are offline. You can browse saved products and your cart.
      Checkout, payment, login, and AI search are unavailable until you reconnect.
    </div>
  );
}