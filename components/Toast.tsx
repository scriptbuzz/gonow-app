import React, { useEffect } from 'react';

interface ToastMessage {
  id: string;
  text: string;
  type?: 'info' | 'success' | 'error';
}

interface ToastsProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

const Toasts: React.FC<ToastsProps> = ({ toasts, onDismiss }) => {
  useEffect(() => {
    const timers = toasts.map(t => {
      return setTimeout(() => onDismiss(t.id), 4500);
    });
    return () => timers.forEach((t) => clearTimeout(t));
  }, [toasts]);

  if (!toasts || toasts.length === 0) return null;

  return (
    <div className="fixed right-4 bottom-6 z-50 flex flex-col gap-2 items-end">
      {toasts.map(t => (
        <div key={t.id} className={`max-w-sm w-full px-4 py-2 rounded-lg shadow-md text-sm text-white ${t.type === 'error' ? 'bg-red-600' : t.type === 'success' ? 'bg-green-600' : 'bg-indigo-600'}`}>
          {t.text}
        </div>
      ))}
    </div>
  );
};

export type { ToastMessage };
export default Toasts;
