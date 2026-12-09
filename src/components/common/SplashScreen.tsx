import React from 'react';
import { motion } from 'motion/react';
import { SafeStockLogo } from './SafeStockLogo';

interface SplashScreenProps {
  onDismiss?: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onDismiss }) => {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.45, ease: 'easeOut' } }}
      onClick={onDismiss}
      className="ss-splash-root ss-splash-bg fixed inset-0 z-[100] min-h-[100svh] grid place-items-center overflow-hidden text-[#10234f] select-none cursor-pointer"
      aria-label="Ecrã inicial do Safe Stock"
    >
      <main className="ss-splash-main relative isolate w-full max-w-[480px] min-h-[100svh] px-[26px] pt-[max(42px,env(safe-area-inset-top))] pb-[max(30px,env(safe-area-inset-bottom))] flex flex-col items-center justify-center text-center overflow-hidden">
        {/* Decorative Atmospheric Arcs */}
        <span
          aria-hidden="true"
          className="ss-arc-top pointer-events-none absolute -z-10 w-[390px] h-[390px] rounded-full blur-[2px] -top-[285px] -right-[190px] opacity-[0.22]"
        />
        <span
          aria-hidden="true"
          className="ss-arc-bottom pointer-events-none absolute -z-10 w-[390px] h-[390px] rounded-full blur-[2px] -bottom-[315px] -left-[210px] opacity-[0.17]"
        />

        {/* Brand Lockup */}
        <section className="ss-animate-rise">
          <div className="ss-logo-wrap ss-animate-float relative w-[132px] h-[132px] mx-auto mb-[13px] grid place-items-center">
            <span
              aria-hidden="true"
              className="ss-animate-glow absolute inset-3 rounded-[32px] bg-[#2b78f5] blur-[32px] opacity-[0.18]"
            />
            <SafeStockLogo
              animated
              className="relative w-full h-full drop-shadow-[0_12px_12px_rgba(28,83,185,0.15)]"
            />
          </div>

          <h1 className="m-0 text-[clamp(39px,11vw,54px)] tracking-[-2.7px] leading-[1.05] font-extrabold text-[#10234f]">
            Safe <span className="text-[#2563eb]">Stock</span>
          </h1>
          <p className="ss-descriptor mt-3 mb-0 text-[10px] leading-[1.5] tracking-[0.25em] font-semibold text-[#3c527a] uppercase">
            Gestão inteligente de stock
          </p>
          <div className="ss-rule ss-animate-rule w-[78px] h-[3px] rounded-[5px] mx-auto mt-[22px] mb-[18px] bg-gradient-to-r from-[#9ac8ff] via-[#2563eb] to-[#9ac8ff]" />
          <p className="ss-animate-fade-tagline max-w-[310px] mx-auto text-[clamp(18px,5vw,21px)] leading-[1.4] font-medium text-[#10234f]">
            Organize, controle e <strong className="text-[#2563eb] font-extrabold">cresça o seu negócio.</strong>
          </p>
        </section>

        {/* Visual Warehouse & Analytics Stage */}
        <section
          aria-hidden="true"
          className="ss-visual-stage ss-animate-fade-stage relative w-full max-w-[360px] h-[220px] mt-[27px] mb-3 mx-auto"
        >
          {/* Floating Cubes */}
          <span className="ss-animate-drift absolute top-3 right-[22%] w-[17px] h-[17px] rounded bg-gradient-to-br from-[#69b5ff] to-[#1c5ce1] shadow-[0_5px_12px_rgba(37,99,235,0.2)]" />
          <span className="ss-animate-drift-2 absolute top-[53px] right-[12%] w-[11px] h-[11px] rounded bg-gradient-to-br from-[#69b5ff] to-[#1c5ce1] shadow-[0_5px_12px_rgba(37,99,235,0.2)]" />
          <span className="ss-animate-drift-3 absolute top-10 left-[18%] w-[13px] h-[13px] rounded bg-gradient-to-br from-[#69b5ff] to-[#1c5ce1] shadow-[0_5px_12px_rgba(37,99,235,0.2)]" />

          {/* Warehouse Rack */}
          <div className="ss-warehouse-bg absolute left-[4%] bottom-[35px] w-[44%] h-[135px] border-l-[5px] border-r-[5px] border-[#347ee8] opacity-90">
            <span className="absolute top-0 bottom-0 left-[31%] w-1 bg-[#75b4ff] -skew-y-[24deg]" />
            <span className="absolute top-0 bottom-0 right-[31%] w-1 bg-[#75b4ff] skew-y-[24deg]" />
            <i className="absolute left-2 top-3 w-[43px] h-[28px] rounded bg-gradient-to-br from-[#f9c98f] to-[#d9954d] shadow-[inset_0_-4px_rgba(151,86,35,0.13)]" />
            <i className="absolute right-2 top-3 w-[38px] h-[28px] rounded bg-gradient-to-br from-[#f9c98f] to-[#d9954d] shadow-[inset_0_-4px_rgba(151,86,35,0.13)]" />
            <i className="absolute left-5 top-[57px] w-[48px] h-[28px] rounded bg-gradient-to-br from-[#f9c98f] to-[#d9954d] shadow-[inset_0_-4px_rgba(151,86,35,0.13)]" />
            <i className="absolute right-1.5 top-[57px] w-[43px] h-[28px] rounded bg-gradient-to-br from-[#f9c98f] to-[#d9954d] shadow-[inset_0_-4px_rgba(151,86,35,0.13)]" />
          </div>

          {/* Main Branded Box */}
          <div className="ss-animate-box absolute z-[2] left-[32%] bottom-8 w-[108px] h-[82px] rounded-[7px] bg-gradient-to-br from-[#ffd8a7] to-[#dfa05c] shadow-[0_14px_22px_rgba(90,107,142,0.17),inset_0_-6px_rgba(151,86,35,0.1)]">
            <span className="absolute inset-x-0 top-0 h-[14px] bg-white/22 rounded-t-[7px]" />
            <span className="absolute inset-x-0 top-[17px] bottom-0 grid place-items-center text-[#174aab] text-[39px] font-black leading-none">
              S
            </span>
          </div>

          {/* Analytics Card */}
          <div className="ss-animate-card absolute z-[3] right-[2%] bottom-10 w-[112px] h-[139px] px-2.5 py-[13px] border-4 border-[#173f91] rounded-[15px] bg-gradient-to-br from-white to-[#eaf3ff] shadow-[0_13px_24px_rgba(37,78,145,0.18)]">
            <div className="w-[54%] h-[5px] mt-[1px] mb-3 rounded-[5px] bg-[#a9c7f3]" />
            <div className="h-[66px] flex items-end gap-[5px] px-[3px] pb-[5px] border-b-2 border-[#a9c7f3]">
              <i className="ss-animate-bar-1 flex-1 block h-[27%] rounded-t bg-gradient-to-b from-[#58a5ff] to-[#1d5fe0]" />
              <i className="ss-animate-bar-2 flex-1 block h-[43%] rounded-t bg-gradient-to-b from-[#58a5ff] to-[#1d5fe0]" />
              <i className="ss-animate-bar-3 flex-1 block h-[59%] rounded-t bg-gradient-to-b from-[#58a5ff] to-[#1d5fe0]" />
              <i className="ss-animate-bar-4 flex-1 block h-[78%] rounded-t bg-gradient-to-b from-[#58a5ff] to-[#1d5fe0]" />
              <i className="ss-animate-bar-5 flex-1 block h-[96%] rounded-t bg-gradient-to-b from-[#58a5ff] to-[#1d5fe0]" />
            </div>
            <div className="mt-2 text-[8px] text-[#607699] font-bold tracking-tight">
              STOCK &amp; VENDAS
            </div>
          </div>

          {/* Floor Shadow */}
          <div className="absolute inset-x-[4%] bottom-5 h-6 rounded-full bg-[#3875da]/[0.13] blur-[9px]" />
        </section>

        {/* Loading Indicator */}
        <div
          className="ss-animate-fade-loading mt-auto pt-3 flex flex-col items-center gap-2.5 text-[#526789] text-[13px] font-semibold"
          role="status"
          aria-live="polite"
        >
          <div
            aria-hidden="true"
            className="w-[34px] h-[34px] rounded-full border-4 border-[#dceaff] border-t-[#2563eb] border-r-[#2563eb] animate-spin"
          />
          <span>A preparar o seu negócio...</span>
          <div
            aria-hidden="true"
            className="w-[120px] h-[3px] overflow-hidden rounded-full bg-[#dfeaff] mt-0.5"
          >
            <span className="ss-animate-progress block h-full w-[36%] rounded-full bg-[#2563eb]" />
          </div>
        </div>
      </main>
    </motion.div>
  );
};
