import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useSettings } from '../../../hooks/useSettings';
import { X, Check, Star, Zap, Building2, ShieldCheck } from 'lucide-react';

interface ManagePlanSheetProps {
  isOpen: boolean;
  onClose: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
}

export const ManagePlanSheet: React.FC<ManagePlanSheetProps> = ({ isOpen, onClose, showToast }) => {
  const { profile, updateProfile } = useSettings();
  const [selectedPlan, setSelectedPlan] = useState<'Básico' | 'Pro' | 'Empresa'>(profile.plan || 'Pro');

  const plans = [
    {
      id: 'Básico',
      name: 'Plano Básico',
      price: '2.500 MT / mês',
      icon: Star,
      popular: false,
      features: [
        '1 Local (Cozinha única)',
        'Controlo de inventário simples',
        'Até 50 produtos cadastrados',
        'Registo manual de quebras'
      ]
    },
    {
      id: 'Pro',
      name: 'Plano Pro (Executivo)',
      price: '5.900 MT / mês',
      icon: Zap,
      popular: true,
      features: [
        'Multi-áreas (Cozinha, Bar e Armazém)',
        'Painel de Administração Total & Bases de Dados',
        'Previsões automáticas de compra',
        'Leitor de faturas por câmara',
        'Auditorias físicas & reconciliação',
        'Integração com POS Central'
      ]
    },
    {
      id: 'Empresa',
      name: 'Plano Empresa',
      price: '12.500 MT / mês',
      icon: Building2,
      popular: false,
      features: [
        'Rede de múltiplos restaurantes em Moçambique',
        'Acesso à API ESTOKIO dedicada',
        'Utilizadores ilimitados & matriz avançada',
        'Suporte técnico VIP 24/7 via WhatsApp'
      ]
    }
  ] as const;

  const handleSelectPlan = (planId: 'Básico' | 'Pro' | 'Empresa') => {
    setSelectedPlan(planId);
    updateProfile({
      plan: planId,
      planExpiresDays: 30
    });
    showToast(`Plano alterado para ${planId} com sucesso!`, 'success');
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 280 }}
            className="relative w-full max-w-md bg-white dark:bg-[#121f35] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl z-10 text-[#121b2e] dark:text-white max-h-[88vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/10">
              <div>
                <h3 className="text-base font-bold">Planos de Subscrição</h3>
                <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                  Licenciamento profissional para restaurantes
                </p>
              </div>
              <button onClick={onClose} className="p-1 rounded-full text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Current Status Banner */}
            <div className="mt-4 p-3.5 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-[#246bfd]/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#246bfd] dark:text-[#508aff] flex items-center gap-1.5">
                  <Zap className="w-4 h-4" />
                  Plano Ativo: {profile.plan}
                </span>
                <span className="text-[11px] font-semibold text-[#4d5f7b] dark:text-[#8ea3bf]">
                  {profile.planExpiresDays} dias restantes
                </span>
              </div>

              {/* Progress bar filling */}
              <div className="w-full h-2 bg-blue-200/50 dark:bg-white/10 rounded-full overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${(profile.planExpiresDays / 30) * 100}%` }}
                  transition={{ duration: 0.8, ease: 'easeOut' }}
                  className="h-full bg-[#246bfd] rounded-full"
                />
              </div>
            </div>

            {/* Plans List */}
            <div className="mt-4 space-y-3">
              {plans.map((p) => {
                const Icon = p.icon;
                const isCurrent = profile.plan === p.id;
                return (
                  <div
                    key={p.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isCurrent
                        ? 'border-[#246bfd] bg-blue-50/20 dark:bg-blue-950/20 ring-1 ring-[#246bfd]'
                        : 'border-slate-200 dark:border-white/10 bg-slate-50/50 dark:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                          isCurrent ? 'bg-[#246bfd] text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-700 dark:text-slate-200'
                        }`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="text-sm font-bold">{p.name}</h4>
                          <span className="text-xs font-bold text-[#246bfd]">{p.price}</span>
                        </div>
                      </div>

                      {p.popular && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                          Recomendado
                        </span>
                      )}
                    </div>

                    <ul className="mt-3 space-y-1.5 text-xs text-[#555e68] dark:text-[#8ea3bf]">
                      {p.features.map((feat, idx) => (
                        <li key={idx} className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#246bfd] shrink-0" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      onClick={() => handleSelectPlan(p.id)}
                      disabled={isCurrent}
                      className={`w-full mt-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isCurrent
                          ? 'bg-slate-100 dark:bg-white/10 text-slate-400 cursor-default'
                          : 'bg-[#246bfd] hover:bg-[#0052d6] text-white active:scale-98 shadow-sm'
                      }`}
                    >
                      {isCurrent ? 'Plano Atual Ativo' : `Mudar para ${p.id}`}
                    </button>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
