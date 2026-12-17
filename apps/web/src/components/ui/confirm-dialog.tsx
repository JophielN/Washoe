"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import {
  Field,
  buttonGhostClassName,
  buttonPrimaryClassName,
  inputClassName,
} from "@/components/ui/form";

type ConfirmOptions = {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Tombol merah untuk tindakan yang menghapus / membatalkan */
  danger?: boolean;
  /** Minta alasan; hasilnya teks yang diketik */
  input?: { label: string; placeholder?: string };
};

/** Batal → null. Setuju → teks isian ("" kalau tanpa isian). */
type Ask = (options: ConfirmOptions) => Promise<string | null>;

const ConfirmContext = createContext<Ask | null>(null);

/** Pengganti confirm()/prompt() bawaan browser. */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((value: string | null) => void) | null>(null);
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [text, setText] = useState("");

  const ask = useCallback<Ask>((next) => {
    resolver.current?.(null);
    setText("");
    setOptions(next);
    return new Promise((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  useEffect(() => {
    if (options) dialog.current?.showModal();
  }, [options]);

  function finish(value: string | null) {
    dialog.current?.close();
    resolver.current?.(value);
    resolver.current = null;
    setOptions(null);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    finish(text.trim());
  }

  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <dialog
        ref={dialog}
        aria-labelledby="confirm-title"
        onCancel={(event) => {
          event.preventDefault();
          finish(null);
        }}
        onClick={(event) => {
          if (event.target === dialog.current) finish(null);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-washoe-border bg-washoe-surface p-0 text-washoe-text shadow-xl backdrop:bg-black/45"
      >
        {options ? (
          <form onSubmit={onSubmit} className="p-5">
            <h2 id="confirm-title" className="text-lg font-semibold">
              {options.title}
            </h2>
            {options.description ? (
              <p className="mt-2 text-sm leading-relaxed text-washoe-text-secondary">
                {options.description}
              </p>
            ) : null}
            {options.input ? (
              <Field label={options.input.label} className="mt-4">
                <input
                  className={inputClassName}
                  required
                  autoFocus
                  value={text}
                  placeholder={options.input.placeholder}
                  onChange={(e) => setText(e.target.value)}
                />
              </Field>
            ) : null}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                className={buttonGhostClassName}
                onClick={() => finish(null)}
              >
                {options.cancelLabel ?? "Batal"}
              </button>
              <button
                className={
                  options.danger
                    ? "inline-flex items-center justify-center rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700"
                    : buttonPrimaryClassName
                }
              >
                {options.confirmLabel ?? "Ya, lanjutkan"}
              </button>
            </div>
          </form>
        ) : null}
      </dialog>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error("useConfirm harus di dalam ConfirmProvider");
  return ask;
}
