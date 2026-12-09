import React from 'react';
import { motion } from 'motion/react';
import { useSettings } from '../../../hooks/useSettings';
import { 
  ArrowLeft, 
  RotateCw, 
  Check, 
  CheckCircle2, 
  Radio, 
  Smartphone, 
  Mail, 
  ShieldCheck 
} from 'lucide-react';

interface IntegrationsSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const IntegrationsSubScreen: React.FC<IntegrationsSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { settings, toggleIntegration, syncNow, isSyncing, justSynced } = useSettings();

  const handleSync = async () => {
    await syncNow();
    showToast('Terminal sincronizado com o POS Central!', 'success');
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.2 }}
      className={embedded ? 'w-full text-[#121b2e] dark:text-white space-y-4' : 'min-h-screen bg-[#F0F3F8] dark:bg-[#070d18] pb-28 text-[#121b2e] dark:text-white'}
    >
      {/* Top Header */}
      {embedded ? (
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10">
          <h2 className="text-base sm:text-lg font-bold leading-tight">Integrações &amp; POS</h2>
          <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
            Sincronização em tempo real de vendas, receitas e fecho de caixa
          </p>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center gap-3">
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="text-base font-bold leading-tight">Integrações &amp; POS</h1>
            <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
              Sincronização em tempo real de pedidos e fecho
            </p>
          </div>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* Status Card */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 flex items-center justify-center font-bold">
                <Radio className="w-6 h-6 animate-pulse" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold">POS Central de Caixa</h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-ping" />
                </div>
                <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                  {justSynced ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Sincronizado agora
                    </span>
                  ) : (
                    settings.posLastSync
                  )}
                </p>
              </div>
            </div>

            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300 text-[10px] font-bold">
              Ativo
            </span>
          </div>

          <button
            onClick={handleSync}
            disabled={isSyncing}
            className={`w-full py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm cursor-pointer ${
              justSynced
                ? 'bg-emerald-600 text-white'
                : 'bg-[#246bfd] hover:bg-[#0052d6] text-white active:scale-98'
            }`}
          >
            {isSyncing ? (
              <>
                <RotateCw className="w-4 h-4 animate-spin" />
                <span>A sincronizar inventário...</span>
              </>
            ) : justSynced ? (
              <>
                <Check className="w-4 h-4 stroke-[3]" />
                <span>Sincronizado com sucesso!</span>
              </>
            ) : (
              <>
                <RotateCw className="w-4 h-4" />
                <span>Sincronizar agora</span>
              </>
            )}
          </button>
        </div>

        {/* Modules Toggles List */}
        <div className="space-y-1.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] px-1">
            Canais de Ligação Automática
          </h3>

          <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden shadow-sm">
            {/* POS Central */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#246bfd] dark:bg-blue-950/40 flex items-center justify-center">
                  <Radio className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold">POS Central (Mesas &amp; Balcão)</h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">Baixa automática de ingredientes por receita</p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleIntegration('posCentral')}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  settings.integrations.posCentral ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                }`}
              >
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 ${
                    settings.integrations.posCentral ? 'right-0.5' : 'left-0.5'
                  }`}
                />
              </motion.button>
            </div>

            {/* WhatsApp Alerts */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold">Alertas WhatsApp Executivo</h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">Envio de resumo diário ao Chef Rafael</p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleIntegration('whatsappAlerts')}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  settings.integrations.whatsappAlerts ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                }`}
              >
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 ${
                    settings.integrations.whatsappAlerts ? 'right-0.5' : 'left-0.5'
                  }`}
                />
              </motion.button>
            </div>

            {/* Email Accounting */}
            <div className="p-3.5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 dark:bg-purple-950/40 flex items-center justify-center">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold">Email da Contabilidade</h4>
                  <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">Exportação automática de faturas e quebras</p>
                </div>
              </div>

              <motion.button
                whileTap={{ scale: 0.9 }}
                onClick={() => toggleIntegration('emailAccounting')}
                className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer ${
                  settings.integrations.emailAccounting ? 'bg-[#246bfd]' : 'bg-slate-200 dark:bg-white/10'
                }`}
              >
                <motion.div
                  layout
                  transition={{ type: 'spring', stiffness: 500, damping: 30 }}
                  className={`w-5 h-5 rounded-full bg-white shadow-sm absolute top-0.5 ${
                    settings.integrations.emailAccounting ? 'right-0.5' : 'left-0.5'
                  }`}
                />
              </motion.button>
            </div>
          </div>
        </div>
      </main>
    </motion.div>
  );
};
