import { createContext, useCallback, useContext, useState } from 'react';
import { Toast } from '../components/Toast.jsx';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null);
  const dismiss = useCallback(() => setToast(null), []);
  const show = useCallback((message, options = {}) => {
    setToast({ message, ...options });
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      <Toast toast={toast} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast doit être utilisé dans ToastProvider');
  return show;
}
