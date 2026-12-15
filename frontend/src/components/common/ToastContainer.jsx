import React from 'react';
import { Bell, AlertCircle, Check } from 'lucide-react';

export default function ToastContainer({ toasts }) {
  return (
    <div className="toast-container">
      {toasts.map((toast) => (
        <div key={toast.id} className={`toast toast-${toast.type}`}>
          {toast.type === 'success' && <Check size={16} />}
          {toast.type === 'error' && <AlertCircle size={16} />}
          {toast.type === 'info' && <Bell size={16} />}
          <span>{toast.message}</span>
        </div>
      ))}
    </div>
  );
}
