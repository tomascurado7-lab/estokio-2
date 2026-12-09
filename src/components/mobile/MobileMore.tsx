import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { useSuppliers } from '../../hooks/useSuppliers';
import { useTransfers } from '../../hooks/useTransfers';
import { useAudits } from '../../hooks/useAudits';
import { useTeam } from '../../hooks/useTeam';
import { useSettings } from '../../hooks/useSettings';
import { AnimatedNumber } from '../common/AnimatedNumber';

// Sub-screens
import { SuppliersSubScreen } from './more/SuppliersSubScreen';
import { TransfersSubScreen } from './more/TransfersSubScreen';
import { AuditsSubScreen } from './more/AuditsSubScreen';
import { WasteManagementSubScreen } from './more/WasteManagementSubScreen';
import { IntegrationsSubScreen } from './more/IntegrationsSubScreen';
import { TeamSubScreen } from './more/TeamSubScreen';
import { CurrencyUnitsSubScreen } from './more/CurrencyUnitsSubScreen';
import { SupportSubScreen } from './more/SupportSubScreen';

// Modals
import { EditProfileSheet } from './more/EditProfileSheet';
import { ManagePlanSheet } from './more/ManagePlanSheet';

import { 
  UtensilsCrossed, 
  Bell, 
  Search, 
  Edit3, 
  CheckCircle, 
  Star, 
  ChevronRight, 
  X,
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
  LogOut
} from 'lucide-react';

type SubScreenType = 
  | 'suppliers' 
  | 'transfers' 
  | 'audits' 
  | 'waste' 
  | 'integrations' 
  | 'team' 
  | 'currency' 
  | 'support' 
  | null;

export const MobileMore: React.FC = () => {
  const { 
    products, 
    stockAlertsEnabled, 
    setStockAlertsEnabled, 
    setMobileScreen, 
    setDesktopView,
    darkMode, 
    toggleDarkMode,
    setNotificationsOpen,
    notifications,
    showToast,
    criticalProductsCount,
    totalStockValue,
    logout
  } = useApp();

  const { suppliers } = useSuppliers();
  const { team } = useTeam();
  const { profile, settings } = useSettings();

  // Navigation Stack State
  const [activeSubScreen, setActiveSubScreen] = useState<SubScreenType>(null);

  // Sheets & Dialogs
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [managePlanOpen, setManagePlanOpen] = useState(false);

  // Real-time Search state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Bell tilt state when notifications switch is toggled
  const [bellTilted, setBellTilted] = useState(false);

  // Unread notifications count
  const unreadCount = notifications.filter(n => !n.read).length;

  // Real metrics calculations
  const totalItemsCount = products.length;
  const criticalCount = products.filter(p => p.status === 'critico' || p.currentStock <= p.minStock).length;
  const formattedValueK = (totalStockValue / 1000).toFixed(1);

  // Handle Notifications Toggle
  const handleToggleStockAlerts = () => {
    const nextState = !stockAlertsEnabled;
    setStockAlertsEnabled(nextState);
    setBellTilted(true);
    setTimeout(() => setBellTilted(false), 800);

    if (nextState) {
      showToast('Notificações de stock crítico ativadas com sucesso.', 'success');
    } else {
      showToast('Notificações de stock crítico desativadas.', 'info');
    }
  };

  // Modules catalog definition for real-time search filtering
  const allModules = useMemo(() => [
    {
      id: 'suppliers',
      section: 'operacoes',
      title: 'Fornecedores & Catálogo',
      subtitle: `${suppliers.length} fornecedores ativos, 142 itens`,
      icon: Store,
      iconColor: 'bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 dark:text-[#508aff]',
      action: () => setActiveSubScreen('suppliers')
    },
    {
      id: 'transfers',
      section: 'operacoes',
      title: 'Transferências Internas',
      subtitle: 'Entre Cozinha, Bar e Armazém',
      icon: ArrowRightLeft,
      iconColor: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400',
      action: () => setActiveSubScreen('transfers')
    },
    {
      id: 'audits',
      section: 'operacoes',
      title: 'Histórico de Auditorias & Contagens',
      subtitle: 'Última contagem hoje às 11:30',
      icon: History,
      iconColor: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-950/40 dark:text-cyan-400',
      action: () => setActiveSubScreen('audits')
    },
    {
      id: 'waste',
      section: 'operacoes',
      title: 'Gestão de Quebras & Desperdício',
      subtitle: 'Metas de tolerância e motivos',
      icon: Trash2,
      iconColor: 'bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400',
      action: () => setActiveSubScreen('waste')
    },
    {
      id: 'admin',
      section: 'sistema',
      title: 'Administração Total',
      subtitle: 'Controlo completo de bases de dados, produtos, equipa e sistema',
      icon: Shield,
      iconColor: 'bg-[#091527] text-white dark:bg-[#246bfd] dark:text-white',
      action: () => {
        setMobileScreen('admin');
        setDesktopView('admin');
      }
    },
    {
      id: 'integrations',
      section: 'sistema',
      title: 'Integrações & POS',
      subtitle: 'Ligado ao POS Central (Sincronizado há 5m)',
      icon: Radio,
      iconColor: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400',
      action: () => setActiveSubScreen('integrations')
    },
    {
      id: 'team',
      section: 'conta',
      title: 'Utilizadores & Permissões da Equipa',
      subtitle: `${team.length} membros (Cozinheiros, Baristas, Gerentes)`,
      icon: Users,
      iconColor: 'bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-400',
      action: () => setActiveSubScreen('team')
    },
    {
      id: 'currency',
      section: 'conta',
      title: 'Moeda & Unidades',
      subtitle: 'Meticais (MT) • Sistema Métrico (kg, l, un)',
      icon: Coins,
      iconColor: 'bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400',
      action: () => setActiveSubScreen('currency')
    },
    {
      id: 'support',
      section: 'conta',
      title: 'Ajuda & Suporte Técnico',
      subtitle: 'Linha direta WhatsApp e documentação',
      icon: HelpCircle,
      iconColor: 'bg-teal-50 text-teal-600 dark:bg-teal-950/40 dark:text-teal-400',
      action: () => setActiveSubScreen('support')
    }
  ], [suppliers.length, team.length]);

  // Filter modules based on search query
  const filteredModules = useMemo(() => {
    if (!searchQuery.trim()) return allModules;
    const q = searchQuery.toLowerCase();
    return allModules.filter(m => 
      m.title.toLowerCase().includes(q) || 
      m.subtitle.toLowerCase().includes(q)
    );
  }, [allModules, searchQuery]);

  const operacoesModules = filteredModules.filter(m => m.section === 'operacoes');
  const sistemaModules = filteredModules.filter(m => m.section === 'sistema');
  const contaModules = filteredModules.filter(m => m.section === 'conta');

  // If a sub-screen is active in the stack, render it with lateral slide
  if (activeSubScreen === 'suppliers') {
    return <SuppliersSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'transfers') {
    return <TransfersSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'audits') {
    return <AuditsSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'waste') {
    return <WasteManagementSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'integrations') {
    return <IntegrationsSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'team') {
    return <TeamSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'currency') {
    return <CurrencyUnitsSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }
  if (activeSubScreen === 'support') {
    return <SupportSubScreen onBack={() => setActiveSubScreen(null)} showToast={showToast} />;
  }

  // Animation variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
        delayChildren: 0.04
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { 
      opacity: 1, 
      y: 0, 
      transition: { 
        duration: 0.35, 
        ease: 'easeOut' as const 
      } 
    }
  };

  return (
    <div className="w-full pb-28 text-[#121b2e] dark:text-white bg-[#F0F3F8] dark:bg-[#070d18] min-h-screen">
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3 shadow-sm flex items-center justify-between border-b border-[#E7ECF3] dark:border-white/10 select-none">
        <div className="flex items-center gap-2.5">
          {/* Logo with fork & knife in blue square */}
          <div className="w-9 h-9 rounded-xl bg-[#246bfd] flex items-center justify-center text-white shadow-sm shadow-[#246bfd]/30">
            <UtensilsCrossed className="w-5 h-5 stroke-[2.2]" />
          </div>
          <div>
            <h1 className="text-[20px] font-bold tracking-tight leading-tight">Mais</h1>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="w-2 h-2 rounded-full bg-[#246bfd] inline-block animate-pulse" />
              <span className="text-[11px] font-medium text-[#4d5f7b] dark:text-[#8ea3bf]">
                Restaurante Central • Maputo
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Notifications Bell */}
          <motion.button
            animate={{ rotate: bellTilted ? [0, -14, 14, -8, 8, 0] : 0 }}
            transition={{ duration: 0.6 }}
            onClick={() => setNotificationsOpen(true)}
            aria-label="Abrir notificações"
            className="w-9 h-9 rounded-xl flex items-center justify-center text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-[#f1f3ff] dark:hover:bg-white/5 transition-colors relative cursor-pointer"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#101b2f] animate-pulse" />
            )}
          </motion.button>

          {/* Search Button */}
          <button
            onClick={() => setSearchOpen(!searchOpen)}
            aria-label="Pesquisar módulos"
            className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
              searchOpen 
                ? 'bg-[#246bfd] text-white' 
                : 'text-[#4d5f7b] dark:text-[#8ea3bf] hover:bg-[#f1f3ff] dark:hover:bg-white/5'
            }`}
          >
            <Search className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Content with Cascade Animation */}
      <motion.main
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="px-4 pt-3.5 space-y-4 max-w-lg mx-auto"
      >
        {/* Real-time Search Input Bar */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="relative">
                <Search className="w-4 h-4 text-[#8ea3bf] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  autoFocus
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Pesquisar administração, fornecedores, auditorias, POS..."
                  className="w-full pl-9 pr-9 py-2.5 bg-white dark:bg-[#121f35] rounded-xl text-xs border border-[#E7ECF3] dark:border-white/10 focus:outline-none focus:border-[#246bfd] transition-all placeholder:text-[#8ea3bf]"
                />
                {searchQuery && (
                  <button
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Executive Profile Bento Card */}
        <motion.section
          variants={itemVariants}
          className="bg-white dark:bg-[#121f35] rounded-2xl p-4 shadow-sm border border-[#E7ECF3] dark:border-white/10 relative overflow-hidden"
        >
          {/* Subtle glowing radial gradient in corner */}
          <div className="absolute -right-10 -top-10 w-36 h-36 bg-[#246bfd]/10 dark:bg-[#246bfd]/15 rounded-full blur-2xl pointer-events-none" />

          <div className="flex items-start justify-between gap-3 relative z-10">
            <div className="flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  className="w-14 h-14 rounded-2xl object-cover ring-2 ring-[#246bfd]/30 shadow-sm"
                  src={profile.avatarUrl}
                  alt={profile.name}
                />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-[#246bfd] text-white rounded-full flex items-center justify-center text-[10px] ring-2 ring-white dark:ring-[#121f35]">
                  <CheckCircle className="w-3.5 h-3.5 fill-white stroke-[#246bfd]" />
                </span>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="text-[17px] font-bold truncate">{profile.name}</h2>
                </div>
                <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf] font-medium mt-0.5 truncate">
                  {profile.role}
                </p>
                <p className="text-[12px] text-[#555e68] dark:text-[#a0b3cd] mt-0.5 truncate select-all">
                  {profile.email}
                </p>
              </div>
            </div>

            <button
              onClick={() => setEditProfileOpen(true)}
              aria-label="Editar perfil"
              className="text-[#4d5f7b] dark:text-[#8ea3bf] hover:text-[#246bfd] p-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
            >
              <Edit3 className="w-5 h-5" />
            </button>
          </div>

          {/* Plan Status Strip with Animated Progress Bar */}
          <div className="mt-4 pt-3 border-t border-slate-100 dark:border-white/5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#246bfd]/10 text-[#246bfd] dark:text-[#508aff] text-[10px] font-bold tracking-wide">
                  <Star className="w-3 h-3 fill-[#246bfd] dark:fill-[#508aff]" />
                  Plano {profile.plan} (Ativo – {profile.planExpiresDays} dias restantes)
                </span>
              </div>
              <button
                onClick={() => setManagePlanOpen(true)}
                className="text-[11px] font-bold text-[#246bfd] dark:text-[#508aff] hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <span>Gerir plano</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Progress bar of days remaining */}
            <div className="w-full h-1.5 bg-slate-100 dark:bg-white/10 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(profile.planExpiresDays / 30) * 100}%` }}
                transition={{ duration: 0.9, ease: 'easeOut' }}
                className="h-full bg-gradient-to-r from-[#246bfd] to-[#508aff] rounded-full"
              />
            </div>
          </div>
        </motion.section>

        {/* Operational Live Metrics 3 Mini-Cards */}
        <motion.div variants={itemVariants} className="grid grid-cols-3 gap-2 tabular-nums">
          {/* 1. STOCK ATIVO */}
          <button
            onClick={() => setMobileScreen('stock')}
            className="bg-white dark:bg-[#121f35] rounded-2xl p-3 border border-[#E7ECF3] dark:border-white/10 flex flex-col text-left hover:border-[#246bfd] transition-all active:scale-96 cursor-pointer shadow-xs group"
          >
            <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase tracking-wider font-semibold group-hover:text-[#246bfd] truncate">
              Stock Ativo
            </span>
            <span className="text-base sm:text-[19px] font-extrabold mt-1 text-[#121b2e] dark:text-white flex items-baseline gap-1">
              <AnimatedNumber value={totalItemsCount} duration={600} />
              <span className="text-[10px] sm:text-[11px] font-normal text-[#4d5f7b] dark:text-[#8ea3bf]">itens</span>
            </span>
          </button>

          {/* 2. VALOR EM MT */}
          <button
            onClick={() => setMobileScreen('reports')}
            className="bg-white dark:bg-[#121f35] rounded-2xl p-3 border border-[#E7ECF3] dark:border-white/10 flex flex-col text-left hover:border-[#246bfd] transition-all active:scale-96 cursor-pointer shadow-xs group"
          >
            <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase tracking-wider font-semibold group-hover:text-[#246bfd] truncate">
              Valor em MT
            </span>
            <span className="text-base sm:text-[19px] font-extrabold mt-1 text-[#246bfd] dark:text-[#508aff] flex items-baseline">
              <AnimatedNumber value={parseFloat(formattedValueK)} decimals={1} duration={700} />
              <span className="text-[10px] sm:text-[11px] font-normal ml-0.5 text-[#4d5f7b] dark:text-[#8ea3bf]">k MT</span>
            </span>
          </button>

          {/* 3. ALERTAS */}
          <button
            onClick={() => setMobileScreen('stock')}
            className="bg-white dark:bg-[#121f35] rounded-2xl p-3 border border-[#E7ECF3] dark:border-white/10 flex flex-col text-left hover:border-rose-400 transition-all active:scale-96 cursor-pointer shadow-xs group"
          >
            <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] uppercase tracking-wider font-semibold group-hover:text-rose-600 truncate">
              Alertas
            </span>
            <span className="text-base sm:text-[19px] font-extrabold mt-1 text-rose-600 dark:text-rose-400 flex items-center gap-1.5">
              <AnimatedNumber value={criticalCount} duration={600} />
              <span className="w-2 h-2 rounded-full bg-rose-500 inline-block" />
            </span>
          </button>
        </motion.div>

        {/* SECTION 1: OPERAÇÕES & GESTÃO */}
        {operacoesModules.length > 0 && (
          <motion.section variants={itemVariants} className="space-y-1.5">
            <div className="px-1 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                OPERAÇÕES &amp; GESTÃO
              </h3>
              <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] font-medium">
                {operacoesModules.length} módulos
              </span>
            </div>

            <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden divide-y divide-slate-100 dark:divide-white/5 shadow-xs">
              {operacoesModules.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    whileTap={{ scale: 0.98 }}
                    onClick={item.action}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 group-active:rotate-3 ${item.iconColor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] dark:group-hover:text-[#508aff] transition-colors">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 dark:text-white/20 group-hover:text-[#246bfd] group-hover:translate-x-0.5 transition-all" />
                  </motion.div>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* SECTION 2: SISTEMA & ADMINISTRAÇÃO */}
        {sistemaModules.length > 0 && (
          <motion.section variants={itemVariants} className="space-y-1.5">
            <div className="px-1 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                SISTEMA &amp; ADMINISTRAÇÃO
              </h3>
            </div>

            <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden divide-y divide-slate-100 dark:divide-white/5 shadow-xs">
              {/* Administração Total */}
              {sistemaModules.find(m => m.id === 'admin') && (
                <motion.div
                  layout
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    setMobileScreen('admin');
                    setDesktopView('admin');
                  }}
                  className="w-full flex items-center justify-between p-3.5 hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[#091527] dark:bg-[#246bfd] flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform">
                      <Shield className="w-5 h-5" />
                    </div>
                    <div className="text-left pr-2">
                      <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors">
                        Administração Total
                      </h4>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                        Controlo completo de bases de dados, produtos, equipa e sistema
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-white/20 group-hover:text-[#246bfd] group-hover:translate-x-0.5 transition-all" />
                </motion.div>
              )}

              {/* Integrações & POS */}
              {sistemaModules.find(m => m.id === 'integrations') && (
                <motion.div
                  layout
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setActiveSubScreen('integrations')}
                  className="w-full flex items-center justify-between p-3.5 hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 flex items-center justify-center group-hover:scale-105 transition-transform">
                      <Radio className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors">
                        Integrações &amp; POS
                      </h4>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                        {settings.posConnected ? 'Ligado ao POS Central (Sincronizado há 5m)' : 'Desconectado'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-300 dark:text-white/20 group-hover:text-[#246bfd] group-hover:translate-x-0.5 transition-all" />
                </motion.div>
              )}

              {/* Functional Switch: Notificações de Stock Crítico */}
              <div className="w-full flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 dark:text-[#508aff] flex items-center justify-center">
                    <BellRing className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white">
                      Notificações de Stock Crítico
                    </h4>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                      Alertas sonoros e push prioritário no telemóvel
                    </p>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={handleToggleStockAlerts}
                  aria-label="Alternar alertas de stock crítico"
                  className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                    stockAlertsEnabled ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                  }`}
                >
                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 ${
                      stockAlertsEnabled ? 'right-1' : 'left-1'
                    }`}
                  />
                </motion.button>
              </div>

              {/* Functional Switch: Modo Escuro */}
              <div className="w-full flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 dark:text-purple-300 flex items-center justify-center">
                    {darkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                  </div>
                  <div className="text-left">
                    <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white">
                      Modo Escuro
                    </h4>
                    <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                      Tema noturno com alto contraste para bares e cozinhas
                    </p>
                  </div>
                </div>

                <motion.button
                  whileTap={{ scale: 0.9 }}
                  onClick={toggleDarkMode}
                  aria-label="Alternar modo escuro"
                  className={`w-12 h-6.5 rounded-full transition-colors relative cursor-pointer ${
                    darkMode ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                  }`}
                >
                  <motion.div
                    layout
                    transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                    className={`w-5 h-5 rounded-full bg-white shadow-md absolute top-0.5 ${
                      darkMode ? 'right-1' : 'left-1'
                    }`}
                  />
                </motion.button>
              </div>
            </div>
          </motion.section>
        )}

        {/* SECTION 3: CONTA & SUPORTE */}
        {contaModules.length > 0 && (
          <motion.section variants={itemVariants} className="space-y-1.5">
            <div className="px-1 flex items-center justify-between">
              <h3 className="text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
                CONTA &amp; SUPORTE
              </h3>
            </div>

            <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 overflow-hidden divide-y divide-slate-100 dark:divide-white/5 shadow-xs">
              {contaModules.map((item) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    whileTap={{ scale: 0.98 }}
                    onClick={item.action}
                    className="w-full flex items-center justify-between p-3.5 hover:bg-blue-50/50 dark:hover:bg-white/5 transition-colors group cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105 ${item.iconColor}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="text-left">
                        <h4 className="text-[14px] font-semibold text-[#121b2e] dark:text-white group-hover:text-[#246bfd] transition-colors">
                          {item.title}
                        </h4>
                        <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-slate-300 dark:text-white/20 group-hover:text-[#246bfd] group-hover:translate-x-0.5 transition-all" />
                  </motion.div>
                );
              })}
            </div>
          </motion.section>
        )}

        {/* SECTION 4: SESSÃO */}
        <motion.section variants={itemVariants} className="space-y-1.5">
          <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-rose-200/70 dark:border-rose-500/20 overflow-hidden shadow-xs">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={logout}
              className="w-full flex items-center justify-between p-3.5 hover:bg-rose-50/70 dark:hover:bg-rose-500/10 transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 dark:bg-rose-950/40 dark:text-rose-400 flex items-center justify-center transition-transform group-hover:scale-105">
                  <LogOut className="w-5 h-5" />
                </div>
                <div className="text-left">
                  <h4 className="text-[14px] font-bold text-rose-600 dark:text-rose-400">
                    Terminar Sessão
                  </h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Sair da conta Safe Stock neste dispositivo
                  </p>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-rose-300 dark:text-rose-400/50 group-hover:text-rose-500 group-hover:translate-x-0.5 transition-all" />
            </motion.button>
          </div>
        </motion.section>

        {/* Footer */}
        <motion.footer
          variants={itemVariants}
          className="pt-2 pb-6 flex flex-col items-center justify-center text-center space-y-1.5 select-none"
        >
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-200/60 dark:bg-white/10 border border-slate-300/40 dark:border-white/5 text-[#4d5f7b] dark:text-[#8ea3bf] text-[10px] font-bold">
            <span className="w-2 h-2 rounded-full bg-[#246bfd]" />
            <span>Safe Stock v2.4.0 • Build 842</span>
          </div>
          <p className="text-[11px] text-[#555e68]/80 dark:text-[#8ea3bf]/70">
            Desenvolvido para operações de restauração em Moçambique
          </p>
        </motion.footer>
      </motion.main>

      {/* Sheets & Dialogs */}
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
