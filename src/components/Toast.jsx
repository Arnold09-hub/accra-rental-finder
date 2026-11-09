import { createContext, useCallback, useContext, useRef, useState } from "react";
import Icon from "./Icon";

const ToastCtx = createContext(() => {});
// The hook shares this module's context with ToastProvider.
// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [t, setT] = useState(null);
  const timer = useRef();

  const show = useCallback((text) => {
    clearTimeout(timer.current);
    setT({ text, id: Date.now() });
    timer.current = setTimeout(() => setT(null), 3000);
  }, []);

  return (
    <ToastCtx.Provider value={show}>
      {children}
      <div className="toast-wrap" role="status" aria-live="polite">
        {t && (
          <div key={t.id} className="toast">
            <Icon name="check_circle" size={20} /> {t.text}
          </div>
        )}
      </div>
    </ToastCtx.Provider>
  );
}