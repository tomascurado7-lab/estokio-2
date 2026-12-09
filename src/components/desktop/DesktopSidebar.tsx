import React, { useState } from 'react';
import { useApp, MobileScreen, DesktopView } from '../../context/AppContext';
import { SafeStockLogo } from '../common/SafeStockLogo';
import {
  LayoutDashboard,
  Boxes,
  ShoppingCart,
  Truck,
  ArrowLeftRight,
  Trash2,
  CheckSquare,
  BarChart3,
  Users,
  Settings,
  Shield,
  ChevronLeft,
  ChevronRight,
  Plus,
  Sparkles,
  X,
  LogOut
} from 'lucide-react';

interface SidebarLink {
  key: string;
  mobileScreen: MobileScreen;
  desktopView: DesktopView;
  label: string;
  icon: React.ReactNode;
  count?: number;
}

interface DesktopSidebarProps {
  forceCollapsed?: boolean;
}

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({ forceCollapsed = false }) => {
  const {
    mobileScreen,
    setMobileScreen,
    desktopView,
    setDesktopView,
    setActiveQuickModal,
    products,
    pendingDeliveriesCount,
    deliveries,
    tasks,
    criticalProductsCount,
    logout
  } = useApp();

  const [isManualCollapsed, setIsManualCollapsed] = useState(false);
  const [isProCardDismissed, setIsProCardDismissed] = useState(false);

  const isCollapsed = forceCollapsed || isManualCollapsed;

  const pendingTasksCount = tasks.filter((t) => t.status !== 'concluida').length;

  const links: SidebarLink[] = [
    {
      key: 'dashboard',
      mobileScreen: 'home',
      desktopView: 'dashboard',
      label: 'Dashboard',
      icon: <LayoutDashboard className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'inventory',
      mobileScreen: 'stock',
      desktopView: 'inventory',
      label: 'Inventário',
      icon: <Boxes className="w-5 h-5 shrink-0" />,
      count: criticalProductsCount > 0 ? criticalProductsCount : undefined,
    },
    {
      key: 'purchases',
      mobileScreen: 'more',
      desktopView: 'suppliers', // opens purchases in control room
      label: 'Compras & Encomendas',
      icon: <ShoppingCart className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'receptions',
      mobileScreen: 'reception',
      desktopView: 'receptions',
      label: 'Receções',
      icon: <Truck className="w-5 h-5 shrink-0" />,
      count: pendingDeliveriesCount > 0 ? pendingDeliveriesCount : undefined,
    },
    {
      key: 'transfers',
      mobileScreen: 'stock',
      desktopView: 'ledger',
      label: 'Transferências & Razão',
      icon: <ArrowLeftRight className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'waste',
      mobileScreen: 'waste',
      desktopView: 'waste',
      label: 'Desperdício & Quebras',
      icon: <Trash2 className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'tasks',
      mobileScreen: 'tasks',
      desktopView: 'tasks',
      label: 'Tarefas do Turno',
      icon: <CheckSquare className="w-5 h-5 shrink-0" />,
      count: pendingTasksCount > 0 ? pendingTasksCount : undefined,
    },
    {
      key: 'reports',
      mobileScreen: 'reports',
      desktopView: 'reports',
      label: 'Relatórios & Custos',
      icon: <BarChart3 className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'settings',
      mobileScreen: 'more',
      desktopView: 'settings',
      label: 'Definições & Equipa',
      icon: <Settings className="w-5 h-5 shrink-0" />,
    },
    {
      key: 'admin',
      mobileScreen: 'admin',
      desktopView: 'admin',
      label: 'Administração Total',
      icon: <Shield className="w-5 h-5 shrink-0" />,
    },
  ];

  const handleNavigate = (link: SidebarLink) => {
    setMobileScreen(link.mobileScreen);
    setDesktopView(link.desktopView);
  };

  const isActiveLink = (link: SidebarLink) => {
    return desktopView === link.desktopView;
  };

  return (
    <aside
      className={`bg-[#273044] text-[#f9f9ff] flex flex-col justify-between shrink-0 z-20 border-r border-white/10 h-screen sticky top-0 select-none transition-all duration-300 ease-in-out ${
        isCollapsed ? 'w-20' : 'w-72 lg:w-80'
      }`}
    >
      <div className={`flex flex-col gap-4 ${isCollapsed ? 'p-3' : 'p-5'}`}>
        {/* Brand Logo & Title */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl overflow-hidden shrink-0 shadow-md shadow-[#2563EB]/30 border border-blue-400/25 bg-[#EAF3FF] p-1.5 flex items-center justify-center">
              <SafeStockLogo className="w-full h-full" />
            </div>
            {!isCollapsed && (
              <div className="transition-opacity duration-200 min-w-0">
                <span className="text-[17px] tracking-tight text-white font-extrabold block leading-tight">
                  Safe <span className="text-[#60a5fa]">Stock</span>
                </span>
                <span className="text-[10px] tracking-wider text-blue-200/80 font-semibold block truncate">
                  Gestão inteligente de stock
                </span>
              </div>
            )}
          </div>

          {/* Manual Collapse / Expand Toggle Button (only when not forced) */}
          {!forceCollapsed && (
            <button
              onClick={() => setIsManualCollapsed(!isManualCollapsed)}
              className="w-8 h-8 rounded-lg bg-white/5 hover:bg-white/15 text-[#8ea3bf] hover:text-white flex items-center justify-center transition-all cursor-pointer shrink-0"
              title={isCollapsed ? 'Expandir barra lateral' : 'Recolher barra lateral'}
            >
              {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          )}
        </div>

        {/* Quick Add Product Button */}
        <button
          onClick={() => setActiveQuickModal('novo_produto')}
          title="Adicionar novo produto ao stock"
          className={`w-full py-2.5 rounded-xl bg-[#246bfd] hover:bg-[#1a5adb] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-md shadow-[#246bfd]/30 transition-all active:scale-95 cursor-pointer ${
            isCollapsed ? 'px-0' : 'px-4'
          }`}
        >
          <Plus className="w-4 h-4" />
          {!isCollapsed && <span>Novo Produto</span>}
        </button>

        {/* Navigation Menu Links */}
        <nav className="flex flex-col gap-1 overflow-y-auto max-h-[calc(100vh-280px)] no-scrollbar">
          {links.map((link) => {
            const active = isActiveLink(link);
            return (
              <button
                key={link.key}
                onClick={() => handleNavigate(link)}
                title={isCollapsed ? link.label : undefined}
                className={`relative flex items-center rounded-xl font-medium text-[13px] transition-all text-left cursor-pointer group ${
                  isCollapsed ? 'justify-center p-2.5' : 'justify-between px-3.5 py-2.5'
                } ${
                  active
                    ? 'bg-[#246bfd] text-white shadow-md shadow-[#246bfd]/25 font-bold'
                    : 'text-[#a2b4cf] hover:text-white hover:bg-white/8'
                }`}
              >
                {/* Active Indicator Strip */}
                {active && (
                  <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1.5 h-6 bg-white rounded-r-full shadow-sm" />
                )}

                <div className={`flex items-center gap-3 ${isCollapsed ? 'justify-center' : 'min-w-0'}`}>
                  {link.icon}
                  {!isCollapsed && <span className="truncate">{link.label}</span>}
                </div>

                {/* Pulsing dot when reception is in conference */}
                {link.key === 'receptions' && deliveries.some((d) => d.status === 'em_conferencia') && (
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? 'bg-white animate-pulse' : 'bg-[#246bfd] animate-ping'
                    } ${isCollapsed ? 'absolute top-2 right-2' : 'ml-auto mr-1.5'}`}
                    title="Receção em conferência ativa"
                  />
                )}

                {link.count !== undefined && !isCollapsed && (
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      active ? 'bg-white/25 text-white' : 'bg-rose-500 text-white'
                    }`}
                  >
                    {link.count}
                  </span>
                )}

                {link.count !== undefined && isCollapsed && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#273044]" />
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Area: Pro Plan Card & Logout */}
      <div className="p-3 lg:p-4 flex flex-col gap-2 border-t border-white/10">
        {!isProCardDismissed && (
          <div
            className={`rounded-2xl bg-white/5 border border-white/10 relative transition-all ${
              isCollapsed ? 'p-2 flex flex-col items-center justify-center text-center' : 'p-3.5'
            }`}
          >
            {isCollapsed ? (
              <div title="Plano Gastronomia Pro • 78% utilizado">
                <Sparkles className="w-5 h-5 text-emerald-400 mx-auto" />
                <span className="block text-[8px] font-bold text-emerald-400 mt-0.5">78%</span>
              </div>
            ) : (
              <>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      PRO MAPUTO
                    </span>
                  </div>
                  <button
                    onClick={() => setIsProCardDismissed(true)}
                    className="text-slate-400 hover:text-white p-0.5 rounded cursor-pointer"
                    title="Fechar cartão"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <h4 className="text-xs font-bold text-white mt-1.5">Plano Gastronomia Pro</h4>
                <p className="text-[10px] text-slate-300 mt-0.5 leading-tight">
                  Controlo total de inventário, auditorias e bases de dados.
                </p>
                <div className="mt-2.5 pt-2 border-t border-white/10 space-y-1">
                  <div className="flex items-center justify-between text-[10px] text-slate-300 font-medium">
                    <span>780 / 1.000 Guias</span>
                    <span className="text-emerald-400 font-bold">78%</span>
                  </div>
                  <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#246bfd] to-emerald-400 rounded-full"
                      style={{ width: '78%' }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        )}

        <button
          onClick={logout}
          title="Terminar sessão"
          className={`w-full flex items-center rounded-xl text-[13px] font-semibold text-rose-300 hover:text-white hover:bg-rose-500/20 border border-transparent hover:border-rose-400/30 transition-all cursor-pointer ${
            isCollapsed ? 'justify-center p-2.5' : 'justify-start gap-3 px-3.5 py-2.5'
          }`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Terminar Sessão</span>}
        </button>
      </div>
    </aside>
  );
};
