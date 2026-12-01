import { useEffect, useId, useRef, type ReactNode } from 'react';

interface Props {
  title: string;
  busy: boolean;
  onClose: () => void;
  children: ReactNode;
}

export default function AdminDialog({ title, busy, onClose, children }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog ref={dialog} className="admin-dialog" aria-labelledby={titleId}
      onCancel={(event) => { event.preventDefault(); if (!busy) onClose(); }}>
      <header className="dialog-header">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="btn-back" onClick={onClose} disabled={busy} aria-label="Cerrar">×</button>
      </header>
      {children}
    </dialog>
  );
}
