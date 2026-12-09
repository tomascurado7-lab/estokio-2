import React from 'react';
import { Product } from '../../../types';
import { X, TrendingDown, Clock, ShieldCheck, History, Package } from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid
} from 'recharts';

interface FullProductDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
}

export const FullProductDetailModal: React.FC<FullProductDetailModalProps> = ({
  isOpen,
  onClose,
  product
}) => {
  if (!isOpen || !product) return null;

  // Mock 7-day consumption data based on unit and stock
  const avgDaily = Math.max(0.5, parseFloat((product.currentStock * 0.12).toFixed(1)));
  const consumptionData = [
    { day: 'Seg', consumo: parseFloat((avgDaily * 0.9).toFixed(1)) },
    { day: 'Ter', consumo: parseFloat((avgDaily * 1.1).toFixed(1)) },
    { day: 'Qua', consumo: parseFloat((avgDaily * 0.8).toFixed(1)) },
    { day: 'Qui', consumo: parseFloat((avgDaily * 1.3).toFixed(1)) },
    { day: 'Sex', consumo: parseFloat((avgDaily * 1.5).toFixed(1)) },
    { day: 'Sáb', consumo: parseFloat((avgDaily * 1.8).toFixed(1)) },
    { day: 'Hoje', consumo: parseFloat((avgDaily * 1.2).toFixed(1)) }
  ];

  const daysToRupture =
    avgDaily > 0 ? Math.max(1, Math.round(product.currentStock / avgDaily)) : 14;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white dark:bg-[#142036] w-full max-w-3xl rounded-2xl shadow-2xl border border-[#c2c6d8]/60 dark:border-white/10 overflow-hidden animate-in fade-in zoom-in-95 my-8">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-white/5 border-b border-slate-200/80 dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-white/10 shadow-xs"
            />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">{product.name}</h2>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-300">
                  {product.sku}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ficha Técnica Operacional & Histórico Analítico
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto custom-scroll">
          {/* Top Metric Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <span className="text-[11px] text-slate-500 font-semibold block uppercase tracking-wider">
                Stock Total
              </span>
              <span className="text-lg font-black text-[#121b2e] dark:text-white">
                {product.currentStock} {product.unit}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <span className="text-[11px] text-slate-500 font-semibold block uppercase tracking-wider">
                Mínimo Ideal
              </span>
              <span className="text-lg font-black text-[#121b2e] dark:text-white">
                {product.minStock} {product.unit}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10">
              <span className="text-[11px] text-slate-500 font-semibold block uppercase tracking-wider">
                Valor Total (MT)
              </span>
              <span className="text-lg font-black text-[#121b2e] dark:text-white">
                {(product.currentStock * product.pricePerUnit).toLocaleString('pt-PT')} MT
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30">
              <span className="text-[11px] text-amber-700 dark:text-amber-400 font-semibold block uppercase tracking-wider">
                Previsão de Rutura
              </span>
              <span className="text-lg font-black text-amber-800 dark:text-amber-300">
                {daysToRupture} dias
              </span>
            </div>
          </div>

          {/* 7-day consumption chart */}
          <div className="p-4 rounded-2xl bg-white dark:bg-[#101b2f] border border-slate-200 dark:border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingDown className="w-4 h-4 text-[#246bfd]" />
                <h3 className="text-xs font-bold text-[#121b2e] dark:text-white uppercase tracking-wider">
                  Consumo Médio dos Últimos 7 Dias ({product.unit})
                </h3>
              </div>
              <span className="text-xs text-slate-500 font-semibold">
                Média: ~{avgDaily} {product.unit}/dia
              </span>
            </div>

            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={consumptionData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="consumoGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#246bfd" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#246bfd" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.3} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#1e293b',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '12px'
                    }}
                    formatter={(val: any) => [`${val} ${product.unit}`, 'Consumo']}
                  />
                  <Area
                    type="monotone"
                    dataKey="consumo"
                    stroke="#246bfd"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#consumoGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Lots table */}
          {product.lots && product.lots.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Package className="w-4 h-4 text-slate-500" />
                <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  Lotes Registados
                </h3>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-white/10 overflow-hidden text-xs">
                <table className="w-full text-left">
                  <thead className="bg-slate-50 dark:bg-white/5 border-b border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-400">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold">Código do Lote</th>
                      <th className="py-2.5 px-3 font-semibold">Quantidade</th>
                      <th className="py-2.5 px-3 font-semibold">Validade</th>
                      <th className="py-2.5 px-3 font-semibold">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                    {product.lots.map((lot) => (
                      <tr key={lot.id}>
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800 dark:text-white">
                          {lot.code}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-slate-700 dark:text-slate-200">
                          {lot.quantity} {product.unit}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {lot.expiry}
                        </td>
                        <td className="py-2.5 px-3">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              lot.status === 'valido'
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                            }`}
                          >
                            {lot.status === 'valido' ? 'Válido' : 'Expira breve'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Movements History */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-slate-500" />
              <h3 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                Histórico de Movimentações Recentes
              </h3>
            </div>
            {product.movements && product.movements.length > 0 ? (
              <div className="rounded-xl border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden text-xs">
                {product.movements.map((mov) => (
                  <div key={mov.id} className="p-3 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-white/5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs ${
                          mov.amount >= 0
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                        }`}
                      >
                        {mov.amount >= 0 ? '+' : '-'}
                      </span>
                      <div>
                        <span className="font-bold text-slate-800 dark:text-white block">
                          {mov.title}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {mov.location} • {mov.time}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`font-black font-mono text-sm ${
                        mov.amount >= 0 ? 'text-emerald-600' : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {mov.amount >= 0 ? `+${mov.amount}` : mov.amount} {mov.unit}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">Nenhum movimento adicional registado.</p>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-50 dark:bg-white/5 border-t border-slate-200 dark:border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 bg-[#246bfd] hover:bg-[#0052d6] text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
          >
            Fechar
          </button>
        </div>
      </div>
    </div>
  );
};
