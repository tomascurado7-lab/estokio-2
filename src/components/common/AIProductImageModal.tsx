import React, { useEffect, useState } from 'react';
import {
  Sparkles,
  X,
  RefreshCw,
  Check,
  AlertTriangle,
  Upload,
  Link2,
  Camera,
  Layers,
  Sun,
  Box,
  SlidersHorizontal,
} from 'lucide-react';
import { AIImageQuotaInfo, ProductImageStyle } from '../../types';
import { useApp } from '../../context/AppContext';
import { useSettings } from '../../hooks/useSettings';
import { DEFAULT_RESTAURANT_ID } from '../../firebase/firestoreService';
import { compressImageForStorage } from '../../utils/imageCompression';

export interface AIProductImageContext {
  productName: string;
  brand?: string;
  category?: string;
  variant?: string;
  sizeWeight?: string;
  description?: string;
  productId?: string;
  existingImageUrl?: string;
}

interface AIProductImageModalProps {
  isOpen: boolean;
  onClose: () => void;
  context: AIProductImageContext;
  onAcceptImage: (result: {
    imageUrl: string;
    isIllustrative: boolean;
    details?: {
      brand?: string;
      variant?: string;
      sizeWeight?: string;
      description?: string;
    };
  }) => void;
  onFallbackUpload?: () => void;
  onFallbackUrl?: () => void;
}

const STYLE_OPTIONS: Array<{
  id: ProductImageStyle;
  label: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'studio_white',
    label: 'Estúdio Branco',
    subtitle: 'Fundo branco puro, luz comercial',
    icon: Sun,
  },
  {
    id: 'light_gray',
    label: 'Catálogo Cinzento',
    subtitle: 'Cinzento claro com sombra suave',
    icon: Layers,
  },
  {
    id: 'editorial_packaging',
    label: 'Embalagem Comercial',
    subtitle: 'Destaque realista de embalagem',
    icon: Box,
  },
  {
    id: 'minimal_angle',
    label: 'Ângulo 3/4',
    subtitle: 'Perspetiva ligeiramente angular',
    icon: Camera,
  },
];

const GENERATION_STEPS = [
  'A construir descrição comercial do produto...',
  'A gerar fotografia de estúdio com iluminação profissional...',
  'A otimizar enquadramento, fundo e sombras...',
];

export const AIProductImageModal: React.FC<AIProductImageModalProps> = ({
  isOpen,
  onClose,
  context,
  onAcceptImage,
  onFallbackUpload,
  onFallbackUrl,
}) => {
  const { userEmail, showToast } = useApp();
  const { profile } = useSettings();

  // Local editable copies of optional details (canceling never alters or clears the main form)
  const [brand, setBrand] = useState(context.brand || '');
  const [variant, setVariant] = useState(context.variant || '');
  const [sizeWeight, setSizeWeight] = useState(context.sizeWeight || '');
  const [description, setDescription] = useState(context.description || '');
  const [showExtraFields, setShowExtraFields] = useState(false);

  const [selectedStyle, setSelectedStyle] = useState<ProductImageStyle>('studio_white');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progressStepIndex, setProgressStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);

  const [generatedDataUrl, setGeneratedDataUrl] = useState<string | null>(null);
  const [isIllustrative, setIsIllustrative] = useState(false);
  const [illustrativeNotice, setIllustrativeNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [quota, setQuota] = useState<AIImageQuotaInfo | null>(null);

  // Sync context when opening modal
  useEffect(() => {
    if (!isOpen) return;
    setBrand(context.brand || '');
    setVariant(context.variant || '');
    setSizeWeight(context.sizeWeight || '');
    setDescription(context.description || '');
    setGeneratedDataUrl(null);
    setIsIllustrative(false);
    setIllustrativeNotice(null);
    setErrorMsg(null);
    setErrorCode(null);
    setIsGenerating(false);
    setIsSaving(false);

    // Fetch live tenant quota
    const params = new URLSearchParams({
      restaurantId: DEFAULT_RESTAURANT_ID,
      plan: profile.plan || 'Pro',
    });
    fetch(`/api/ai/image-quota?${params.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && typeof data.limit === 'number') {
          setQuota(data);
        }
      })
      .catch(() => {
        // Non-blocking quota preview
      });
  }, [isOpen, context.brand, context.variant, context.sizeWeight, context.description, profile.plan]);

  // Animated progress step cycling during generation
  useEffect(() => {
    if (!isGenerating) return;
    setProgressStepIndex(0);
    const interval = window.setInterval(() => {
      setProgressStepIndex((prev) => (prev + 1) % GENERATION_STEPS.length);
    }, 2400);
    return () => window.clearInterval(interval);
  }, [isGenerating]);

  // Escape key closes modal safely without touching main form
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const productNameClean = context.productName.trim();
  const isQuotaExhausted = quota !== null && quota.remaining <= 0;

  const handleGenerate = async () => {
    if (!productNameClean) {
      setErrorMsg('Preencha primeiro o nome do produto no formulário.');
      return;
    }

    setErrorMsg(null);
    setErrorCode(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/ai/generate-product-image', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': userEmail || '',
        },
        body: JSON.stringify({
          productName: productNameClean,
          brand: brand.trim(),
          category: context.category || '',
          variant: variant.trim(),
          sizeWeight: sizeWeight.trim(),
          description: description.trim(),
          style: selectedStyle,
          restaurantId: DEFAULT_RESTAURANT_ID,
          plan: profile.plan || 'Pro',
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (data?.quota) {
        setQuota(data.quota);
      }

      if (!res.ok || !data?.imageDataUrl) {
        setErrorCode(data?.code || null);
        setErrorMsg(
          data?.error ||
            'Não foi possível gerar a imagem do produto neste momento. Tente novamente.'
        );
        return;
      }

      setGeneratedDataUrl(data.imageDataUrl);
      setIsIllustrative(Boolean(data.isIllustrative));
      setIllustrativeNotice(data.illustrativeNotice || null);
    } catch {
      setErrorCode('NETWORK_ERROR');
      setErrorMsg(
        'Erro de ligação ao servidor de geração por IA. Verifique a sua ligação e tente novamente.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAccept = async () => {
    if (!generatedDataUrl) return;
    setIsSaving(true);
    setErrorMsg(null);

    try {
      // Compress and optimize image on client before storing to reduce storage & bandwidth costs
      const compressed = await compressImageForStorage(generatedDataUrl, 1024, 0.84);

      const uploadRes = await fetch('/api/media/product-images', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-email': userEmail || '',
        },
        body: JSON.stringify({
          dataUrl: compressed.dataUrl,
          restaurantId: DEFAULT_RESTAURANT_ID,
          ownerId: userEmail || 'owner-default',
          productId: context.productId || 'new-product',
        }),
      });

      const uploadData = await uploadRes.json().catch(() => ({}));
      const finalUrl = uploadRes.ok && uploadData?.imageUrl ? uploadData.imageUrl : compressed.dataUrl;

      onAcceptImage({
        imageUrl: finalUrl,
        isIllustrative,
        details: {
          brand: brand.trim() || undefined,
          variant: variant.trim() || undefined,
          sizeWeight: sizeWeight.trim() || undefined,
          description: description.trim() || undefined,
        },
      });
      showToast('Fotografia do produto aprovada e aplicada!', 'success');
      onClose();
    } catch {
      setErrorMsg('Não foi possível otimizar e guardar a imagem. Tente novamente.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-4 bg-[#07111e]/75 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Gerar fotografia de produto com IA"
    >
      <div className="w-full max-w-xl bg-white dark:bg-[#101b2f] rounded-2xl border border-[#c2c6d8]/60 dark:border-white/10 shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#edf0f4] dark:border-white/10 bg-[#F7FAFF] dark:bg-white/[0.03] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#2563EB] text-white grid place-items-center shrink-0 shadow-sm shadow-blue-600/25">
              <Sparkles className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm sm:text-base font-bold text-[#10234F] dark:text-white leading-tight truncate">
                Estúdio IA — Fotografia de Produto
              </h3>
              <p className="text-[11px] text-[#71809A] dark:text-[#8ea3bf] truncate">
                Safe Stock · Catálogo visual comercial por inteligência artificial
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Fechar janela de geração"
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-white/10 hover:bg-slate-200 dark:hover:bg-white/20 text-slate-600 dark:text-slate-300 grid place-items-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 max-h-[78vh] overflow-y-auto custom-scroll">
          {/* Product Summary & Monthly Plan Quota Strip */}
          <div className="p-3.5 rounded-xl bg-[#F7FAFF] dark:bg-white/[0.04] border border-[#dce8fc] dark:border-white/10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2563EB] dark:text-[#60a5fa] block">
                Produto a fotografar
              </span>
              <p className="text-sm font-extrabold text-[#10234F] dark:text-white truncate mt-0.5">
                {productNameClean || 'Sem nome definido'}
              </p>
              <p className="text-[11px] text-[#71809A] dark:text-[#8ea3bf] truncate">
                {[context.category, brand.trim(), variant.trim(), sizeWeight.trim()]
                  .filter(Boolean)
                  .join(' · ') || 'Preencha mais detalhes abaixo para maior precisão'}
              </p>
            </div>

            {quota && (
              <div className="sm:text-right shrink-0 border-t sm:border-t-0 pt-2 sm:pt-0 border-[#dce8fc] dark:border-white/10">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#71809A] dark:text-[#8ea3bf] block">
                  Plano {quota.plan}
                </span>
                <span
                  className={`text-xs font-mono font-bold tabular-nums ${
                    quota.remaining === 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-[#10234F] dark:text-white'
                  }`}
                >
                  {quota.remaining} / {quota.limit} disponíveis
                </span>
              </div>
            )}
          </div>

          {/* Cost optimization reminder if product already has an approved image */}
          {context.existingImageUrl && !generatedDataUrl && (
            <div className="px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-700/40 flex items-center justify-between gap-3 text-xs text-amber-900 dark:text-amber-200">
              <span>
                Este produto já tem uma imagem selecionada. Pode reutilizá-la ou gerar uma nova se desejar substituir.
              </span>
              <button
                type="button"
                onClick={onClose}
                className="text-[11px] font-bold text-[#2563EB] dark:text-[#60a5fa] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manter atual
              </button>
            </div>
          )}

          {/* Optional Prompt Details Toggle */}
          <div className="border border-[#edf0f4] dark:border-white/10 rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowExtraFields((v) => !v)}
              className="w-full px-3.5 py-2.5 bg-slate-50/70 dark:bg-white/[0.03] flex items-center justify-between text-xs font-semibold text-[#10234F] dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#2563EB] dark:text-[#60a5fa]" />
                Detalhes adicionais para a IA (marca, tamanho, variante)
              </span>
              <span className="text-[11px] text-[#71809A] dark:text-[#8ea3bf]">
                {showExtraFields ? 'Ocultar' : 'Editar'}
              </span>
            </button>

            {showExtraFields && (
              <div className="p-3.5 space-y-2.5 bg-white dark:bg-transparent border-t border-[#edf0f4] dark:border-white/10 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <div>
                    <label className="block font-semibold text-[#4d5f7b] dark:text-[#8ea3bf] mb-1">
                      Marca
                    </label>
                    <input
                      type="text"
                      value={brand}
                      onChange={(e) => setBrand(e.target.value)}
                      placeholder="Ex: Mimosa, Samsung..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-[#121b2e] dark:text-white outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4d5f7b] dark:text-[#8ea3bf] mb-1">
                      Variante
                    </label>
                    <input
                      type="text"
                      value={variant}
                      onChange={(e) => setVariant(e.target.value)}
                      placeholder="Ex: Zero, Preto, Integral"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-[#121b2e] dark:text-white outline-none focus:border-[#2563EB]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-[#4d5f7b] dark:text-[#8ea3bf] mb-1">
                      Tamanho / Peso
                    </label>
                    <input
                      type="text"
                      value={sizeWeight}
                      onChange={(e) => setSizeWeight(e.target.value)}
                      placeholder="Ex: 350 ml, 5 kg, 1 L"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-[#121b2e] dark:text-white outline-none focus:border-[#2563EB]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold text-[#4d5f7b] dark:text-[#8ea3bf] mb-1">
                    Descrição visual adicional
                  </label>
                  <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Ex: garrafa de vidro transparente, saco de papel kraft, caixa fechada..."
                    className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 text-[#121b2e] dark:text-white outline-none focus:border-[#2563EB]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Visual Style Selector */}
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#4d5f7b] dark:text-[#8ea3bf] mb-2">
              Estilo Visual da Fotografia
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {STYLE_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = selectedStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isGenerating}
                    onClick={() => setSelectedStyle(opt.id)}
                    className={`p-3 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-60 ${
                      active
                        ? 'border-[#2563EB] bg-[#EAF3FF]/80 dark:bg-blue-500/15 ring-1 ring-[#2563EB]/30'
                        : 'border-[#edf0f4] dark:border-white/10 bg-white dark:bg-white/[0.02] hover:border-[#bfdbfe] dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active ? 'text-[#2563EB] dark:text-[#60a5fa]' : 'text-[#71809A]'
                        }`}
                      />
                      <span className="text-xs font-bold text-[#10234F] dark:text-white">
                        {opt.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#71809A] dark:text-[#8ea3bf] mt-1 leading-snug">
                      {opt.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Generation Canvas: Progress, Preview, or Error */}
          {isGenerating && (
            <div className="rounded-2xl border border-[#dce8fc] dark:border-white/10 bg-[#F7FAFF] dark:bg-white/[0.03] p-8 flex flex-col items-center justify-center text-center space-y-3">
              <div className="w-11 h-11 rounded-full border-4 border-[#dceaff] dark:border-white/15 border-t-[#2563EB] border-r-[#2563EB] animate-spin" />
              <p className="text-sm font-bold text-[#10234F] dark:text-white">
                {GENERATION_STEPS[progressStepIndex]}
              </p>
              <p className="text-xs text-[#71809A] dark:text-[#8ea3bf] max-w-xs">
                A gerar fotografia de catálogo de alta resolução para &ldquo;{productNameClean}&rdquo;.
              </p>
            </div>
          )}

          {!isGenerating && errorMsg && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                errorCode === 'FREE_TIER_IMAGE_BLOCKED' || errorCode === 'PAID_KEY_REQUIRED'
                  ? 'border-amber-200 dark:border-amber-800/60 bg-amber-50 dark:bg-amber-950/25'
                  : 'border-rose-200 dark:border-rose-800/60 bg-rose-50 dark:bg-rose-950/25'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className={`w-4 h-4 shrink-0 mt-0.5 ${
                    errorCode === 'FREE_TIER_IMAGE_BLOCKED' || errorCode === 'PAID_KEY_REQUIRED'
                      ? 'text-amber-600 dark:text-amber-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                />
                <div
                  className={`text-xs leading-relaxed ${
                    errorCode === 'FREE_TIER_IMAGE_BLOCKED' || errorCode === 'PAID_KEY_REQUIRED'
                      ? 'text-amber-900 dark:text-amber-200'
                      : 'text-rose-800 dark:text-rose-200'
                  }`}
                >
                  <p className="font-bold mb-0.5">
                    {errorCode === 'FREE_TIER_IMAGE_BLOCKED' || errorCode === 'PAID_KEY_REQUIRED'
                      ? 'Chave de API com faturação necessária (Settings > Secrets)'
                      : 'Geração por IA indisponível'}
                  </p>
                  <p>{errorMsg}</p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {!isQuotaExhausted && (
                  <button
                    type="button"
                    onClick={handleGenerate}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-semibold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Tentar novamente
                  </button>
                )}
                {onFallbackUpload && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFallbackUpload();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[#10234F] dark:text-white text-xs font-semibold cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Carregar imagem
                  </button>
                )}
                {onFallbackUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onFallbackUrl();
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-white/10 border border-slate-200 dark:border-white/15 text-[#10234F] dark:text-white text-xs font-semibold cursor-pointer"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    Inserir URL
                  </button>
                )}
              </div>
            </div>
          )}

          {!isGenerating && generatedDataUrl && (
            <div className="space-y-3">
              <div className="relative rounded-2xl border border-[#edf0f4] dark:border-white/10 bg-[#F7FAFF] dark:bg-white/5 overflow-hidden flex items-center justify-center aspect-square max-h-[280px] mx-auto w-full">
                <img
                  src={generatedDataUrl}
                  alt={`Pré-visualização IA de ${productNameClean}`}
                  className="w-full h-full object-contain"
                />
              </div>

              {isIllustrative && illustrativeNotice && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-700/50 flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                  <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <span>{illustrativeNotice}</span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 border-t border-[#edf0f4] dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.02] flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-[#4d5f7b] dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            Cancelar
          </button>

          <div className="flex items-center gap-2">
            {generatedDataUrl ? (
              <>
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={isGenerating || isSaving || isQuotaExhausted}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#c2c6d8] dark:border-white/15 bg-white dark:bg-white/5 hover:bg-slate-50 dark:hover:bg-white/10 text-xs font-bold text-[#10234F] dark:text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Gerar novamente
                </button>
                <button
                  type="button"
                  onClick={handleAccept}
                  disabled={isSaving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-600/25 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
                >
                  {isSaving ? (
                    <>
                      <span className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      A guardar...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" />
                      Aceitar e utilizar imagem
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleGenerate}
                disabled={isGenerating || isQuotaExhausted || !productNameClean}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2563EB] hover:bg-[#1d4ed8] text-white text-xs font-bold shadow-md shadow-blue-600/25 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                {isGenerating ? 'A gerar imagem...' : 'Gerar imagem'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
