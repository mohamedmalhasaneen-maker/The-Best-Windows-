import { useEffect } from 'react';
import { motion } from 'motion/react';
import { AlertCircle, FilePlus2, Loader2, Save, X } from 'lucide-react';

interface NewQuoteConfirmModalProps {
  isOpen: boolean;
  systemLabel: string;
  currentQuoteNumber?: string;
  isSaving: boolean;
  errorMessage: string | null;
  onConfirmSaveAndNew: () => void;
  onCancel: () => void;
}

export default function NewQuoteConfirmModal({
  isOpen,
  systemLabel,
  currentQuoteNumber,
  isSaving,
  errorMessage,
  onConfirmSaveAndNew,
  onCancel,
}: NewQuoteConfirmModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onCancel]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-quote-confirm-title"
    >
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!isSaving) onCancel();
        }}
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm cursor-pointer"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 14 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 14 }}
        transition={{ type: 'spring', duration: 0.35 }}
        className="relative bg-white w-full max-w-md overflow-hidden rounded-3xl shadow-2xl border border-slate-200 z-10 text-right"
        dir="rtl"
      >
        <div className="h-2 bg-gradient-to-r from-[#FACC15] via-[#F59E0B] to-[#0F172A]" />

        <div className="flex items-center justify-between px-6 py-4 bg-[#0F172A] text-white">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-[#FACC15]/15 rounded-xl border border-[#FACC15]/30">
              <FilePlus2 size={20} className="text-[#FACC15]" />
            </div>
            <div>
              <h3 id="new-quote-confirm-title" className="text-base font-black font-display text-white">
                فتح عرض سعر جديد
              </h3>
              <p className="text-[11px] text-slate-300 font-bold flex items-center gap-2">
                <span>نظام {systemLabel}</span>
                {currentQuoteNumber && (
                  <span className="font-mono text-[#FACC15] bg-white/10 px-1.5 py-0.5 rounded">
                    {currentQuoteNumber}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onCancel}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition cursor-pointer disabled:opacity-40"
            aria-label="إغلاق"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm sm:text-base font-bold text-slate-800 leading-relaxed">
            هل تريد فتح عرض سعر جديد؟ سيتم حفظ العرض الحالي والانتقال إلى عرض جديد.
          </p>

          {errorMessage && (
            <div
              role="alert"
              className="bg-rose-50 border-2 border-rose-200 rounded-2xl p-3.5 flex items-start gap-2.5 text-rose-900 text-xs font-bold"
            >
              <AlertCircle size={18} className="text-rose-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-black text-rose-950">تعذر حفظ العرض الحالي</p>
                <p className="leading-relaxed text-rose-800">{errorMessage}</p>
              </div>
            </div>
          )}

          <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              disabled={isSaving}
              onClick={onCancel}
              className="min-h-[44px] px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs sm:text-sm rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              إلغاء
            </button>

            <button
              type="button"
              disabled={isSaving}
              onClick={onConfirmSaveAndNew}
              className="min-h-[44px] px-5 py-2.5 bg-[#FACC15] hover:bg-amber-400 text-[#0F172A] font-black text-xs sm:text-sm rounded-xl shadow-md transition flex items-center justify-center gap-2 cursor-pointer active:scale-95 disabled:opacity-60"
            >
              {isSaving ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>جاري حفظ العرض الحالي...</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>حفظ وفتح عرض جديد</span>
                </>
              )}
            </button>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
