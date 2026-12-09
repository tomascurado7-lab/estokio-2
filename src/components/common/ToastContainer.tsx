import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ToastMessage } from '../../types';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';

interface ToastContainerProps {
  toast: ToastMessage | null;
  onClose?: () => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toast, onClose }) => {
  return (
    <div className="fixed top-4 left-1/2 -translate-x-1/2 z-[9999] w-[90%] max-w-sm pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -15, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 300 }}
            className={`pointer-events-auto p-3.5 rounded-2xl shadow-xl flex items-center justify-between gap-3 text-white backdrop-blur-md border ${
              toast.type === 'success'
                ? 'bg-emerald-900/95 border-emerald-500/40'
                : toast.type === 'error'
                ? 'bg-red-900/95 border-red-500/40'
                : toast.type === 'warning'
                ? 'bg-amber-900/95 border-amber-500/40'
                : 'bg-[#10243D]/95 border-[#246bfd]/40'
            }`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />}
              {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0" />}
              {toast.type === 'warning' && <AlertTriangle className="w-5 h-5 text-amber-400 flex-shrink-0" />}
              {toast.type === 'info' && <Info className="w-5 h-5 text-[#3b82f6] flex-shrink-0" />}
              <span className="text-xs font-semibold leading-tight line-clamp-2">
                {toast.message}
              </span>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="text-white/60 hover:text-white transition-colors p-1"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
