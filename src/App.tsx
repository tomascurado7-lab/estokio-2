import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { AppProvider, useApp } from './context/AppContext';
import { useBreakpoint } from './hooks/useBreakpoint';
import { useCommandPalette } from './hooks/useCommandPalette';

import { MobileNavBar } from './components/mobile/MobileNavBar';
import { MobileHome } from './components/mobile/MobileHome';
import { MobileStock } from './components/mobile/MobileStock';
import { MobileSales } from './components/mobile/MobileSales';
import { MobileProductDetail } from './components/mobile/MobileProductDetail';
import { MobileCountStock } from './components/mobile/MobileCountStock';
import { MobileReception } from './components/mobile/MobileReception';
import { MobileWaste } from './components/mobile/MobileWaste';
import { MobileTasks } from './components/mobile/MobileTasks';
import { MobileReports } from './components/mobile/MobileReports';
import { MobileMore } from './components/mobile/MobileMore';
import { LoginScreen } from './components/auth/LoginScreen';
import { ToastContainer } from './components/common/ToastContainer';
import { NotificationDrawer } from './components/mobile/NotificationDrawer';
import { QuickActionSheet } from './components/mobile/QuickActionSheet';
import { CommandPaletteModal } from './components/common/CommandPaletteModal';
import { SplashScreen } from './components/common/SplashScreen';

import { DesktopSidebar } from './components/desktop/DesktopSidebar';
import { DesktopTopBar } from './components/desktop/DesktopTopBar';
import { DesktopDashboard } from './components/desktop/DesktopDashboard';
import { DesktopInventory } from './components/desktop/DesktopInventory';
import { DesktopReceptions } from './components/desktop/DesktopReceptions';
import { DesktopTasks } from './components/desktop/DesktopTasks';
import { DesktopPurchases } from './components/desktop/DesktopPurchases';
import { DesktopReports } from './components/desktop/DesktopReports';
import { DesktopWaste } from './components/desktop/DesktopWaste';
import { DesktopSettings } from './components/desktop/DesktopSettings';
import { DesktopLedgerChart, getLocalDateKey } from './components/desktop/DesktopLedgerChart';
import { AdminPanel } from './components/admin/AdminPanel';

const AppContent: React.FC = () => {
  const {
    mobileScreen,
    isAuthenticated,
    desktopView,
    toast,
  } = useApp();

  const { isMobile, isTablet, isDesktop } = useBreakpoint();
  const { isOpen: isCommandPaletteOpen, openPalette, closePalette } = useCommandPalette();

  // If not authenticated or on login screen, present Login Screen (satisfying E2E sign-in test scenarios)
  if (!isAuthenticated || mobileScreen === 'login' || desktopView === 'login') {
    return (
      <div className="min-h-screen bg-[#F7FAFF] w-full text-[#10234F] overflow-x-hidden">
        <LoginScreen />
        <ToastContainer toast={toast} />
      </div>
    );
  }

  // Mobile Viewport (< 768px): Native responsive app experience
  if (isMobile) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] flex flex-col text-[#121b2e] dark:text-white antialiased selection:bg-[#246bfd] selection:text-white">
        <main className="flex-1 w-full pb-28">
          {mobileScreen === 'home' && <MobileHome />}
          {mobileScreen === 'stock' && <MobileStock />}
          {mobileScreen === 'sales' && <MobileSales />}
          {mobileScreen === 'product_detail' && <MobileProductDetail />}
          {mobileScreen === 'count_stock' && <MobileCountStock />}
          {mobileScreen === 'reception' && <MobileReception />}
          {mobileScreen === 'waste' && <MobileWaste />}
          {mobileScreen === 'tasks' && <MobileTasks />}
          {mobileScreen === 'reports' && <MobileReports />}
          {mobileScreen === 'more' && <MobileMore />}
          {mobileScreen === 'admin' && <AdminPanel />}
        </main>

        {/* Bottom Floating Navigation on Mobile */}
        <QuickActionSheet />
        <MobileNavBar />

        {/* Global Drawers & Modals */}
        <NotificationDrawer />
        <ToastContainer toast={toast} />
      </div>
    );
  }

  // Tablet (768px - 1023px) and Desktop (≥ 1024px): "ESTOKIO CONTROL ROOM"
  return (
    <div className="min-h-screen bg-[#F4F6FB] dark:bg-[#09111e] flex text-[#121b2e] dark:text-white antialiased selection:bg-[#246bfd] selection:text-white">
      {/* 1. Sidebar (Collapsed icon-only on tablet, full 320px collapsible on desktop) */}
      <div className="shrink-0">
        <DesktopSidebar forceCollapsed={isTablet} />
      </div>

      {/* 2. Main Content Canvas */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen overflow-x-hidden">
        {/* Desktop / Tablet Header */}
        <DesktopTopBar onOpenCommandPalette={openPalette} />

        {/* Responsive Content Container */}
        <main className={`flex-1 w-full mx-auto max-w-[1600px] ${desktopView === 'inventory' || desktopView === 'receptions' ? 'flex flex-col overflow-hidden' : 'pb-8'}`}>
          {/* View Dispatcher based on active desktop view or mobile screen fallback */}
          {desktopView === 'admin' || mobileScreen === 'admin' ? (
            <AdminPanel />
          ) : desktopView === 'suppliers' ? (
            <DesktopPurchases />
          ) : desktopView === 'ledger' ? (
            <DesktopLedgerView />
          ) : mobileScreen === 'count_stock' ? (
            <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
              <MobileCountStock />
            </div>
          ) : mobileScreen === 'product_detail' ? (
            <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto">
              <MobileProductDetail />
            </div>
          ) : desktopView === 'waste' || mobileScreen === 'waste' ? (
            <DesktopWaste />
          ) : desktopView === 'reports' || mobileScreen === 'reports' ? (
            <DesktopReports />
          ) : desktopView === 'settings' || mobileScreen === 'more' ? (
            <DesktopSettings />
          ) : desktopView === 'tasks' || mobileScreen === 'tasks' ? (
            <DesktopTasks />
          ) : desktopView === 'receptions' || mobileScreen === 'reception' ? (
            <DesktopReceptions />
          ) : desktopView === 'inventory' || mobileScreen === 'stock' ? (
            <DesktopInventory />
          ) : (
            <DesktopDashboard />
          )}
        </main>
      </div>

      {/* Global Command Palette Spotlight (Ctrl+K or /) */}
      <CommandPaletteModal isOpen={isCommandPaletteOpen} onClose={closePalette} />

      {/* Operational Notifications Slide-over Drawer */}
      <NotificationDrawer />

      {/* Global Toast Container */}
      <ToastContainer toast={toast} />
    </div>
  );
};

// Desktop Ledger View for Stock Movements
const DesktopLedgerView: React.FC = () => {
  const { stockLedger, darkMode } = useApp();
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);

  const visibleLedgerEntries = useMemo(() => {
    if (!selectedDateKey) return stockLedger;
    return stockLedger.filter((entry) => {
      const parsed = new Date(entry.timestamp);
      if (Number.isNaN(parsed.getTime())) return false;
      return getLocalDateKey(parsed) === selectedDateKey;
    });
  }, [stockLedger, selectedDateKey]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#121b2e] dark:text-white">Livro-Razão de Movimentos de Stock</h1>
          <p className="text-sm text-[#4d5f7b] dark:text-[#8ea3bf]">
            Histórico e auditoria contínua de movimentações persistidas no Firebase Firestore
          </p>
        </div>
      </div>

      {/* Interactive 30-day Daily Stock Inflows & Outflows Line Chart */}
      <DesktopLedgerChart
        entries={stockLedger}
        darkMode={darkMode}
        selectedDateKey={selectedDateKey}
        onSelectDateKey={setSelectedDateKey}
      />

      <div className="bg-white dark:bg-[#101b2f] rounded-2xl border border-[#c2c6d8]/40 dark:border-white/10 shadow-sm overflow-hidden">
        <div className="p-4 bg-[#f9f9ff] dark:bg-white/5 border-b border-[#c2c6d8]/30 dark:border-white/10 flex items-center justify-between gap-3 text-xs font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">
          <div className="flex items-center gap-3">
            <span className="tabular-nums">
              {selectedDateKey
                ? `${visibleLedgerEntries.length} de ${stockLedger.length} Transações`
                : `${stockLedger.length} Transações Registadas`}
            </span>
            {selectedDateKey && (
              <button
                type="button"
                onClick={() => setSelectedDateKey(null)}
                className="text-[#246bfd] dark:text-[#6ea2ff] hover:underline font-semibold whitespace-nowrap shrink-0"
              >
                Limpar filtro do dia
              </button>
            )}
          </div>
          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
            Imutabilidade Garantida
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#f1f3ff] dark:bg-white/5 border-b border-[#c2c6d8]/30 dark:border-white/10 text-[#555e68] dark:text-slate-400 text-[11px] font-semibold uppercase">
                <th className="py-3 px-4">Data / Hora</th>
                <th className="py-3 px-4">Produto</th>
                <th className="py-3 px-4">Operação</th>
                <th className="py-3 px-4">Origem / Destino</th>
                <th className="py-3 px-4 text-right">Variação</th>
                <th className="py-3 px-4">Operador</th>
                <th className="py-3 px-4">Motivo / Documento</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#c2c6d8]/20 dark:divide-white/5 text-[#121b2e] dark:text-white">
              {visibleLedgerEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#555e68] dark:text-slate-400">
                    {selectedDateKey
                      ? 'Sem movimentos registados no dia selecionado.'
                      : 'A carregar movimentos do Firestore...'}
                  </td>
                </tr>
              ) : (
                visibleLedgerEntries.map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#f9f9ff] dark:hover:bg-white/5 transition-colors">
                    <td className="py-3 px-4 text-[#555e68] dark:text-slate-400 font-mono tabular-nums whitespace-nowrap">
                      {new Date(entry.timestamp).toLocaleString('pt-PT')}
                    </td>
                    <td className="py-3 px-4 font-bold">{entry.productName}</td>
                    <td className="py-3 px-4">
                      <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold ${
                        entry.type === 'rececao'
                          ? 'bg-[#169B70]/10 text-[#169B70]'
                          : entry.type === 'desperdicio'
                          ? 'bg-[#ffdad6] text-[#ba1a1a]'
                          : entry.type === 'transferencia'
                          ? 'bg-[#e9edff] text-[#0052d6]'
                          : 'bg-[#F2A93B]/15 text-[#C9821E]'
                      }`}>
                        {entry.type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#4d5f7b] dark:text-slate-300">
                      {entry.location} {entry.destinationLocation ? `→ ${entry.destinationLocation}` : ''}
                    </td>
                    <td className={`py-3 px-4 font-bold text-[13px] font-mono tabular-nums text-right whitespace-nowrap ${
                      entry.amount > 0 ? 'text-[#169B70]' : entry.amount < 0 ? 'text-[#ba1a1a]' : 'text-[#121b2e] dark:text-white'
                    }`}>
                      {entry.amount > 0 ? `+${entry.amount}` : entry.amount} {entry.unit}
                    </td>
                    <td className="py-3 px-4 text-[#4d5f7b] dark:text-slate-300">{entry.user}</td>
                    <td className="py-3 px-4 text-[#555e68] dark:text-slate-400">{entry.reason || entry.title}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setShowSplash(false);
    }, 2600);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <AppProvider>
      <AnimatePresence>
        {showSplash && <SplashScreen onDismiss={() => setShowSplash(false)} />}
      </AnimatePresence>
      <AppContent />
    </AppProvider>
  );
}
