import React, { useId } from 'react';

interface SafeStockLogoProps {
  className?: string;
  animated?: boolean;
  ariaLabel?: string;
}

export const SafeStockLogo: React.FC<SafeStockLogoProps> = ({
  className = 'w-full h-full',
  animated = false,
  ariaLabel = 'Logótipo Safe Stock',
}) => {
  const uid = useId().replace(/:/g, '');
  const topId = `ss-top-${uid}`;
  const leftId = `ss-left-${uid}`;
  const rightId = `ss-right-${uid}`;
  const clipId = `ss-clip-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      role="img"
      aria-label={ariaLabel}
      className={className}
    >
      <defs>
        <linearGradient id={topId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#45A3FF" />
          <stop offset="1" stopColor="#0875F5" />
        </linearGradient>
        <linearGradient id={leftId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1648C7" />
          <stop offset="1" stopColor="#082C91" />
        </linearGradient>
        <linearGradient id={rightId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#267BFA" />
          <stop offset="1" stopColor="#124CCB" />
        </linearGradient>
        {animated && (
          <clipPath id={clipId}>
            <path d="M64 8 112 34 64 61 16 34Z M16 34 64 61 64 118 16 91Z M112 34 64 61 64 118 112 91Z" />
          </clipPath>
        )}
      </defs>
      <g
        className={animated ? 'ss-animate-logo-arrive' : undefined}
        strokeLinejoin="round"
      >
        <path d="M64 8 112 34 64 61 16 34Z" fill={`url(#${topId})`} />
        <path d="M16 34 64 61 64 118 16 91Z" fill={`url(#${leftId})`} />
        <path d="M112 34 64 61 64 118 112 91Z" fill={`url(#${rightId})`} />
        <path
          d="M64 61 87 48 105 58 105 82 64 105Z"
          fill="#FFFFFF"
          opacity={animated ? '.98' : '.97'}
        />
        <path d="M64 61 87 48 87 73 64 86Z" fill="#DCEBFF" />
        <path d="M87 48 105 58 105 82 87 73Z" fill="#FFFFFF" />
        <path d="M64 86 87 73 105 82 82 96Z" fill="#BBD8FF" />
      </g>
      {animated && (
        <g className="ss-animate-shine" clipPath={`url(#${clipId})`}>
          <path d="M-5 38 43 -10 59 -10 11 38Z" fill="#FFFFFF" opacity=".75" />
        </g>
      )}
    </svg>
  );
};
