import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { SafeStockLogo } from '../common/SafeStockLogo';
import { 
  Bell, 
  ChevronRight, 
  AlertTriangle, 
  Truck, 
  Trash2, 
  Clock, 
  Check, 
  Shield,
  Sun,
  Moon
} from 'lucide-react';

export const MobileHome: React.FC = () => {
  const {
    products,
    tasks,
    deliveries,
    wasteRecords,
    totalStockValue,
    criticalProductsCount,
    wastePercentageToday,
    pendingDeliveriesCount,
    setMobileScreen,
    setMobileTab,
    setDesktopView,
    firestoreConnected,
    toggleTaskStatus,
    setNotificationsOpen,
    notifications,
    darkMode,
    toggleDarkMode
  } = useApp();

  // Dynamic greeting based on current local hour in Maputo
  const currentHour = new Date().getHours();
  const greeting =
    currentHour < 12 ? 'Bom dia' : currentHour < 18 ? 'Boa tarde' : 'Boa noite';

  // Filter top critical products for dynamic description
  const criticalItems = products.filter((p) => p.status === 'critico');
  const criticalNames = criticalItems.slice(0, 2).map((p) => p.name).join(', ') || 'Frango, Tomate';
  const otherCriticalCount = Math.max(0, criticalProductsCount - 2);

  // Unread notifications count
  const unreadCount = notifications.filter((n) => !n.read).length;

  // Stagger animation container
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: 'easeOut' as const } }
  };

  return (
    <div className="w-full pb-28 text-[#121b2e] dark:text-white transition-colors duration-200">
      {/* Top Header */}
      <header className="px-4 pt-4 pb-2 bg-transparent sticky top-0 z-30 backdrop-blur-md bg-white/80 dark:bg-[#0c1626]/80 border-b border-[#E7ECF3]/60 dark:border-white/5">
        <div className="flex items-center justify-between mb-2.5">
          {/* Brand Logo */}
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl overflow-hidden shrink-0 shadow-sm shadow-[#2563EB]/20 border border-blue-200/70 dark:border-blue-400/20 bg-[#EAF3FF] dark:bg-[#10234F] p-1.5 flex items-center justify-center">
              <SafeStockLogo className="w-full h-full" />
            </div>
            <div>
              <span className="text-[18px] font-extrabold tracking-tight text-[#10234F] dark:text-white leading-none block">
                Safe <span className="text-[#2563EB] dark:text-[#60a5fa]">Stock</span>
              </span>
              <span className="text-[10px] font-semibold text-[#71809A] dark:text-[#8ea3bf] block leading-tight">
                Gestão inteligente de stock
              </span>
            </div>
          </div>

          {/* Header Controls: Dark Mode, Notifications, Avatar */}
          <div className="flex items-center space-x-2">
            {/* Dark Mode Switcher */}
            <button
              onClick={toggleDarkMode}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-700 dark:text-amber-300 cursor-pointer"
              aria-label="Alternar modo escuro"
            >
              {darkMode ? <Sun className="w-4.5 h-4.5" /> : <Moon className="w-4.5 h-4.5" />}
            </button>

            {/* Notification Bell with Ping */}
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setNotificationsOpen(true)}
              aria-label="Notificações"
              className="relative w-9 h-9 rounded-xl bg-[#f1f3ff] dark:bg-white/10 hover:bg-[#e1e8ff] dark:hover:bg-white/20 transition-colors flex items-center justify-center text-[#121b2e] dark:text-white cursor-pointer"
            >
              <motion.div
                animate={unreadCount > 0 ? { rotate: [0, -12, 12, -8, 8, 0] } : {}}
                transition={{ repeat: Infinity, repeatDelay: 5, duration: 0.8 }}
              >
                <Bell className="w-4.5 h-4.5 text-[#121b2e] dark:text-white stroke-[2.2]" />
              </motion.div>

              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500 ring-2 ring-white dark:ring-[#101b2f]"></span>
                </span>
              )}
            </motion.button>

            {/* Chef Profile Avatar */}
            <div
              onClick={() => {
                setMobileTab('mais');
                setMobileScreen('more');
              }}
              className="w-9 h-9 rounded-xl overflow-hidden border border-[#E7ECF3] dark:border-white/10 bg-[#e9edff] cursor-pointer hover:ring-2 hover:ring-[#246bfd] transition-all"
            >
              <img
                className="w-full h-full object-cover"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuBnhp2kf0uL6EF6EBbjRrCyiHigQLo7eQqMy1M06Fz2O0Uv-foICTYz0JYPpseYycWnqz3a40L1Lf43y5cF3taDG2u0-5NAcyjIsSoGW-znq-Ik_SFb0IGebjvgv7VVrODknzb1PyIjJmMCfNJgQzEKoh72RrHyDmQCV--HU05IvQ3PL_r3bTI7sMf5iQgk4oeynSpGhSo53MMEuTcPWOVKD5lWM7_9CWWzE8sbNI-e"
                alt="Chef Rafael"
              />
            </div>
          </div>
        </div>

        {/* Chef Greeting */}
        <div className="pt-1">
          <h1 className="text-[22px] font-extrabold text-[#121b2e] dark:text-white flex items-center gap-1.5">
            {greeting}, Chef
          </h1>
          <p className="text-[12px] text-[#555e68] dark:text-[#8ea3bf] mt-0.5">
            Aqui está o resumo do dia.
          </p>
        </div>
      </header>

      {/* Main Staggered Content */}
      <motion.div
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="px-4 md:px-6 space-y-4 pt-2 max-w-7xl mx-auto w-full"
      >
        {/* TOP OPERATIONAL CARDS (Responsive: 1 col on mobile, 2 on tablet, 4 on PC) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* CARD 1: Stock Total */}
          <motion.section
            variants={itemVariants}
            whileTap={{ scale: 0.98 }}
            className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-[0_4px_16px_rgba(16,36,61,0.04)] relative overflow-hidden group cursor-pointer flex flex-col justify-between"
            onClick={() => {
              setMobileTab('relatorios');
              setMobileScreen('reports');
            }}
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center font-bold">
                    <span className="material-symbols-outlined text-[18px]">account_balance_wallet</span>
                  </div>
                  <span className="text-[13px] font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">
                    Stock total
                  </span>
                </div>

                {/* Calculated Green Badge */}
                <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-[11px] font-extrabold">
                  <span className="material-symbols-outlined text-[13px]">trending_up</span>
                  <span>+12% vs. ontem</span>
                </div>
              </div>

              <div className="flex items-baseline space-x-2 mt-2">
                <AnimatedNumber
                  value={totalStockValue}
                  className="text-[28px] font-extrabold text-[#121b2e] dark:text-white tracking-tight"
                />
                <span className="text-[18px] text-[#4d5f7b] dark:text-[#8ea3bf] font-bold">MT</span>
              </div>
            </div>

            {/* Footer of Card */}
            <div className="mt-3 pt-3 border-t border-[#F0F3F8] dark:border-white/10 flex items-center justify-between text-[12px] text-[#555e68] dark:text-[#8ea3bf]">
              <span>Maputo Central • Cozinha &amp; Bar</span>
              <span className="text-[#246bfd] dark:text-[#508aff] font-bold flex items-center text-[11px] group-hover:translate-x-0.5 transition-transform">
                Detalhes <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
              </span>
            </div>
          </motion.section>

          {/* CARD 2: Produtos Críticos */}
          <motion.div
            variants={itemVariants}
            whileTap={{ scale: 0.97 }}
            onClick={() => {
              setMobileTab('stock');
              setMobileScreen('stock');
            }}
            className="flex items-center justify-between p-3.5 bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 shadow-sm hover:border-[#246bfd]/40 transition-all cursor-pointer group"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#121b2e] dark:text-white">Produtos críticos</p>
                <p className="text-[12px] text-[#555e68] dark:text-[#8ea3bf] truncate">
                  {criticalNames} {otherCriticalCount > 0 ? `e mais ${otherCriticalCount} abaixo do limite` : ''}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
              {/* Continuous Gentle Pulse on Red Badge */}
              <motion.span
                animate={{ scale: [1, 1.07, 1] }}
                transition={{ repeat: Infinity, duration: 2.2, ease: 'easeInOut' }}
                className="px-2.5 py-0.5 rounded-full bg-red-500/15 text-red-600 dark:text-red-400 text-[11px] font-black"
              >
                {criticalProductsCount}
              </motion.span>
              <ChevronRight className="w-4.5 h-4.5 text-[#737687] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </motion.div>

          {/* CARD 3: Receção Pendente */}
          <motion.div
            variants={itemVariants}
            whileTap={{ scale: 0.97 }}
            onClick={() => setMobileScreen('reception')}
            className="flex items-center justify-between p-3.5 bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 shadow-sm hover:border-[#246bfd]/40 transition-all cursor-pointer group"
          >
            <div className="flex items-center space-x-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center flex-shrink-0">
                <Truck className="w-5 h-5 stroke-[2.2]" />
              </div>
              <div className="min-w-0">
                <p className="text-[14px] font-bold text-[#121b2e] dark:text-white">Receção pendente</p>
                <p className="text-[12px] text-[#555e68] dark:text-[#8ea3bf] truncate">
                  Distribuidora Silva &amp; Lacticínios Sul
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 flex-shrink-0 ml-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#246bfd]/15 text-[#246bfd] text-[11px] font-black">
                {pendingDeliveriesCount}
              </span>
              <ChevronRight className="w-4.5 h-4.5 text-[#737687] group-hover:translate-x-0.5 transition-transform" />
            </div>
          </motion.div>

          {/* CARD 4: Desperdício Hoje (Dynamic Progress Bar) */}
          <motion.div
            variants={itemVariants}
            whileTap={{ scale: 0.97 }}
            onClick={() => setMobileScreen('waste')}
            className="p-3.5 bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 shadow-sm hover:border-[#246bfd]/40 transition-all cursor-pointer group"
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                    wastePercentageToday < 3.0
                      ? 'bg-amber-500/10 text-amber-500'
                      : 'bg-red-500/10 text-red-500'
                  }`}
                >
                  <Trash2 className="w-5 h-5 stroke-[2.2]" />
                </div>
                <div>
                  <p className="text-[14px] font-bold text-[#121b2e] dark:text-white">Desperdício hoje</p>
                  <p className="text-[12px] text-[#555e68] dark:text-[#8ea3bf]">Meta operacional tolerada &lt; 3.0%</p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                    wastePercentageToday <= 2.5
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : wastePercentageToday < 3.0
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                      : 'bg-red-500/15 text-red-600 dark:text-red-400'
                  }`}
                >
                  {wastePercentageToday}%
                </span>
                <ChevronRight className="w-4.5 h-4.5 text-[#737687] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>

            {/* Dynamic Progress Bar */}
            <div className="w-full bg-slate-100 dark:bg-white/10 h-2 rounded-full overflow-hidden mt-1">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${Math.min(100, (wastePercentageToday / 3.0) * 100)}%` }}
                transition={{ duration: 0.8, ease: 'easeOut' }}
                className={`h-full rounded-full ${
                  wastePercentageToday <= 2.5
                    ? 'bg-emerald-500'
                    : wastePercentageToday < 3.0
                    ? 'bg-amber-500'
                    : 'bg-red-500'
                }`}
              />
            </div>
          </motion.div>
        </div>

        {/* LOWER SECTION (Responsive: stacked on mobile, 2 columns on PC/desktop) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* SECTION 5: Prioridades de hoje */}
          <motion.section variants={itemVariants}>
            <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-[17px] font-extrabold text-[#121b2e] dark:text-white">
              Prioridades de hoje
            </h2>
            <button
              onClick={() => {
                setMobileTab('tarefas');
                setMobileScreen('tasks');
              }}
              className="text-[#246bfd] dark:text-[#508aff] text-[12px] font-bold flex items-center hover:underline cursor-pointer"
            >
              Ver todas →
            </button>
          </div>

          {/* Interactive Tasks with Checkmark Animation & Stroke */}
          <div className="space-y-2.5">
            {tasks.slice(0, 3).map((task) => {
              const isDone = task.status === 'concluida';
              return (
                <motion.div
                  key={task.id}
                  layout
                  transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => {
                    const titleLower = task.title.toLowerCase();
                    if (titleLower.includes('contar') || titleLower.includes('contagem')) {
                      setMobileScreen('count_stock');
                    } else if (titleLower.includes('receber') || titleLower.includes('encomenda')) {
                      setMobileScreen('reception');
                    } else {
                      setMobileScreen('tasks');
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between shadow-sm cursor-pointer ${
                    isDone
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800/40 opacity-75'
                      : 'bg-white dark:bg-[#121f35] border-[#E7ECF3] dark:border-white/10 hover:border-[#246bfd]/40'
                  }`}
                >
                  <div className="flex items-center space-x-3 min-w-0 flex-1">
                    {/* Animated Checkbox Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleTaskStatus(task.id);
                      }}
                      className={`w-7 h-7 rounded-xl flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
                        isDone
                          ? 'bg-emerald-500 text-white shadow-sm shadow-emerald-500/40'
                          : 'border-2 border-slate-300 dark:border-white/20 hover:border-[#246bfd]'
                      }`}
                      aria-label={isDone ? 'Desmarcar tarefa' : 'Concluir tarefa'}
                    >
                      <AnimatePresence>
                        {isDone && (
                          <motion.div
                            initial={{ scale: 0, rotate: -45 }}
                            animate={{ scale: 1, rotate: 0 }}
                            exit={{ scale: 0 }}
                            transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          >
                            <Check className="w-4 h-4 stroke-[3]" />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </button>

                    <div className="min-w-0">
                      <p
                        className={`text-[14px] font-bold truncate transition-all ${
                          isDone
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-[#121b2e] dark:text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                      <div className="flex items-center space-x-1.5 text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                        <Clock className="w-3.5 h-3.5" />
                        <span>{task.timeSlot}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex-shrink-0 ml-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        task.urgency === 'Alta'
                          ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                          : 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
                      }`}
                    >
                      {task.urgency}
                    </span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </motion.section>

        {/* SECTION 6: Administração & Controlo Total Dark Card */}
        <motion.section
          variants={itemVariants}
          className="mt-4 p-4 rounded-2xl bg-[#091527] border border-[#1b3459] text-white flex items-center justify-between shadow-xl relative overflow-hidden"
        >
          <div className="flex items-center space-x-3.5 min-w-0 relative z-10">
            <div className="w-10 h-10 rounded-xl bg-[#246bfd] text-white flex items-center justify-center shadow-lg shadow-[#246bfd]/40 flex-shrink-0">
              <Shield className="w-5 h-5 stroke-[2.2]" />
            </div>

            <div className="min-w-0">
              <p className="text-[13px] font-black text-white">Administração Total</p>
              <p className="text-[11px] text-[#8EA3BF] truncate">
                {products.length} produtos · {firestoreConnected ? 'Base de dados online' : 'A verificar ligação'}
              </p>
            </div>
          </div>

          <motion.button
            whileTap={{ scale: 0.95 }}
            onClick={() => {
              setMobileScreen('admin');
              setDesktopView('admin');
            }}
            className="px-3.5 py-1.5 bg-[#246bfd] hover:bg-[#1a5adb] active:scale-95 text-white rounded-xl text-[11px] font-bold shadow-md shadow-[#246bfd]/30 transition-all flex-shrink-0 relative z-10 cursor-pointer"
          >
            Gerir Tudo
          </motion.button>
        </motion.section>
        </div>
      </motion.div>
    </div>
  );
};
