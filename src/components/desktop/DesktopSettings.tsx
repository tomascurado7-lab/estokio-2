import React, { useState, useMemo } from 'react';
import {
  Search,
  Edit3,
  Star,
  ChevronRight,
  Store,
  ArrowRightLeft,
  History,
  Trash2,
  Shield,
  Radio,
  BellRing,
  Moon,
  Sun,
  Users,
  Coins,
  HelpCircle,
  Sliders,
  X,
  LogOut
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useSuppliers } from '../../hooks/useSuppliers';
import { useTeam } from '../../hooks/useTeam';
import { useSettings } from '../../hooks/useSettings';
import { AnimatedNumber } from '../common/AnimatedNumber';

// Embedded Sub-screens
import { SuppliersSubScreen } from '../mobile/more/SuppliersSubScreen';
import { TransfersSubScreen } from '../mobile/more/TransfersSubScreen';
import { AuditsSubScreen } from '../mobile/more/AuditsSubScreen';
import { WasteManagementSubScreen } from '../mobile/more/WasteManagementSubScreen';
import { IntegrationsSubScreen } from '../mobile/more/IntegrationsSubScreen';
import { TeamSubScreen } from '../mobile/more/TeamSubScreen';
import { CurrencyUnitsSubScreen } from '../mobile/more/CurrencyUnitsSubScreen';
import { SupportSubScreen } from '../mobile/more/SupportSubScreen';

// Modals
import { EditProfileSheet } from '../mobile/more/EditProfileSheet';
import { ManagePlanSheet } from '../mobile/more/ManagePlanSheet';

type SettingsTabId =
  | 'overview'
  | 'team'
  | 'integrations'
  | 'suppliers'
  | 'transfers'
  | 'audits'
  | 'waste'
  | 'currency'
  | 'support';

export const DesktopSettings: React.FC = () => {
  const {
    products,
    stockAlertsEnabled,
    setStockAlertsEnabled,
    setDesktopView,
    setMobileScreen,
    darkMode,
    toggleDarkMode,
    showToast,
    totalStockValue,
    logout
  } = useApp();

  const { suppliers } = useSuppliers();
  const { team } = useTeam();
  const { profile, settings } = useSettings();

  const [activeTab, setActiveTab] = useState<SettingsTabId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [managePlanOpen, setManagePlanOpen] = useState(false);

  const totalItemsCount = products.length;
  const criticalCount = products.filter((p) => p.status === 'critico' || p.currentStock <= p.minStock).length;
  const formattedValueK = (totalStockValue / 1000).toFixed(1);

  const handleToggleStockAlerts = () => {
    const nextState = !stockAlertsEnabled;
    setStockAlertsEnabled(nextState);
    if (nextState) {
      showToast('Notificações de stock crítico ativadas com sucesso.', 'success');
    } else {
      showToast('Notificações de stock crítico desativadas.', 'info');
    }
  };

  const navItems = useMemo(
    () => [
      {
        id: 'overview' as SettingsTabId,
        group: 'Geral',
        title: 'Preferências Gerais',
        subtitle: 'Aparência, alertas e resumo da conta',
        icon: Sliders,
        iconBg: 'bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 dark:text-[#508aff]'
      },
      {
        id: 'team' as SettingsTabId,
        group: 'Conta & Equipa',
        title: 'Equipa & Permissões',
        subtitle: `${team.length} membros com acesso`,
        icon: Users,
        iconBg: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400'
      },
      {
        id: 'integrations' as SettingsTabId,
        group: 'Sistema',
        title: 'Integrações & POS',
        subtitle: settings.posConnected ? 'POS Central ligado' : 'Desconectado',
        icon: Radio,
        iconBg: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400'
      },
      {
        id: 'suppliers' as SettingsTabId,
        group: 'Operações',
        title: 'Fornecedores & Catálogo',
        subtitle: `${suppliers.length} fornecedores ativos`,
        icon: Store,
        iconBg: 'bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 dark:text-[#508aff]'
      },
      {
        id: 'transfers' as SettingsTabId,
        group: 'Operações',
        title: 'Transferências Internas',
        subtitle: 'Entre Cozinha, Bar e Armazém',
        icon: ArrowRightLeft,
        iconBg: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400'
      },
      {
        id: 'audits' as SettingsTabId,
        group: 'Operações',
        title: 'Histórico de Auditorias',
        subtitle: 'Contagens físicas vs. sistema',
        icon: History,
        iconBg: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-400'
      },
      {
        id: 'waste' as SettingsTabId,
        group: 'Operações',
        title: 'Metas de Desperdício',
        subtitle: `Tolerância configurada: < ${settings.wasteToleranceTarget || 3.0}%`,
        icon: Trash2,
        iconBg: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400'
      },
      {
        id: 'currency' as SettingsTabId,
        group: 'Conta & Equipa',
        title: 'Moeda & Unidades',
        subtitle: `${settings.currency || 'MT'} · ${settings.unitSystem === 'imperial' ? 'Imperial' : 'Métrico'}`,
        icon: Coins,
        iconBg: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400'
      },
      {
        id: 'support' as SettingsTabId,
        group: 'Suporte',
        title: 'Ajuda & Suporte Técnico',
        subtitle: 'WhatsApp direto e FAQ',
        icon: HelpCircle,
        iconBg: 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400'
      }
    ],
    [team.length, suppliers.length, settings.posConnected, settings.wasteToleranceTarget, settings.currency, settings.unitSystem]
  );

  const filteredModules = useMemo(() => {
    const modules = navItems.filter((item) => item.id !== 'overview');
    if (!searchQuery.trim()) return modules;
    const q = searchQuery.toLowerCase();
    return modules.filter(
      (m) => m.title.toLowerCase().includes(q) || m.subtitle.toLowerCase().includes(q) || m.group.toLowerCase().includes(q)
    );
  }, [navItems, searchQuery]);

  return (
    <div className="w-full max-w-[1600px] mx-auto p-4 sm:p-6 lg:p-8 space-y-6 select-none">
      {/* 1. CONTROL ROOM HEADER */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs text-[#4d5f7b] dark:text-[#8ea3bf] font-medium mb-1">
            <span>Administração</span>
            <span aria-hidden="true">·</span>
            <span>Restaurante Central Maputo</span>
            <span aria-hidden="true">·</span>
            <span className="text-[#121b2e] dark:text-white font-semibold">Plano {profile.plan}</span>
          </div>
          <h1 className="text-2xl lg:text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight">
            Definições &amp; Equipa
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => {
              setDesktopView('admin');
              setMobileScreen('admin');
            }}
            className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#091527] dark:bg-[#246bfd] text-white hover:opacity-90 text-xs font-bold transition-all cursor-pointer"
          >
            <Shield className="w-4 h-4" />
            <span>Administração Total</span>
          </button>

          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[#8ea3bf] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab !== 'overview' && e.target.value.trim()) {
                  setActiveTab('overview');
                }
              }}
              placeholder="Pesquisar módulos ou definições..."
              className="w-full pl-9 pr-8 py-2 bg-white dark:bg-[#101b2f] rounded-xl text-xs border border-[#E7ECF3] dark:border-white/10 focus:outline-none focus:border-[#246bfd] text-[#121b2e] dark:text-white"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 2. RESPONSIVE TWO-PANE WORKSPACE */}
      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* LEFT PANE: Profile + Navigation Rail */}
        <aside className="w-full lg:w-80 shrink-0 space-y-4">
          {/* Executive Profile Card */}
          <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 border border-[#E7ECF3] dark:border-white/10 space-y-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  className="w-12 h-12 rounded-xl object-cover ring-2 ring-[#246bfd]/25 shrink-0"
                  src={profile.avatarUrl}
                  alt={profile.name}
                />
                <div className="min-w-0">
                  <h2 className="text-sm font-bold text-[#121b2e] dark:text-white truncate">{profile.name}</h2>
                  <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] truncate">{profile.role}</p>
                  <p className="text-[11px] text-[#555e68] dark:text-[#a0b3cd] truncate select-all">{profile.email}</p>
                </div>
              </div>
              <button
                onClick={() => setEditProfileOpen(true)}
                aria-label="Editar perfil"
                className="p-2 rounded-xl text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#246bfd] hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              >
                <Edit3 className="w-4 h-4" />
              </button>
            </div>

            <div className="pt-3 border-t border-[#E7ECF3] dark:border-white/10 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#246bfd] dark:text-[#508aff] flex items-center gap-1 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  Plano {profile.plan} · {profile.planExpiresDays}d
                </span>
                <button
                  onClick={() => setManagePlanOpen(true)}
                  className="text-xs font-bold text-[#246bfd] hover:underline cursor-pointer"
                >
                  Gerir plano
                </button>
              </div>
              <div className="w-full h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, (profile.planExpiresDays / 30) * 100)}%` }}
                  className="h-full bg-[#246bfd] rounded-full"
                />
              </div>
            </div>

            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-500/10 dark:hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-200/70 dark:border-rose-500/20 text-xs font-bold transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Terminar Sessão</span>
            </button>
          </div>

          {/* Operational Mini Metrics */}
          <div className="grid grid-cols-3 gap-2 tabular-nums">
            <button
              onClick={() => {
                setDesktopView('inventory');
                setMobileScreen('stock');
              }}
              className="bg-white dark:bg-[#101b2f] rounded-xl p-3 border border-[#E7ECF3] dark:border-white/10 text-left hover:border-[#246bfd] transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase text-[#555e68] dark:text-[#8ea3bf] block">Itens</span>
              <span className="text-base font-extrabold text-[#121b2e] dark:text-white">
                <AnimatedNumber value={totalItemsCount} duration={500} />
              </span>
            </button>

            <button
              onClick={() => {
                setDesktopView('reports');
                setMobileScreen('reports');
              }}
              className="bg-white dark:bg-[#101b2f] rounded-xl p-3 border border-[#E7ECF3] dark:border-white/10 text-left hover:border-[#246bfd] transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase text-[#555e68] dark:text-[#8ea3bf] block">Stock MT</span>
              <span className="text-base font-extrabold text-[#246bfd] dark:text-[#508aff]">
                {formattedValueK}k
              </span>
            </button>

            <button
              onClick={() => {
                setDesktopView('inventory');
                setMobileScreen('stock');
              }}
              className="bg-white dark:bg-[#101b2f] rounded-xl p-3 border border-[#E7ECF3] dark:border-white/10 text-left hover:border-rose-400 transition-colors cursor-pointer"
            >
              <span className="text-[10px] font-bold uppercase text-[#555e68] dark:text-[#8ea3bf] block">Críticos</span>
              <span className="text-base font-extrabold text-rose-600 dark:text-rose-400">
                <AnimatedNumber value={criticalCount} duration={500} />
              </span>
            </button>
          </div>

          {/* Section Navigation (grid on tablet, vertical stack on desktop) */}
          <nav className="bg-white dark:bg-[#101b2f] rounded-2xl p-2 border border-[#E7ECF3] dark:border-white/10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-left transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#246bfd] text-white'
                      : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-slate-50 dark:hover:bg-white/5 hover:text-[#121b2e] dark:hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.title}</span>
                  </div>
                  {isActive && <ChevronRight className="w-3.5 h-3.5 shrink-0 hidden lg:block" />}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* RIGHT PANE: Active Section Content */}
        <section className="flex-1 min-w-0 w-full space-y-6">
          {activeTab === 'overview' && (
            <>
              {/* System Preferences Switches */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 dark:text-[#508aff] flex items-center justify-center shrink-0">
                      <BellRing className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#121b2e] dark:text-white truncate">
                        Notificações de Stock Crítico
                      </h3>
                      <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                        Alertas sonoros e notificações prioritárias
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={handleToggleStockAlerts}
                    aria-label="Alternar alertas de stock crítico"
                    className={`w-12 h-6.5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                      stockAlertsEnabled ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 transition-all ${
                        stockAlertsEnabled ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                </div>

                <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-5 border border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300 flex items-center justify-center shrink-0">
                      {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-sm font-bold text-[#121b2e] dark:text-white truncate">
                        Modo Escuro
                      </h3>
                      <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] truncate">
                        Tema com alto contraste para cozinha e bar
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={toggleDarkMode}
                    aria-label="Alternar modo escuro"
                    className={`w-12 h-6.5 rounded-full transition-colors relative shrink-0 cursor-pointer ${
                      darkMode ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 transition-all ${
                        darkMode ? 'right-1' : 'left-1'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {/* Modules Directory Grid */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Módulos de Configuração &amp; Operações
                  </h2>
                  <span className="text-xs text-[#555e68] dark:text-[#8ea3bf] tabular-nums">
                    {filteredModules.length} módulos
                  </span>
                </div>

                {filteredModules.length === 0 ? (
                  <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-8 border border-[#E7ECF3] dark:border-white/10 text-center text-xs text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Nenhum módulo encontrado para "{searchQuery}".
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredModules.map((mod) => {
                      const Icon = mod.icon;
                      return (
                        <button
                          key={mod.id}
                          onClick={() => setActiveTab(mod.id)}
                          className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10 hover:border-[#246bfd] transition-colors text-left flex items-start justify-between gap-3 group cursor-pointer"
                        >
                          <div className="flex items-start gap-3 min-w-0">
                            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${mod.iconBg}`}>
                              <Icon className="w-5 h-5" />
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#555e68] dark:text-[#8ea3bf] block">
                                {mod.group}
                              </span>
                              <h3 className="text-sm font-bold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors mt-0.5 truncate">
                                {mod.title}
                              </h3>
                              <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-1 line-clamp-2">
                                {mod.subtitle}
                              </p>
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 dark:text-white/20 group-hover:text-[#246bfd] shrink-0 mt-1" />
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'suppliers' && (
            <SuppliersSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'transfers' && (
            <TransfersSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'audits' && (
            <AuditsSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'waste' && (
            <WasteManagementSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'integrations' && (
            <IntegrationsSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'team' && (
            <TeamSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'currency' && (
            <CurrencyUnitsSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
          {activeTab === 'support' && (
            <SupportSubScreen embedded onBack={() => setActiveTab('overview')} showToast={showToast} />
          )}
        </section>
      </div>

      {/* Modals */}
      <EditProfileSheet
        isOpen={editProfileOpen}
        onClose={() => setEditProfileOpen(false)}
        showToast={showToast}
      />

      <ManagePlanSheet
        isOpen={managePlanOpen}
        onClose={() => setManagePlanOpen(false)}
        showToast={showToast}
      />
    </div>
  );
};
