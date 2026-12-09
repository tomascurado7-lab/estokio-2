import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, X, Barcode, CheckCircle2, ArrowRight } from 'lucide-react';
import { Product } from '../../../types';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  products,
  onSelectProduct
}) => {
  const [manualCode, setManualCode] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [scanningSuccess, setScanningSuccess] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
      setManualCode('');
      setScanningSuccess(null);
      setErrorMessage('');
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  const startCamera = async () => {
    try {
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' }
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setCameraActive(true);
      }
    } catch (e) {
      // Camera not available in preview environment, keep manual fallback
      setCameraActive(false);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleDetectedCode = (code: string) => {
    if (navigator.vibrate) {
      navigator.vibrate([40, 60, 40]);
    }
    setScanningSuccess(code);

    const found = products.find(
      (p) =>
        p.sku.toLowerCase() === code.toLowerCase() ||
        p.id.toLowerCase() === code.toLowerCase() ||
        p.name.toLowerCase().includes(code.toLowerCase())
    );

    setTimeout(() => {
      if (found) {
        onSelectProduct(found);
        onClose();
      } else {
        setErrorMessage(`Nenhum produto cadastrado com o código "${code}".`);
        setScanningSuccess(null);
      }
    }, 600);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleDetectedCode(manualCode.trim());
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-[#061022]/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ scale: 0.95, opacity: 0, y: 15 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.95, opacity: 0, y: 15 }}
          className="relative w-full max-w-sm bg-white dark:bg-[#101e36] rounded-3xl p-5 shadow-2xl border border-slate-200 dark:border-white/10 z-10 overflow-hidden text-[#121b2e] dark:text-white"
        >
          {/* Header */}
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
                <Barcode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold">Leitor de Código de Barras</h3>
                <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">Câmara do dispositivo ou SKU</p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Viewfinder Area */}
          <div className="mt-4 relative w-full h-48 bg-slate-900 rounded-2xl overflow-hidden flex items-center justify-center border border-slate-800">
            {cameraActive ? (
              <video
                ref={videoRef}
                className="w-full h-full object-cover"
                playsInline
                muted
              />
            ) : (
              <div className="text-center p-4">
                <Camera className="w-8 h-8 text-slate-500 mx-auto mb-2 opacity-60" />
                <p className="text-xs text-slate-400">Modo de simulação ativa</p>
                <p className="text-[10px] text-slate-500 mt-1">Aponte para o código ou digite o SKU abaixo</p>
              </div>
            )}

            {/* Target Reticle */}
            <div className="absolute inset-8 border-2 border-dashed border-[#246bfd]/60 rounded-xl pointer-events-none flex items-center justify-center">
              {/* Animated laser line */}
              <motion.div
                animate={{ y: [-60, 60, -60] }}
                transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
                className="w-full h-0.5 bg-gradient-to-r from-transparent via-red-500 to-transparent shadow-[0_0_8px_#ef4444]"
              />
            </div>

            {scanningSuccess && (
              <div className="absolute inset-0 bg-emerald-600/90 flex flex-col items-center justify-center text-white backdrop-blur-sm">
                <CheckCircle2 className="w-10 h-10 mb-1 animate-bounce" />
                <span className="text-sm font-bold">Código Identificado!</span>
                <span className="text-xs font-mono mt-0.5">{scanningSuccess}</span>
              </div>
            )}
          </div>

          {errorMessage && (
            <p className="mt-2 text-xs font-semibold text-rose-500 text-center">
              {errorMessage}
            </p>
          )}

          {/* Quick Test Barcode Buttons */}
          <div className="mt-3">
            <span className="text-[11px] font-semibold text-[#555e68] dark:text-[#8ea3bf] block mb-1.5">
              Simular leitura rápida:
            </span>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => handleDetectedCode('SKU-4091')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-[#246bfd]/10 hover:text-[#246bfd] text-[11px] font-bold transition-all cursor-pointer"
              >
                Frango (SKU-4091)
              </button>
              <button
                type="button"
                onClick={() => handleDetectedCode('SKU-7729')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-[#246bfd]/10 hover:text-[#246bfd] text-[11px] font-bold transition-all cursor-pointer"
              >
                Tomate (SKU-7729)
              </button>
              <button
                type="button"
                onClick={() => handleDetectedCode('SKU-2M-01')}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-[#246bfd]/10 hover:text-[#246bfd] text-[11px] font-bold transition-all cursor-pointer"
              >
                Cerveja 2M (Bar)
              </button>
            </div>
          </div>

          {/* Manual Input Fallback */}
          <form onSubmit={handleManualSubmit} className="mt-4 pt-3 border-t border-slate-100 dark:border-white/10">
            <label className="block text-xs font-semibold mb-1 text-[#555e68] dark:text-[#8ea3bf]">
              Digitar SKU ou código manualmente:
            </label>
            <div className="flex items-center gap-2">
              <input
                type="text"
                placeholder="Ex: SKU-4091 ou Nome"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-sm font-semibold outline-none focus:border-[#246bfd]"
              />
              <button
                type="submit"
                className="w-10 h-10 rounded-xl bg-[#246bfd] hover:bg-[#1d4ed8] text-white flex items-center justify-center font-bold active:scale-95 transition-all cursor-pointer shadow-md shadow-[#246bfd]/30"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>
        </motion.div>
      </div>
    </AnimatePresence>
  );
};
