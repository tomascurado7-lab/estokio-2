import React, { useMemo } from 'react';
import { ShoppingCart, Plus, ArrowUpRight, Package, BarChart3 } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const MobileSales: React.FC = () => {
  const {
    products,
    stockLedger,
    setActiveQuickModal,
    setMobileScreen,
    setMobileTab,
  } = useApp();

  const { salesEntries, totalRevenueToday, totalUnitsToday, totalSalesCount } = useMemo(() => {
    const productById = new Map(products.map((p) => [p.id, p]));
    const todayStr = new Date().toDateString();

    const sales = stockLedger.filter((entry) => {
      const reason = (entry.reason || entry.title || '').toLowerCase();
      return (
        entry.amount < 0 &&
        (reason.includes('venda') || entry.type === 'consumo')
      );
    });

    let revenueToday = 0;
    let unitsToday = 0;

    for (const entry of sales) {
      const entryDate = new Date(entry.timestamp);
      const qty = Math.abs(entry.amount);
      const prod = productById.get(entry.productId);
      const unitPrice = prod?.pricePerUnit ?? 0;

      if (!Number.isNaN(entryDate.getTime()) && entryDate.toDateString() === todayStr) {
        unitsToday += qty;
        revenueToday += qty * unitPrice;
      }
    }

    return {
      salesEntries: sales.slice(0, 25),
      totalRevenueToday: revenueToday,
      totalUnitsToday: Number(unitsToday.toFixed(1)),
      totalSalesCount: sales.length,
    };
  }, [products, stockLedger]);

  return (
    <div className="px-4 pt-5 pb-8 max-w-md mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#252b36] dark:text-white tracking-tight">
            Vendas
          </h1>
          <p className="text-xs text-[#8992a2] dark:text-[#8ea3bf] mt-0.5">
            Registo de vendas com dedução automática no stock
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveQuickModal('nova_venda')}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Nova venda
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-3 bg-white dark:bg-[#101b2f] rounded-2xl border border-[#edf0f4] dark:border-white/10 divide-x divide-[#edf0f4] dark:divide-white/10 overflow-hidden">
        <div className="p-3.5">
          <span className="block text-[11px] font-medium text-[#8992a2] dark:text-[#8ea3bf]">
            Receita Hoje
          </span>
          <span className="mt-1 block text-base font-bold font-mono tabular-nums text-[#252b36] dark:text-white">
            {totalRevenueToday.toLocaleString('pt-PT')} MT
          </span>
        </div>
        <div className="p-3.5">
          <span className="block text-[11px] font-medium text-[#8992a2] dark:text-[#8ea3bf]">
            Qtd. Hoje
          </span>
          <span className="mt-1 block text-base font-bold font-mono tabular-nums text-[#2563eb] dark:text-[#60a5fa]">
            {totalUnitsToday}
          </span>
        </div>
        <div className="p-3.5">
          <span className="block text-[11px] font-medium text-[#8992a2] dark:text-[#8ea3bf]">
            Registos
          </span>
          <span className="mt-1 block text-base font-bold font-mono tabular-nums text-[#252b36] dark:text-white">
            {totalSalesCount}
          </span>
        </div>
      </div>

      {/* Quick shortcut to Full Reports */}
      <button
        type="button"
        onClick={() => {
          setMobileTab('relatorios');
          setMobileScreen('reports');
        }}
        className="w-full p-3.5 rounded-2xl bg-white dark:bg-[#101b2f] border border-[#edf0f4] dark:border-white/10 flex items-center justify-between text-left hover:border-[#bfdbfe] dark:hover:border-blue-500/40 transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] grid place-items-center shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div>
            <strong className="block text-xs font-bold text-[#252b36] dark:text-white">
              Relatórios &amp; Margens
            </strong>
            <span className="block text-[11px] text-[#8992a2] dark:text-[#8ea3bf]">
              Consultar evolução de consumo e stock
            </span>
          </div>
        </div>
        <ArrowUpRight className="w-4 h-4 text-[#8992a2]" />
      </button>

      {/* Sales Ledger History */}
      <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#edf0f4] dark:border-white/10 overflow-hidden">
        <div className="px-4 py-3 border-b border-[#edf0f4] dark:border-white/10 flex items-center justify-between">
          <h2 className="text-xs font-bold uppercase tracking-wider text-[#8992a2] dark:text-[#8ea3bf]">
            Vendas e Saídas Recentes
          </h2>
          <span className="text-[11px] font-mono tabular-nums text-[#8992a2] dark:text-[#8ea3bf]">
            {salesEntries.length} itens
          </span>
        </div>

        {salesEntries.length === 0 ? (
          <div className="p-8 text-center">
            <div className="w-11 h-11 rounded-2xl bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] grid place-items-center mx-auto mb-3">
              <ShoppingCart className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-[#252b36] dark:text-white">
              Sem vendas registadas ainda
            </p>
            <p className="text-xs text-[#8992a2] dark:text-[#8ea3bf] mt-1 mb-4">
              Registe a sua primeira venda para atualizar o stock em tempo real.
            </p>
            <button
              type="button"
              onClick={() => setActiveQuickModal('nova_venda')}
              className="px-4 py-2 rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs font-semibold cursor-pointer"
            >
              Registar primeira venda
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#edf0f4] dark:divide-white/5">
            {salesEntries.map((entry) => {
              const prod = products.find((p) => p.id === entry.productId);
              const qty = Math.abs(entry.amount);
              const totalMt = prod ? qty * prod.pricePerUnit : 0;

              return (
                <div
                  key={entry.id}
                  className="px-4 py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#eff6ff] dark:bg-blue-500/15 text-[#2563eb] dark:text-[#60a5fa] grid place-items-center shrink-0">
                      <Package className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#252b36] dark:text-white truncate">
                        {entry.productName}
                      </p>
                      <p className="text-[11px] text-[#8992a2] dark:text-[#8ea3bf] truncate">
                        {entry.reason || entry.title} ·{' '}
                        <span className="font-mono tabular-nums">
                          {new Date(entry.timestamp).toLocaleTimeString('pt-PT', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-bold font-mono tabular-nums text-[#252b36] dark:text-white">
                      {totalMt > 0 ? `${totalMt.toLocaleString('pt-PT')} MT` : `-${qty} ${entry.unit}`}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-[#8992a2] dark:text-[#8ea3bf]">
                      -{qty} {entry.unit}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
