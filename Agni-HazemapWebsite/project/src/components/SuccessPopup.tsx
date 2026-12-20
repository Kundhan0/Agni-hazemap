import { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';

type SuccessPopupProps = {
  open: boolean;
  message: string;
  onDismiss: () => void;
};

export default function SuccessPopup({ open, message, onDismiss }: SuccessPopupProps) {
  useEffect(() => {
    if (!open) return;
    const handler = () => onDismiss();
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onDismiss]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm" onClick={onDismiss} />
      <div className="relative w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-2xl animate-[scaleIn_0.3s_ease-out]">
        <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100">
          <div className="relative">
            <CheckCircle2 className="h-16 w-16 text-emerald-600" />
            <span className="absolute inset-0 rounded-full bg-emerald-400/40 animate-[pulse-ring_1.5s_ease-out_infinite]" />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-slate-900">Success!</h2>
        <p className="mt-2 text-slate-600">{message}</p>
        <p className="mt-4 text-xs text-slate-400">Press any key or click anywhere to continue</p>
      </div>
    </div>
  );
}
