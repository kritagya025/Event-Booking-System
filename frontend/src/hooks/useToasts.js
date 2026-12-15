import { useState, useCallback, useRef, useEffect } from 'react';

export function useToasts(durationMs = 4000) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Set());

  const showToast = useCallback(
    (message, type = 'info') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      const timer = setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
        timersRef.current.delete(timer);
      }, durationMs);
      timersRef.current.add(timer);
    },
    [durationMs]
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  return { toasts, showToast };
}
