import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext';
import { X, Bell, AlertTriangle, Clock, Truck, Check, Trash2 } from 'lucide-react';

export const NotificationDrawer: React.FC = () => {
  const {
    notificationsOpen,
    setNotificationsOpen,
    notifications,
    markAllNotificationsAsRead,
    clearNotifications,
    setMobileScreen,
    setMobileTab,
    setSelectedProduct,
    products
  } = useApp();

  if (!notificationsOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => setNotificationsOpen(false)}
        className="absolute inset-0 bg-[#07111e]/60 backdrop-blur-sm"
      />

      {/* Drawer */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 25, stiffness: 280 }}
          className="w-screen max-w-sm bg-white dark:bg-[#101b2f] text-[#121b2e] dark:text-white shadow-2xl flex flex-col justify-between"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#E7ECF3] dark:border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#246bfd]/10 text-[#246bfd] flex items-center justify-center">
                <Bell className="w-4.5 h-4.5 stroke-[2.2]" />
              </div>
              <div>
                <h2 className="text-base font-bold text-[#121b2e] dark:text-white">Notificações</h2>
                <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf]">
                  {notifications.filter(n => !n.read).length} alertas pendentes
                </p>
              </div>
            </div>

            <button
              onClick={() => setNotificationsOpen(false)}
              className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 transition-colors flex items-center justify-center text-slate-500 dark:text-slate-300"
              aria-label="Fechar painel"
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>

          {/* Notifications List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {notifications.length === 0 ? (
              <div className="py-16 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 mx-auto flex items-center justify-center">
                  <Check className="w-6 h-6 stroke-[2.5]" />
                </div>
                <p className="text-sm font-semibold text-[#121b2e] dark:text-white">Tudo em ordem!</p>
                <p className="text-xs text-[#555e68] dark:text-[#8ea3bf] max-w-[200px] mx-auto">
                  Não existem alertas críticos ou pendentes neste momento.
                </p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  className={`p-3.5 rounded-2xl border transition-all ${
                    item.read
                      ? 'bg-slate-50 dark:bg-white/5 border-slate-200 dark:border-white/5 opacity-75'
                      : 'bg-white dark:bg-[#17253d] border-[#246bfd]/30 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 ${
                        item.type === 'critico'
                          ? 'bg-red-500/15 text-red-500'
                          : item.type === 'validade'
                          ? 'bg-amber-500/15 text-amber-500'
                          : item.type === 'rececao'
                          ? 'bg-[#246bfd]/15 text-[#246bfd]'
                          : 'bg-slate-500/15 text-slate-500'
                      }`}
                    >
                      {item.type === 'critico' && <AlertTriangle className="w-4.5 h-4.5" />}
                      {item.type === 'validade' && <Clock className="w-4.5 h-4.5" />}
                      {item.type === 'rececao' && <Truck className="w-4.5 h-4.5" />}
                      {item.type === 'info' && <Bell className="w-4.5 h-4.5" />}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h4 className="text-xs font-bold text-[#121b2e] dark:text-white truncate">
                          {item.title}
                        </h4>
                        <span className="text-[10px] text-[#737687]">{item.time}</span>
                      </div>
                      <p className="text-[11px] text-[#555e68] dark:text-[#8ea3bf] mt-0.5 leading-relaxed">
                        {item.message}
                      </p>

                      {/* Action trigger */}
                      {item.actionUrl === 'stock' && (
                        <button
                          onClick={() => {
                            setNotificationsOpen(false);
                            setMobileTab('stock');
                            setMobileScreen('stock');
                          }}
                          className="mt-2 text-[11px] text-[#246bfd] font-bold hover:underline inline-flex items-center gap-1"
                        >
                          Ver no Stock →
                        </button>
                      )}
                      {item.actionUrl === 'reception' && (
                        <button
                          onClick={() => {
                            setNotificationsOpen(false);
                            setMobileScreen('reception');
                          }}
                          className="mt-2 text-[11px] text-[#246bfd] font-bold hover:underline inline-flex items-center gap-1"
                        >
                          Conferir Receção →
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Actions */}
          {notifications.length > 0 && (
            <div className="p-4 border-t border-[#E7ECF3] dark:border-white/10 flex items-center justify-between gap-2 bg-slate-50 dark:bg-white/5">
              <button
                onClick={markAllNotificationsAsRead}
                className="flex-1 py-2 rounded-xl text-xs font-semibold text-[#246bfd] hover:bg-[#246bfd]/10 transition-colors flex items-center justify-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                Marcar lidas
              </button>

              <button
                onClick={clearNotifications}
                className="py-2 px-3 rounded-xl text-xs font-semibold text-red-500 hover:bg-red-500/10 transition-colors flex items-center justify-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Limpar
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
