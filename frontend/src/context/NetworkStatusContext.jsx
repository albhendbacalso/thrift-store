import { createContext, useContext } from 'react';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

const NetworkStatusContext = createContext(null);

export function NetworkStatusProvider({ children }) {
  const isOnline = useOnlineStatus();

  return (
    <NetworkStatusContext.Provider value={{ isOnline }}>
      {children}
    </NetworkStatusContext.Provider>
  );
}

export function useNetworkStatus() {
  const value = useContext(NetworkStatusContext);
  if (!value) {
    throw new Error('useNetworkStatus must be used inside NetworkStatusProvider');
  }
  return value;
}