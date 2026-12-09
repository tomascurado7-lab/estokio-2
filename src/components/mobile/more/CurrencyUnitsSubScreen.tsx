import React, { useState } from 'react';
import { motion } from 'motion/react';
import { useSettings } from '../../../hooks/useSettings';
import { 
  ArrowLeft, 
  Coins, 
  Scale, 
  Check, 
  Sparkles 
} from 'lucide-react';

interface CurrencyUnitsSubScreenProps {
  onBack: () => void;
  showToast: (msg: string, type?: 'success' | 'info' | 'warning' | 'error') => void;
  embedded?: boolean;
}

export const CurrencyUnitsSubScreen: React.FC<CurrencyUnitsSubScreenProps> = ({ onBack, showToast, embedded = false }) => {
  const { settings, updateSettings, formatCurrency } = useSettings();

  const [selectedCurrency, setSelectedCurrency] = useState(settings.currency || 'MT');
  const [selectedUnits, setSelectedUnits] = useState(settings.unitSystem || 'metric');

  const currencies = [
    { code: 'MT', symbol: 'MT', label: 'Metical Moçambicano (MT)', desc: 'Moeda oficial da República de Moçambique' },
    { code: 'USD', symbol: '$', label: 'Dólar Americano (USD)', desc: 'Para relatórios internacionais e compras' },
    { code: 'EUR', symbol: '€', label: 'Euro (EUR)', desc: 'Para contabilidade europeia' },
    { code: 'ZAR', symbol: 'R', label: 'Rand Sul-Africano (ZAR)', desc: 'Importações da África do Sul' }
  ] as const;

  const handleSave = () => {
    const curObj = currencies.find(c => c.code === selectedCurrency);
    updateSettings({
      currency: selectedCurrency as any,
      currencySymbol: curObj?.symbol || 'MT',
      unitSystem: selectedUnits as any
    });
    showToast(`Preferências atualizadas: ${selectedCurrency} • ${selectedUnits === 'metric' ? 'Sistema Métrico' : 'Sistema Imperial'}!`, 'success');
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
        <div className="bg-white dark:bg-[#101b2f] rounded-2xl p-4 sm:p-5 border border-[#E7ECF3] dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold leading-tight">Moeda &amp; Unidades</h2>
            <p className="text-xs text-[#4d5f7b] dark:text-[#8ea3bf] mt-0.5">
              Configurações regionais de Maputo e sistema métrico
            </p>
          </div>
          <button
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-[#246bfd] text-white text-xs font-bold hover:bg-[#0052d6] transition-colors cursor-pointer"
          >
            Guardar Alterações
          </button>
        </div>
      ) : (
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-[#101b2f]/95 backdrop-blur-md px-4 py-3.5 shadow-sm border-b border-[#E7ECF3] dark:border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              onClick={onBack}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-white/10 flex items-center justify-center text-[#121b2e] dark:text-white hover:bg-slate-200 transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-base font-bold leading-tight">Moeda &amp; Unidades</h1>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                Configurações regionais de Maputo
              </p>
            </div>
          </div>

          <button
            onClick={handleSave}
            className="px-3.5 py-1.5 rounded-xl bg-[#246bfd] text-white text-xs font-bold shadow-sm hover:bg-[#0052d6] active:scale-95 transition-all cursor-pointer"
          >
            Guardar
          </button>
        </header>
      )}

      <main className={embedded ? 'space-y-4 w-full' : 'p-4 space-y-4 max-w-lg mx-auto'}>
        {/* Currency Selection */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Coins className="w-4 h-4 text-[#246bfd]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Moeda Principal do Restaurante
            </h3>
          </div>

          <div className="space-y-2">
            {currencies.map(cur => {
              const isSelected = selectedCurrency === cur.code;
              return (
                <div
                  key={cur.code}
                  onClick={() => setSelectedCurrency(cur.code)}
                  className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                    isSelected
                      ? 'bg-blue-50/70 dark:bg-blue-950/30 border-[#246bfd] dark:border-[#246bfd]'
                      : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                      isSelected ? 'bg-[#246bfd] text-white' : 'bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300'
                    }`}>
                      {cur.symbol}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold">{cur.label}</h4>
                      <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">{cur.desc}</p>
                    </div>
                  </div>

                  {isSelected && (
                    <div className="w-5 h-5 rounded-full bg-[#246bfd] text-white flex items-center justify-center">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Units System */}
        <div className="bg-white dark:bg-[#121f35] rounded-2xl border border-[#E7ECF3] dark:border-white/10 p-4 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <Scale className="w-4 h-4 text-[#246bfd]" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf]">
              Sistema de Medidas &amp; Pesos
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setSelectedUnits('metric')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedUnits === 'metric'
                  ? 'bg-blue-50/70 dark:bg-blue-950/30 border-[#246bfd]'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Sistema Métrico</span>
                {selectedUnits === 'metric' && <Check className="w-4 h-4 text-[#246bfd]" />}
              </div>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                kg, g, l, ml, un (Padrão Moçambique)
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedUnits('imperial')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                selectedUnits === 'imperial'
                  ? 'bg-blue-50/70 dark:bg-blue-950/30 border-[#246bfd]'
                  : 'bg-slate-50 dark:bg-white/5 border-slate-100 dark:border-white/5'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold">Sistema Imperial</span>
                {selectedUnits === 'imperial' && <Check className="w-4 h-4 text-[#246bfd]" />}
              </div>
              <p className="text-[11px] text-[#4d5f7b] dark:text-[#8ea3bf]">
                lb, oz, fl oz, un
              </p>
            </button>
          </div>
        </div>

        {/* Live Preview Card */}
        <div className="bg-slate-100 dark:bg-white/5 rounded-2xl p-4 border border-dashed border-slate-300 dark:border-white/10 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-[#4d5f7b] dark:text-[#8ea3bf]">
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Pré-visualização ao vivo:</span>
          </div>

          <div className="flex items-center justify-between bg-white dark:bg-[#121f35] p-3 rounded-xl shadow-xs">
            <div>
              <h5 className="text-xs font-bold">Valor Total do Stock</h5>
              <p className="text-[11px] text-slate-400">Maputo Central • Cozinha &amp; Bar</p>
            </div>
            <span className="text-base font-extrabold text-[#246bfd]">
              {selectedCurrency === 'MT' ? '125.480 MT' : selectedCurrency === 'USD' ? '$ 1,960' : selectedCurrency === 'EUR' ? '1.820 €' : 'R 36.400'}
            </span>
          </div>
        </div>
      </main>
    </motion.div>
  );
};
