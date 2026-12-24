import { Check, Copy } from 'lucide-react';
import { useEffect, useState } from 'react';

export function CopyButton({ text, label, onError }: { text: string; label: string; onError: (message: string) => void }) {
  const [copied, setCopied] = useState(0);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(0), 1800);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied((n) => n + 1);
    } catch {
      onError('ההעתקה נחסמה בדפדפן. סמנו את הטקסט והעתיקו ידנית.');
    }
  }

  return (
    <button type="button" className="button quiet copy" data-done={copied > 0} onClick={copy} aria-label={`העתקת ${label}`}>
      <span className="swap" aria-hidden="true">
        <Copy size={18} strokeWidth={2} />
        <Check size={18} strokeWidth={2} />
      </span>
      <span aria-live="polite">{copied ? 'הועתק' : 'העתקה'}</span>
    </button>
  );
}
