import React from 'react';
import { useApp, MobileTab } from '../../context/AppContext';

export const MobileNavBar: React.FC = () => {
  const {
    mobileTab,
    setMobileTab,
    setMobileScreen,
    quickActionOpen,
    setQuickActionOpen,
  } = useApp();

  const handleNav = (tab: MobileTab) => {
    setQuickActionOpen(false);
    setMobileTab(tab);
    if (tab === 'inicio') setMobileScreen('home');
    else if (tab === 'stock') setMobileScreen('stock');
    else if (tab === 'vendas') setMobileScreen('sales');
    else if (tab === 'mais') setMobileScreen('more');
  };

  const toggleMenu = () => {
    setQuickActionOpen(!quickActionOpen);
  };

  const isInicioActive = mobileTab === 'inicio';
  const isStockActive = mobileTab === 'stock';
  const isVendasActive = mobileTab === 'vendas' || mobileTab === 'relatorios';
  const isMaisActive = mobileTab === 'mais' || mobileTab === 'tarefas';

  const navItemClass = (active: boolean) =>
    `border-0 bg-transparent flex flex-col items-center justify-center gap-[5px] cursor-pointer flex-1 h-full text-[12px] font-medium transition-all duration-200 active:scale-[0.94] select-none [-webkit-tap-highlight-color:transparent] ${
      active
        ? 'text-[#2563eb] dark:text-[#60a5fa]'
        : 'text-[#8992a2] dark:text-[#8ea3bf] hover:text-[#2563eb] dark:hover:text-[#60a5fa]'
    }`;

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed bottom-0 left-0 w-full h-[82px] bg-white/[0.97] dark:bg-[#101b2f]/[0.97] backdrop-blur-md border-t border-[#edf0f4] dark:border-white/10 flex justify-around items-center px-3 z-50 shadow-[0_-5px_25px_rgba(20,35,60,0.045)] pb-[env(safe-area-inset-bottom,0px)] md:max-w-[600px] md:left-1/2 md:-translate-x-1/2 md:bottom-5 md:border md:rounded-[22px] md:shadow-[0_8px_35px_rgba(20,35,60,0.09)] lg:hidden"
    >
      {/* Início */}
      <button
        type="button"
        onClick={() => handleNav('inicio')}
        className={navItemClass(isInicioActive)}
        aria-current={isInicioActive ? 'page' : undefined}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={isInicioActive ? 2.5 : 2}
          className="w-[25px] h-[25px] transition-all duration-200"
        >
          <path d="m3 10 9-7 9 7v10a1 1 0 01-1 1h-5v-7H9v7H4a1 1 0 01-1-1z" />
        </svg>
        <span className="whitespace-nowrap">Início</span>
      </button>

      {/* Stock */}
      <button
        type="button"
        onClick={() => handleNav('stock')}
        className={navItemClass(isStockActive)}
        aria-current={isStockActive ? 'page' : undefined}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={isStockActive ? 2.5 : 2}
          className="w-[25px] h-[25px] transition-all duration-200"
        >
          <path d="M3 7h18v13H3z" />
          <path d="M2 7l2-4h16l2 4M9 12h6" />
        </svg>
        <span className="whitespace-nowrap">Stock</span>
      </button>

      {/* Central Floating Quick Action Button */}
      <div className="flex-1 flex justify-center items-center h-full">
        <button
          type="button"
          onClick={toggleMenu}
          aria-label="Abrir ações rápidas"
          aria-expanded={quickActionOpen}
          className={`w-[62px] h-[62px] rounded-full border-4 border-white dark:border-[#101b2f] text-white flex items-center justify-center cursor-pointer shadow-[0_5px_18px_rgba(37,99,235,0.28)] -mt-[30px] transition-all duration-250 active:scale-[0.93] [-webkit-tap-highlight-color:transparent] ${
            quickActionOpen
              ? 'rotate-45 bg-[#1d4ed8]'
              : 'bg-[#2563eb] hover:bg-[#1d4ed8]'
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth={2.5}
            className="w-[31px] h-[31px]"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      {/* Vendas */}
      <button
        type="button"
        onClick={() => handleNav('vendas')}
        className={navItemClass(isVendasActive)}
        aria-current={isVendasActive ? 'page' : undefined}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={isVendasActive ? 2.5 : 2}
          className="w-[25px] h-[25px] transition-all duration-200"
        >
          <path d="M3 3h2l2.5 12h11l3-9H6" />
          <circle cx="10" cy="20" r="1" />
          <circle cx="18" cy="20" r="1" />
        </svg>
        <span className="whitespace-nowrap">Vendas</span>
      </button>

      {/* Mais */}
      <button
        type="button"
        onClick={() => handleNav('mais')}
        className={navItemClass(isMaisActive)}
        aria-current={isMaisActive ? 'page' : undefined}
      >
        <svg
          viewBox="0 0 24 24"
          fill="currentColor"
          className="w-[25px] h-[25px] transition-all duration-200"
        >
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
        <span className="whitespace-nowrap">Mais</span>
      </button>
    </nav>
  );
};
