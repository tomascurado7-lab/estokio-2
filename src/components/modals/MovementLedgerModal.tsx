import React from 'react';
import { useApp } from '../../context/AppContext';

interface MovementLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const MovementLedgerModal: React.FC<MovementLedgerModalProps> = ({ isOpen, onClose }) => {
  const { stockLedger } = useApp();

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-[#c2c6d8] p-5 space-y-4 max-h-[85vh] flex flex-col animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-[#E7ECF3] pb-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#0052d6] text-2xl">receipt_long</span>
            <div>
              <h3 className="text-base font-bold text-[#121b2e]">Livro-Razão de Movimentos de Stock</h3>
              <p className="text-[11px] text-[#4d5f7b]">Registo imutável auditável em tempo real no Firestore</p>
            </div>
          </div>
          <button onClick={onClose} className="text-[#555e68] hover:text-[#121b2e]">
            <span className="material-symbols-outlined text-xl">close</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scroll space-y-2 pr-1">
          {stockLedger.length === 0 ? (
            <div className="text-center py-10 text-xs text-[#555e68]">
              A carregar histórico ou nenhum movimento registado ainda.
            </div>
          ) : (
            stockLedger.map((entry) => (
              <div
                key={entry.id}
                className="p-3 rounded-xl bg-[#f9f9ff] border border-[#c2c6d8]/40 flex items-center justify-between text-xs hover:border-[#246bfd]/40 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <div
                    className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                      entry.type === 'rececao'
                        ? 'bg-[#169B70]/10 text-[#169B70]'
                        : entry.type === 'desperdicio'
                        ? 'bg-[#ffdad6] text-[#ba1a1a]'
                        : entry.type === 'transferencia'
                        ? 'bg-[#e9edff] text-[#0052d6]'
                        : 'bg-[#F2A93B]/15 text-[#C9821E]'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {entry.type === 'rececao'
                        ? 'local_shipping'
                        : entry.type === 'desperdicio'
                        ? 'delete_sweep'
                        : entry.type === 'transferencia'
                        ? 'swap_horiz'
                        : 'calculate'}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-[#121b2e] block">{entry.productName}</span>
                    <span className="text-[11px] text-[#4d5f7b]">
                      {entry.title} • {entry.location} {entry.destinationLocation ? `→ ${entry.destinationLocation}` : ''}
                    </span>
                    <span className="text-[10px] text-[#555e68] block mt-0.5">
                      {new Date(entry.timestamp).toLocaleString('pt-PT')} • Operador: {entry.user}
                    </span>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`font-bold text-sm ${
                      entry.amount > 0 ? 'text-[#169B70]' : entry.amount < 0 ? 'text-[#ba1a1a]' : 'text-[#121b2e]'
                    }`}
                  >
                    {entry.amount > 0 ? `+${entry.amount}` : entry.amount} {entry.unit}
                  </span>
                  <span className="text-[10px] text-[#555e68] uppercase font-bold block">
                    {entry.type}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-[#E7ECF3] flex justify-between items-center text-xs text-[#555e68] shrink-0">
          <span>{stockLedger.length} transações gravadas</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-[#246bfd] text-white font-bold hover:bg-[#0052d6]"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
