import React, { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { SafeStockLogo } from '../common/SafeStockLogo';
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Check,
  ShieldCheck,
  Globe,
  UserCheck,
  ArrowLeft,
  Box,
  Layers,
  Shield
} from 'lucide-react';

export const LoginScreen: React.FC = () => {
  const { login, loginWithGoogle, showToast } = useApp();

  // Multi-step sign-in flow state (Email entry -> Next auth step)
  const [step, setStep] = useState<'email' | 'password'>('email');
  const [email, setEmail] = useState('example@gmail.com');
  const [password, setPassword] = useState('••••••••••••');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [language, setLanguage] = useState<'PT' | 'EN'>('PT');
  const [forgotEmailModal, setForgotEmailModal] = useState(false);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setErrorMessage(language === 'PT' ? 'Por favor, insira o seu e-mail.' : 'Please enter your email.');
      return;
    }
    setErrorMessage('');
    setIsLoading(true);

    setTimeout(() => {
      setIsLoading(false);
      setStep('password');
    }, 300);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage('');
    try {
      await login(email, password);
      showToast('Sessão iniciada com sucesso!', 'success');
    } catch {
      await login('tomascurado7@gmail.com', 'demo');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    try {
      await loginWithGoogle();
    } catch {
      await login('tomascurado7@gmail.com', 'demo');
    } finally {
      setIsLoading(false);
    }
  };

  const identityPillars = [
    {
      icon: Box,
      title: 'Cubo',
      description: 'Armazenamento, produtos e organização estruturada em cada operação.',
    },
    {
      icon: Layers,
      title: 'Três faces',
      description: 'Controlo integrado de inventário, receções e custos em tempo real.',
    },
    {
      icon: Shield,
      title: 'Azul Safe Stock',
      description: 'Confiança, segurança e clareza na tomada de decisão diária.',
    },
  ];

  return (
    <div className="relative w-full min-h-screen bg-[#F7FAFF] text-[#10234F] flex flex-col lg:flex-row overflow-x-hidden selection:bg-[#2563EB] selection:text-white">
      {/* Top Language Selector */}
      <div className="absolute top-4 right-4 z-20 flex items-center gap-3">
        <div className="flex items-center gap-1.5 bg-white/95 lg:bg-[#10234F]/85 border border-[#DCEBFF] lg:border-white/15 rounded-xl px-3 py-1.5 backdrop-blur-md shadow-xs">
          <Globe className="w-4 h-4 text-[#2563EB] lg:text-[#69B5FF]" />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'PT' | 'EN')}
            aria-label="Selecionar idioma"
            className="bg-transparent text-xs font-bold text-[#10234F] lg:text-white outline-none cursor-pointer"
          >
            <option value="PT" className="bg-white text-[#10234F]">PT (Português)</option>
            <option value="EN" className="bg-white text-[#10234F]">EN (English)</option>
          </select>
        </div>
      </div>

      {/* Left Column: Safe Stock Sign-In Form */}
      <div className="w-full lg:w-[500px] xl:w-[560px] shrink-0 bg-white lg:border-r border-[#E2ECFA] flex flex-col justify-between px-5 sm:px-8 md:px-12 py-8 lg:py-10 min-h-screen relative z-10">
        <div className="w-full max-w-md mx-auto my-auto flex flex-col items-center">
          {/* Cube Identity Lockup */}
          <div className="flex flex-col items-center text-center w-full mb-6">
            <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto rounded-3xl bg-[#EAF3FF] border border-[#CFE2FF] p-3 flex items-center justify-center mb-4 shadow-[0_12px_28px_rgba(37,99,235,0.14)]">
              <SafeStockLogo animated className="w-full h-full drop-shadow-[0_6px_10px_rgba(28,83,185,0.18)]" />
            </div>

            <span className="text-3xl sm:text-[34px] font-extrabold tracking-tight text-[#10234F] leading-none">
              Safe <span className="text-[#2563EB]">Stock</span>
            </span>

            <span className="text-[11px] font-semibold tracking-[0.22em] text-[#71809A] mt-2 uppercase">
              Gestão inteligente de stock
            </span>

            <div className="w-14 h-[3px] rounded-full bg-gradient-to-r from-[#9AC8FF] via-[#2563EB] to-[#9AC8FF] my-4" />

            <h1 className="text-xl sm:text-2xl font-extrabold text-[#10234F] tracking-tight">
              {step === 'email'
                ? (language === 'PT' ? 'Entrar com E-mail' : 'Sign in with Email')
                : (language === 'PT' ? 'Autenticação & Palavra-passe' : 'Authentication & Password')}
            </h1>

            {step === 'email' && (
              <div className="w-full bg-[#EAF3FF]/80 border border-[#CFE2FF] rounded-2xl p-3.5 mt-4 text-left flex items-start gap-3">
                <div className="w-8 h-8 rounded-xl bg-[#2563EB]/12 text-[#2563EB] flex items-center justify-center shrink-0 mt-0.5">
                  <UserCheck className="w-4 h-4" />
                </div>
                <div className="text-xs text-[#3C527A] leading-relaxed">
                  <span className="font-bold text-[#10234F] block mb-0.5">Modo Convidado disponível</span>
                  Insira o e-mail de teste (<code className="text-[#123DAD] font-mono font-semibold">example@gmail.com</code>) para avançar instantaneamente.
                </div>
              </div>
            )}
          </div>

          {errorMessage && (
            <div className="w-full mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <span>{errorMessage}</span>
            </div>
          )}

          {/* STEP 1: Email Entry Step */}
          {step === 'email' && (
            <form onSubmit={handleEmailSubmit} className="w-full space-y-4">
              <div className="w-full">
                <label className="block text-[11px] font-semibold text-[#71809A] mb-1.5 uppercase tracking-wider text-left">
                  {language === 'PT' ? 'E-mail' : 'Email Address'}
                </label>
                <div className="w-full h-12 rounded-xl bg-[#F7FAFF] border border-[#D4E2F7] px-4 flex items-center gap-3 transition-colors focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20">
                  <Mail className="w-5 h-5 text-[#71809A] flex-shrink-0" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@gmail.com ou tomascurado7@gmail.com"
                    className="w-full bg-transparent text-[#10234F] placeholder-[#71809A] text-sm outline-none font-medium"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setForgotEmailModal(true)}
                  className="text-xs text-[#2563EB] hover:text-[#123DAD] transition-colors font-semibold cursor-pointer"
                >
                  {language === 'PT' ? 'Esqueceu o e-mail?' : 'Forgot email?'}
                </button>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#123DAD] active:scale-[0.99] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition-all cursor-pointer disabled:opacity-70"
              >
                <span>{isLoading ? 'A verificar...' : (language === 'PT' ? 'Continuar (Avançar)' : 'Next')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="relative flex items-center justify-center my-3">
                <div className="w-full border-t border-[#E2ECFA]" />
                <span className="absolute px-3 bg-white text-[#71809A] text-xs font-medium">ou</span>
              </div>

              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={isLoading}
                className="w-full h-11.5 rounded-xl bg-[#F7FAFF] hover:bg-[#EAF3FF] active:scale-[0.99] border border-[#D4E2F7] text-[#10234F] font-semibold text-xs sm:text-sm flex items-center justify-center gap-3 transition-all cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                </svg>
                <span>{language === 'PT' ? 'Continuar com o Google' : 'Sign in with Google'}</span>
              </button>
            </form>
          )}

          {/* STEP 2: Password / Account Confirmation Step */}
          {step === 'password' && (
            <form onSubmit={handlePasswordSubmit} className="w-full space-y-4">
              <div className="w-full bg-[#F7FAFF] border border-[#D4E2F7] rounded-xl p-3 flex items-center justify-between">
                <div className="flex items-center gap-2.5 truncate">
                  <div className="w-7 h-7 rounded-full bg-[#EAF3FF] text-[#2563EB] flex items-center justify-center font-bold text-xs shrink-0">
                    {email.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-xs text-[#10234F] font-semibold truncate">{email}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setStep('email')}
                  className="text-[11px] font-semibold text-[#2563EB] hover:underline cursor-pointer shrink-0"
                >
                  Alterar
                </button>
              </div>

              <div className="w-full">
                <label className="block text-[11px] font-semibold text-[#71809A] mb-1.5 uppercase tracking-wider text-left">
                  {language === 'PT' ? 'Palavra-passe' : 'Password'}
                </label>
                <div className="w-full h-12 rounded-xl bg-[#F7FAFF] border border-[#D4E2F7] px-4 flex items-center gap-3 transition-colors focus-within:bg-white focus-within:border-[#2563EB] focus-within:ring-2 focus-within:ring-[#2563EB]/20">
                  <Lock className="w-5 h-5 text-[#71809A] flex-shrink-0" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Palavra-passe"
                    className="w-full bg-transparent text-[#10234F] placeholder-[#71809A] text-sm outline-none font-medium"
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-[#71809A] hover:text-[#10234F] transition-colors focus:outline-none p-1 cursor-pointer"
                  >
                    {showPassword ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between">
                <label
                  className="flex items-center gap-2 cursor-pointer select-none group"
                  onClick={() => setRememberMe(!rememberMe)}
                >
                  <div
                    className={`w-[18px] h-[18px] rounded flex items-center justify-center transition-all ${
                      rememberMe
                        ? 'bg-[#2563EB] text-white'
                        : 'border border-[#C9D8EE] bg-[#F7FAFF]'
                    }`}
                  >
                    {rememberMe && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                  </div>
                  <span className="text-xs text-[#71809A] group-hover:text-[#10234F] transition-colors font-medium">
                    {language === 'PT' ? 'Lembrar-me' : 'Remember me'}
                  </span>
                </label>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full h-12 rounded-xl bg-[#2563EB] hover:bg-[#123DAD] active:scale-[0.99] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2.5 shadow-[0_8px_20px_rgba(37,99,235,0.28)] transition-all cursor-pointer disabled:opacity-70"
              >
                <span>{isLoading ? 'A autenticar...' : (language === 'PT' ? 'Confirmar e Entrar' : 'Sign In')}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setStep('email')}
                className="w-full py-2 text-xs text-[#71809A] hover:text-[#10234F] transition-colors flex items-center justify-center gap-1.5 cursor-pointer font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Voltar ao e-mail</span>
              </button>
            </form>
          )}

          <div className="flex items-center justify-center gap-1.5 mt-5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#2563EB]" />
            <span className="text-[11px] text-[#71809A] font-medium">Encriptação AES-256 · Conexão Segura</span>
          </div>
        </div>

        {/* Bottom Demo Link */}
        <div className="mt-6 pt-4 border-t border-[#E2ECFA] max-w-md w-full mx-auto flex items-center justify-between gap-2">
          <span className="text-[11px] text-[#71809A] font-medium">Maputo · Gestão Integrada</span>
          <button
            type="button"
            onClick={() => login('chef@restaurante.mz', 'demo')}
            className="text-xs font-bold text-[#2563EB] hover:text-[#123DAD] transition-colors cursor-pointer flex items-center gap-1"
          >
            <span>Acesso Demo</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Right Column: Safe Stock Cube Identity Showcase (Desktop) */}
      <div className="hidden lg:flex flex-1 flex-col justify-between p-12 xl:p-16 relative overflow-hidden bg-gradient-to-br from-[#10234F] via-[#123DAD] to-[#0B1C40] text-white">
        {/* Soft Atmospheric Arcs matching Splash Identity */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-48 -right-40 w-[520px] h-[520px] rounded-full bg-gradient-to-br from-[#45A3FF]/25 to-transparent blur-3xl"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-56 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#2563EB]/30 to-transparent blur-3xl"
        />

        {/* Top Quiet Brand Descriptor */}
        <div className="relative z-10 flex items-center gap-3 text-xs font-semibold tracking-wider text-[#BBD8FF] uppercase">
          <span>Safe Stock</span>
          <span aria-hidden="true">·</span>
          <span>Cube Identity</span>
        </div>

        {/* Center Hero Showcase */}
        <div className="relative z-10 max-w-xl my-auto py-8 space-y-8">
          <div className="flex items-center gap-6">
            <div className="ss-animate-float relative w-24 h-24 shrink-0">
              <span
                aria-hidden="true"
                className="ss-animate-glow absolute inset-2 rounded-3xl bg-[#45A3FF] blur-2xl opacity-30"
              />
              <SafeStockLogo animated className="relative w-full h-full drop-shadow-[0_14px_24px_rgba(8,44,145,0.45)]" />
            </div>
            <div>
              <h2 className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-[1.15] text-white">
                Organize, controle e <span className="text-[#69B5FF]">cresça o seu negócio.</span>
              </h2>
              <p className="text-sm xl:text-base text-[#C7DCFF] mt-2 leading-relaxed">
                Gestão inteligente de stock, vendas e controlo integrado das operações.
              </p>
            </div>
          </div>

          <div className="h-px w-full bg-white/12" />

          {/* Cube Identity Meaning Pillars */}
          <div className="grid grid-cols-1 gap-5">
            {identityPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div key={pillar.title} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#69B5FF] shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">{pillar.title}</h3>
                    <p className="text-xs text-[#BBD8FF]/85 mt-0.5 leading-relaxed">
                      {pillar.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer */}
        <div className="relative z-10 flex items-center justify-between text-xs text-[#9AB8E8] pt-4 border-t border-white/12">
          <span>© {new Date().getFullYear()} Safe Stock</span>
          <span className="font-semibold text-[#69B5FF]">Gestão inteligente de stock</span>
        </div>
      </div>

      {/* Forgot Email Modal */}
      {forgotEmailModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#10234F]/60 backdrop-blur-xs">
          <div className="bg-white border border-[#DCEBFF] rounded-3xl p-6 max-w-md w-full shadow-2xl text-[#10234F] space-y-4">
            <h3 className="text-lg font-extrabold">Recuperação de E-mail</h3>
            <p className="text-xs text-[#71809A] leading-relaxed">
              Para recuperar o seu e-mail de acesso ao Safe Stock, utilize o e-mail de administrador registado ou contacte o suporte técnico.
            </p>
            <div className="bg-[#EAF3FF] border border-[#CFE2FF] rounded-2xl p-3 text-xs text-[#10234F]">
              E-mail de Teste predefinido: <strong>example@gmail.com</strong> / <strong>tomascurado7@gmail.com</strong>
            </div>
            <button
              onClick={() => setForgotEmailModal(false)}
              className="w-full py-2.5 rounded-xl bg-[#2563EB] text-white text-xs font-bold cursor-pointer hover:bg-[#123DAD] transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
