import React from 'react';
import { SafeStockLogo } from './SafeStockLogo';

interface EstokioLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'responsive' | number;
  className?: string;
  showText?: boolean;
  textClassName?: string;
  subtitle?: string;
  useImage?: boolean;
}

export const EstokioLogo: React.FC<EstokioLogoProps> = ({
  size = 'md',
  className = '',
  showText = false,
  textClassName = '',
  subtitle,
}) => {
  const sizeMap: Record<string, { box: string; textSize: string; subSize: string }> = {
    xs: { box: 'w-6 h-6', textSize: 'text-sm', subSize: 'text-[8px]' },
    sm: { box: 'w-8 h-8', textSize: 'text-base', subSize: 'text-[9px]' },
    md: { box: 'w-10 h-10', textSize: 'text-lg', subSize: 'text-[10px]' },
    lg: { box: 'w-12 h-12', textSize: 'text-2xl', subSize: 'text-[10px]' },
    xl: { box: 'w-16 h-16', textSize: 'text-3xl', subSize: 'text-xs' },
    responsive: {
      box: 'w-full max-w-[200px] sm:max-w-[280px] md:max-w-[320px] aspect-square',
      textSize: 'text-2xl sm:text-3xl',
      subSize: 'text-[10px] sm:text-xs',
    },
  };

  const currentSize =
    typeof size === 'string'
      ? sizeMap[size] || sizeMap.md
      : { box: '', textSize: 'text-lg', subSize: 'text-[10px]' };

  const boxStyle = typeof size === 'number' ? { width: `${size}px`, height: `${size}px` } : undefined;

  return (
    <div className={`flex items-center gap-3 select-none ${className}`}>
      <div
        style={boxStyle}
        className={`relative ${currentSize.box} shrink-0 rounded-xl bg-[#EAF3FF] p-1.5 drop-shadow-[0_4px_12px_rgba(37,99,235,0.22)] flex items-center justify-center`}
      >
        <SafeStockLogo className="w-full h-full" />
      </div>

      {showText && (
        <div className="flex flex-col">
          <span className={`font-extrabold tracking-tight leading-none text-[#10234F] dark:text-white ${currentSize.textSize} ${textClassName}`}>
            Safe <span className="text-[#2563EB]">Stock</span>
          </span>
          {subtitle && (
            <span className={`font-semibold tracking-[0.16em] text-[#71809A] mt-1 uppercase ${currentSize.subSize}`}>
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
