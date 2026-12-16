import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { FiAlertTriangle, FiHelpCircle, FiLock } from "react-icons/fi";

const ConfirmContext = createContext(() => Promise.resolve(false));

// confirm("text")  or  confirm({ title, message, confirmLabel, cancelLabel, danger, password })
// resolves true/false, or with the typed password (or null) when password: true
export const useConfirm = () => useContext(ConfirmContext);

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const [pw, setPw] = useState("");
  const resolveRef = useRef(null);

  const confirm = useCallback((options) => {
    const opts = typeof options === "string" ? { message: options } : options || {};
    return new Promise((resolve) => {
      if (resolveRef.current) resolveRef.current(null);
      resolveRef.current = resolve;
      setPw("");
      setDialog(opts);
    });
  }, []);

  const finish = useCallback((value) => {
    const resolve = resolveRef.current;
    resolveRef.current = null;
    setDialog(null);
    if (resolve) resolve(value);
  }, []);

  const cancel = useCallback(() => finish(dialog?.password ? null : false), [finish, dialog]);

  useEffect(() => {
    if (!dialog) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") cancel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog, cancel]);

  const Icon = dialog?.password ? FiLock : dialog?.danger ? FiAlertTriangle : FiHelpCircle;
  const tone = dialog?.danger ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600";

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {dialog && (
        <div
          className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center bg-slate-900/45 backdrop-blur-[2px]"
          onClick={cancel}
        >
          <form
            role="alertdialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (dialog.password) {
                if (pw) finish(pw);
              } else {
                finish(true);
              }
            }}
            className="fade-up w-full sm:max-w-sm bg-white rounded-t-[28px] sm:rounded-3xl p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl"
          >
            <span className={`grid place-items-center w-12 h-12 rounded-2xl ${tone}`}>
              <Icon size={22} />
            </span>
            <h3 className="mt-4 text-lg font-bold text-slate-900">{dialog.title || "Are you sure?"}</h3>
            {dialog.message && <p className="mt-1.5 text-sm text-slate-500">{dialog.message}</p>}

            {dialog.password && (
              <input
                type="password"
                autoFocus
                value={pw}
                onChange={(e) => setPw(e.target.value)}
                placeholder="Your password"
                autoComplete="current-password"
                className="input mt-4"
              />
            )}

            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button type="button" onClick={cancel} className="btn-secondary sm:min-w-[96px]">
                {dialog.cancelLabel || "Cancel"}
              </button>
              <button
                type="submit"
                disabled={dialog.password && !pw}
                className={`${dialog.danger ? "btn-danger" : "btn-primary"} sm:min-w-[96px]`}
              >
                {dialog.confirmLabel || "Confirm"}
              </button>
            </div>
          </form>
        </div>
      )}
    </ConfirmContext.Provider>
  );
}