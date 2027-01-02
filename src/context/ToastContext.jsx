import React, { createContext, useContext, useCallback } from 'react';
import { toast } from 'sonner';
import { Toaster } from '@/components/ui/sonner';

const ToastContext = createContext({ showToast: () => {} });

export const useToast = () => useContext(ToastContext);

function toSafeToastMessage(message) {
  if (typeof message === 'string') return message;
  if (message?.message) return message.message;
  if (message?.error?.message) return message.error.message;
  return String(message || '');
}

export const ToastProvider = ({ children }) => {
  const showToast = useCallback((message, type = 'info') => {
    const safeMessage = toSafeToastMessage(message);
    if (!safeMessage) return;

    // Keep error toasts visible longer (6.5s) so users can read full Meta API details
    const duration = type === 'error' ? 6500 : 4000;

    if (type === 'error') {
      toast.error(safeMessage, { duration });
    } else if (type === 'success') {
      toast.success(safeMessage, { duration });
    } else if (type === 'warning') {
      toast.warning(safeMessage, { duration });
    } else {
      toast.info(safeMessage, { duration });
    }
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toaster />
    </ToastContext.Provider>
  );
};
