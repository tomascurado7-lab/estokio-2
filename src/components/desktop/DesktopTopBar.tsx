import React from 'react';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../hooks/useSettings';
import { useWeather } from '../../hooks/useWeather';
import { Search, Bell, Shield, Store, LogOut } from 'lucide-react';

interface DesktopTopBarProps {
  onOpenCommandPalette?: () => void;
}

export const DesktopTopBar: React.FC<DesktopTopBarProps> = ({ onOpenCommandPalette }) => {
  const {
    firestoreConnected,
    darkMode,
    toggleDarkMode,
    setMobileScreen,
    setDesktopView,
    notifications,
    setNotificationsOpen,
    logout,
  } = useApp();
  const { profile } = useSettings();
  const weather = useWeather();

  const unreadNotifications = notifications.filter((n) => !n.read).length;
  const [selectedStore, setSelectedStore] = React.useState('Restaurante Central');
  const [isStoreDropdownOpen, setIsStoreDropdownOpen] = React.useState(false);

  return (
    <header className="bg-white dark:bg-[#101b2f] border-b border-[#E7ECF3] dark:border-white/10 h-16 px-6 flex items-center justify-between sticky top-0 z-30 shrink-0 shadow-xs transition-colors duration-200">
      {/* Search Input with Ctrl+K command palette trigger */}
      <div className="flex items-center gap-3 min-w-0">
        <div className="relative w-48 sm:w-64 lg:w-80 max-w-md">
          <button
            onClick={onOpenCommandPalette}
            className="w-full pl-10 pr-12 py-2 bg-[#f9f9ff] dark:bg-[#121f35] rounded-xl border border-[#c2c6d8]/60 dark:border-white/10 text-[13px] text-left text-slate-500 dark:text-slate-400 hover:border-[#246bfd] transition-all flex items-center justify-between cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-slate-400" />
              <span className="truncate">Pesquisar encomendas, guias ou fornecedores...</span>
            </div>
            <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-white dark:bg-white/10 border border-slate-200 dark:border-white/10 text-[10px] font-mono text-slate-400">
              <span>⌘</span>K
            </kbd>
          </button>
        </div>

        {/* Restaurant / Unit Dropdown Selector */}
        <div className="relative">
          <button
            onClick={() => setIsStoreDropdownOpen(!isStoreDropdownOpen)}
            className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 text-xs font-bold text-[#121b2e] dark:text-white hover:border-[#246bfd] transition-all cursor-pointer shadow-2xs"
            title="Selecionar Restaurante / Unidade Operacional"
          >
            <Store className="w-4 h-4 text-[#246bfd]" />
            <span>{selectedStore}</span>
            <span className="material-symbols-outlined text-[16px] text-slate-400">arrow_drop_down</span>
          </button>

          {isStoreDropdownOpen && (
            <div className="absolute left-0 mt-2 w-72 bg-white dark:bg-[#16233b] border border-slate-200 dark:border-white/15 rounded-2xl shadow-xl z-50 p-2 space-y-1 animate-in fade-in zoom-in-95">
              <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 dark:border-white/10">
                Unidades Operacionais
              </div>
              {[
                { name: 'Restaurante Central', desc: 'Unidade Principal • Cozinha, Bar e Armazém' },
                { name: 'Bar Lounge & Esplanada', desc: 'Costa do Sol • Operação Noturna' },
                { name: 'Armazém Geral - Porto', desc: 'Logística e Receção Portuária' }
              ].map((store) => (
                <button
                  key={store.name}
                  onClick={() => {
                    setSelectedStore(store.name);
                    setIsStoreDropdownOpen(false);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl transition-colors cursor-pointer flex items-center justify-between ${
                    selectedStore === store.name
                      ? 'bg-[#246bfd]/10 text-[#0052d6] dark:text-[#508aff] font-bold'
                      : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
                  }`}
                >
                  <div>
                    <span className="text-xs block leading-tight">{store.name}</span>
                    <span className="text-[10px] text-slate-400 font-normal">{store.desc}</span>
                  </div>
                  {selectedStore === store.name && (
                    <span className="w-2 h-2 rounded-full bg-[#246bfd]" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right Header Actions */}
      <div className="flex items-center gap-3">
        {/* Maputo Weather Live Pill */}
        <div
          className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/60 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 shadow-2xs"
          title={`Tempo em ${weather.city}: ${weather.condition}, Vento: ${weather.windSpeed} km/h`}
        >
          <span className="material-symbols-outlined text-[18px] text-amber-500">{weather.icon}</span>
          <span>{weather.temperature}°C {weather.city}</span>
          <span className="text-[10px] text-slate-400 font-normal">• {weather.condition}</span>
        </div>

        {/* Day/Night Shift Theme Pill Toggle */}
        <button
          onClick={toggleDarkMode}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer font-bold text-xs select-none ${
            darkMode
              ? 'bg-[#1a2b47] border-[#385482] text-amber-300 hover:bg-[#203659] shadow-sm'
              : 'bg-[#f1f3ff] border-[#c2c6d8]/50 text-[#121b2e] hover:bg-[#e4e9fc]'
          }`}
          title={darkMode ? 'Mudar para Turno Dia (Modo Claro)' : 'Mudar para Turno Noite (Modo Escuro)'}
          aria-label="Alternar tema claro e escuro"
        >
          <span className="material-symbols-outlined text-[18px]">
            {darkMode ? 'dark_mode' : 'light_mode'}
          </span>
          <span className="text-[12px] tracking-tight">
            {darkMode ? 'Turno Noite' : 'Turno Dia'}
          </span>
          <span className={`w-2 h-2 rounded-full ${darkMode ? 'bg-amber-400 animate-pulse' : 'bg-[#246bfd]'}`} />
        </button>

        {/* Firestore Status Badge */}
        <div className="hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#121f35] border border-[#c2c6d8]/50 dark:border-white/10 text-xs shadow-2xs">
          <span className={`w-2 h-2 rounded-full ${firestoreConnected ? 'bg-[#169B70]' : 'bg-[#246bfd] animate-pulse'}`} />
          <span className="text-[11px] font-semibold text-[#121b2e] dark:text-white">
            {firestoreConnected ? 'Firestore Conectado' : 'A sincronizar Firestore'}
          </span>
        </div>

        {/* Notifications Icon Button */}
        <button
          onClick={() => setNotificationsOpen(true)}
          className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          title="Notificações Operacionais"
        >
          <Bell className="w-5 h-5" />
          {unreadNotifications > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-[#101b2f]" />
          )}
        </button>

        {/* Admin Quick Launch */}
        <button
          onClick={() => {
            setDesktopView('admin');
            setMobileScreen('admin');
          }}
          className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-[#0052d6] dark:text-[#508aff] bg-[#e9edff] dark:bg-white/10 hover:bg-[#d9e2fc] dark:hover:bg-white/20 transition-colors relative cursor-pointer font-bold text-xs shadow-xs"
          title="Abrir Painel de Administração Total"
        >
          <Shield className="w-4 h-4" />
          <span className="hidden sm:inline">Admin</span>
        </button>

        <div className="h-6 w-px bg-[#c2c6d8]/40 dark:bg-white/10" />

        {/* User Profile Pill */}
        <div
          onClick={() => {
            setDesktopView('settings');
            setMobileScreen('more');
          }}
          className="flex items-center gap-2.5 pl-1 cursor-pointer group"
          title="Ver perfil e definições"
        >
          <div className="w-9 h-9 rounded-full bg-[#cbdeff] text-[#4f627e] flex items-center justify-center font-bold text-xs border border-[#c2c6d8]/60 dark:border-white/20 overflow-hidden shadow-xs ring-1 ring-transparent group-hover:ring-[#246bfd] transition-all">
            <img
              src={profile.avatarUrl}
              alt={profile.name}
              className="w-full h-full object-cover"
              onError={(e: any) => {
                e.target.src = 'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=200&auto=format&fit=crop';
              }}
            />
          </div>
          <div className="hidden sm:block text-left">
            <span className="text-[13px] text-[#121b2e] dark:text-white font-bold block leading-tight group-hover:text-[#246bfd] transition-colors">
              {profile.name || 'Chef Rafael'}
            </span>
            <span className="text-[10px] text-[#555e68] dark:text-[#8ea3bf] block">
              Diretor de Operações
            </span>
          </div>
        </div>

        {/* Logout Button */}
        <button
          onClick={logout}
          className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors cursor-pointer"
          title="Terminar sessão"
          aria-label="Terminar sessão"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

export const DesktopHeader = DesktopTopBar;
