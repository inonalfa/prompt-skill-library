import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog ref={ref} aria-labelledby="modal-title" onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header>
        <h2 id="modal-title">{title}</h2>
        <button type="button" className="icon" aria-label="סגירה" onClick={onClose}><X size={20} strokeWidth={2} /></button>
      </header>
      {children}
    </dialog>
  );
}
